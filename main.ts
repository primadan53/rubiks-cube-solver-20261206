// Rubik's Cube solver entry for make.fun rubiks-cube-solver-01-run-20261206.
//
// Strategy: Herbert Kociemba's two-phase algorithm (the kit's baseline code,
// cubejs 1.3.2, MIT — see NOTICE), driven harder than the house baseline:
//   1. a guaranteed fallback solution per cube (the baseline's first solution
//      of at most 22 moves, longer if ever needed), then
//   2. an improvement search in each of the three UD-axis orientations
//      (UD, RL, FB whole-cube rotations), each with a fixed 20,000,000-node
//      budget, starting from the fallback and keeping only strictly shorter
//      solutions; the shortest of the three wins.
//
// Deterministic by construction: the search counts nodes, never the clock, so
// two executions write the same bytes. No network, no environment reads, no
// files outside /bot, /input, /output, /tmp. Total wall is about 30 seconds
// for a set of 10 cubes on one CPU (table build ~1.5 s + 3 x 20M nodes per
// cube), inside the 60-second budget.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './solver.mjs';
import { ROTATIONS, rotatedCube } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Search nodes spent per orientation per cube (fixed: deterministic). */
const NODES_PER_ORIENTATION = 20_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // Stage A: a guaranteed fallback solution (first solution, at most 22
  // moves; longer caps only as a safety net — God's number is 20).
  let fallback = null;
  for (const max of [22, 24, 26]) {
    const r = solve(cube, { maxLength: max, first: true });
    if (r.moves) {
      fallback = r.moves;
      break;
    }
  }

  // Stage B: improve in each orientation, keeping only strictly shorter
  // solutions (verified to solve the original cube before accepting).
  let best = fallback;
  if (fallback) {
    for (const rot of ROTATIONS) {
      const rc = rotatedCube(cube, rot);
      const initial = fallback.map((m) => rot.mapMove(m));
      if (!rc.clone().apply(initial).isSolved()) continue;
      const { moves } = solve(rc, { maxLength: 22, nodes: NODES_PER_ORIENTATION, initial });
      if (!moves) continue;
      const back = moves.map((m) => rot.unmapMove(m));
      if (back.length < best.length && cube.clone().apply(back).isSolved()) best = back;
    }
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
