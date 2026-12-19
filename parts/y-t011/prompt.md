# T011: interlock check C-3 via pyknotid (MIT)
Read tasks.md (T011) and research.md "Prebuilt swaps". pyknotid (MIT) and numpy are pip-installed in the job. You write only the adapter and tests.
- `yarn/checks/linking.py`: reads a JSON file path argv[1] holding `{diameter, strands:[[[x,y,z],...],...]}` (each strand is a CLOSED loop; do not repeat the first point). Computes the pairwise Gauss linking number matrix with pyknotid (e.g. `pyknotid.spacecurves` Link / `linking_number` of two closed curves; round to int). Prints exactly one line of JSON as its LAST stdout line: `{"backend":"pyknotid","matrix":[[0,lk01,...],...]}` (diagonal 0, symmetric). Exit 1 with a message if pyknotid is missing (no silent fallback).
- `yarn/checks/linking.mjs`: `export async function linkingMatrix(curve)` writes curve to a temp file, runs `python3 yarn/checks/linking.py <file>` (path resolved relative to this module, use child_process), parses the last line and returns `{backend:'pyknotid', matrix}`. Also `export function interlockOk(matrix, parents)` for C-3: |Lk|=1 between a stitch loop and each parent, 0 otherwise.
- Tests: Hopf link -> |Lk|=1; two far rings -> 0; T(2,4) torus link -> |Lk|=2; reversing one loop flips the sign.
Credit: pyknotid (MIT, Alexander Taylor and contributors).

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
