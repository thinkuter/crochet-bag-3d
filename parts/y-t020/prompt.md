# T020: cord tube along a centreline (L1)
Read plan.md "L1 Cord". Write `yarn/cord/tube.mjs` exporting:
- `rmfFrames(points)` -> array (same length) of `{t, n, b}` unit vectors: rotation-minimising frames by the double-reflection method (Wang, Juttler, Zheng, Liu 2008). Tangent by central difference (one-sided at ends); repeated points must not produce NaN (reuse the previous tangent). First normal: any unit vector perpendicular to t0.
- `tubeMesh(points, {radius, radial=32, twist=0, offset=0, flatten=1})` -> `{positions:Float32Array, normals:Float32Array, uvs:Float32Array, indices:Uint32Array}`. One ring of `radial+1` vertices per point (last vertex duplicates the first: same position and normal, u=1 vs u=0). Ring angle = 2*pi*j/radial + twist*s + offset*2*pi, s = arc length. `flatten` scales the b-axis of the cross-section (ellipse radius*1 along n, radius*flatten along b). Normals are the unit ellipse normals in 3D. u = j/radial, v = arc length / (2*radius) (non-decreasing). Indices: (N-1)*radial quads, two triangles each, CCW seen from outside.

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
