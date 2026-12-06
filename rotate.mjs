// Whole-cube rotations at the facelet level, for trying the two-phase solver
// on different UD axes. A rotation R maps 3D positions; the rotated cube's
// facelet at position p is the old cube's facelet at R^-1 p, then the colours
// are relabelled so the centres return to standard (fromFacelets requires
// standard centres). A solution move on rotated face f maps back to the
// original face whose normal is R^-1 n_f, same power (proper rotations
// preserve clockwise sense as seen from outside).
import { Cube, FACES } from './cube.mjs';

// Face normals and "up" directions (net convention from cube.mjs header:
// F is at the bottom of U's picture, F at the top of D's).
const N = {
  U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0],
};
const UP = {
  U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, 1, 0], R: [0, 1, 0], L: [0, 1, 0],
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const key = (v) => v.join(',');

// Position of each facelet index (0..53): the sticker centre sits 2 units out
// along its face normal (so stickers on different faces of one corner stay
// distinct), plus right*(col-1) + up*(1-row) within the face.
const POS = [];
const POS_INDEX = new Map();
for (let f = 0; f < 6; f++) {
  const face = FACES[f];
  const n = N[face], u = UP[face], r = cross(u, n);
  for (let local = 0; local < 9; local++) {
    const row = (local / 3) | 0, col = local % 3;
    const p = [2 * n[0] + r[0] * (col - 1) + u[0] * (1 - row),
               2 * n[1] + r[1] * (col - 1) + u[1] * (1 - row),
               2 * n[2] + r[2] * (col - 1) + u[2] * (1 - row)];
    POS.push(p);
    POS_INDEX.set(key(p), f * 9 + local);
  }
}

const applyMat = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
// Inverse of a rotation matrix = transpose.
const invMat = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];

/** Build a rotation helper from a 3x3 rotation matrix R (rows = images of axes). */
export function makeRotation(R) {
  const Ri = invMat(R);
  // newStr[idx(p)] = oldStr[idx(Ri p)]
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const src = POS_INDEX.get(key(applyMat(Ri, POS[i])));
    if (src === undefined) throw new Error('rotation does not permute facelets');
    perm[i] = src;
  }
  // Rotated face f (normal n_f) corresponds to original face with normal Ri n_f.
  const faceMap = new Array(6);
  for (let f = 0; f < 6; f++) {
    const orig = applyMat(Ri, N[FACES[f]]);
    const g = FACES.split('').findIndex((face) => N[face].join() === orig.join());
    if (g < 0) throw new Error('rotation does not permute faces');
    faceMap[f] = g;
  }
  // After rotating, the centres are permuted, so fromFacelets would reject the
  // string. Relabel the colours so the centres return to standard: the centre
  // now at face f is the old centre of face faceMap[f], so the relabelling
  // sigma sends letter FACES[faceMap[f]] to FACES[f].
  const sigma = new Array(6);
  for (let f = 0; f < 6; f++) sigma[faceMap[f]] = f;
  // Inverse face map: original face g is rotated face faceMap.indexOf(g).
  const invFaceMap = new Array(6);
  for (let f = 0; f < 6; f++) invFaceMap[faceMap[f]] = f;
  return {
    rotateFacelets(facelets) {
      let out = '';
      for (let i = 0; i < 54; i++) out += FACES[sigma[FACES.indexOf(facelets[perm[i]])]];
      return out;
    },
    /** Map a move number in the rotated frame back to the original frame. */
    unmapMove(m) {
      const face = (m / 3) | 0, power = m % 3;
      return faceMap[face] * 3 + power;
    },
    /** Map a move number in the original frame into the rotated frame. */
    mapMove(m) {
      const face = (m / 3) | 0, power = m % 3;
      return invFaceMap[face] * 3 + power;
    },
  };
}

// The three axis choices: identity (UD axis), Rz90 (UD axis becomes RL),
// Rx90 (UD axis becomes FB).
export const ROTATIONS = [
  { name: 'UD', R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { name: 'RL', R: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] }, // about +z by +90: x->y, y->-x
  { name: 'FB', R: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] }, // about +x by +90: y->z, z->-y
].map(({ name, R }) => ({ name, ...makeRotation(R) }));

/** Rotate a cube's facelets and return a Cube in the rotated frame. */
export function rotatedCube(cube, rot) {
  const c = Cube.fromFacelets(rot.rotateFacelets(cube.toFacelets()));
  if (!c) throw new Error('rotated facelets name no cube');
  return c;
}
