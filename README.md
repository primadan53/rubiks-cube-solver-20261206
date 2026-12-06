# Rubik's Cube solver — make.fun entry

Entry for [rubiks-cube-solver-01-run-20261206](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
("Build the best Rubik's Cube solver, 6 December 2026"). MIT licensed.

## How it works

Herbert Kociemba's two-phase algorithm (the kit's baseline code, cubejs
1.3.2, MIT — see `NOTICE`), driven harder than the house baseline:

1. **Guaranteed fallback** per cube: the baseline's first solution of at most
   22 moves (longer caps only as a safety net — God's number is 20).
2. **Improvement search** in each of the three UD-axis orientations (UD, RL,
   FB whole-cube rotations, `rotate.mjs`), each with a fixed 20,000,000-node
   budget, starting from the fallback and keeping only strictly shorter
   solutions; the shortest of the three wins. Every accepted solution is
   verified to solve the original cube before it is written.

## Determinism and budget

The search counts nodes, never the clock, so two executions write the same
bytes. No network, no environment reads, no files outside `/bot`, `/input`,
`/output`, `/tmp`. Wall time is about 30 s for a set of 10 cubes on one CPU
(table build ~1.5 s + 3 × 20M nodes per cube), inside the 60 s budget.
Repository size is ~31 KB, far under the 1 MiB limit.

## Verified results (official scorer, practice set)

| | Score / 1,000,000 | Mean solution length |
|---|---|---|
| House baseline two-phase 1.0.0 | 585,405 | 21.9 |
| This entry | **697,332** | 19.1 |

Two fresh unseen 10-cube sets drawn with the kit's own generator:
768,793 (baseline 598,363) and 699,033. Determinism checked: two runs
byte-identical.

## Files

- `main.ts` — driver: reads `/input/<id>/cube.txt`, writes
  `/output/<id>/solution.txt`.
- `solver.mjs` — two-phase search (kit baseline + an `initial` option so a
  node budget is never wasted re-finding a first solution).
- `cube.mjs` — the kit's cubie model and facelet/move notation.
- `rotate.mjs` — whole-cube rotations for the three axis orientations.
- `LICENSE`, `NOTICE` — MIT licence and upstream attribution.
