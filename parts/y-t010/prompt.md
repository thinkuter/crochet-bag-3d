# T010: geometry checks C-1, C-2, C-4, C-8 (yarn/checks/checks.mjs)
Read tasks.md (T010) and spec.md (checks C-1..C-8). Write `yarn/checks/checks.mjs` exporting:
- `continuity(curve)` -> `{pass, maxGap, ...}`. curve = `{diameter, strands:[[[x,y,z],...],...]}` OR a single strand `{diameter, points:[[x,y,z],...]}` (accept both). C-1: a strand fails if any point is non-finite or a step between consecutive points jumps > 1.5x the median step of that strand (a gap). 
- `noIntersection(curve)` -> `{pass, minDistance, pairs}`. C-2: minimum distance between any two NON-ADJACENT segments (segments i,j of the same strand count as adjacent when their arc-length distance < 2*diameter; segments of different strands are never adjacent) must be >= 0.95*diameter. minDistance is in the same units as the points. Use **three-mesh-bvh (MIT, npm package `three-mesh-bvh` and `three`, both installed in the job)** or its MeshBVH/bounding-box ideas for the broad phase, and write exact segment-segment closest distance (Ericson, Real-Time Collision Detection 5.1.9) yourself for the narrow phase. 100 strands x 201 points must finish in < 10 s. Mention three-mesh-bvh (MIT) in the credits.
- `lengthKept(rest, deformed)` -> `{pass, totalMetres, restMetres, ratio}`. Both are curves as above; total polyline length over all strands. C-4: pass when |total/rest - 1| <= 0.03.
- `renderSanity({positions, indices})` -> `{pass, ...}` C-8: all positions finite, indices integers in range, length multiple of 3.
All return a plain object with a boolean `pass`. Also a tiny CLI: `node yarn/checks/checks.mjs curve.json` prints JSON of all applicable results.

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
