# T070: slider bake check C-13 (yarn/checks/slider-check.mjs + yarn/checks/slider_ccd.py)
Read spec.md (P6, FR-13) and tasks.md (C-12, C-13, T070). A "bake" is JSON:
`{"rest_length": L, "diameter": D, "stop_frames": [i,...] (optional), "frames": [ frame, ... ]}`, frame = array of strands, strand = FLAT array [x0,y0,z0,x1,y1,z1,...]. D is the rendered outer diameter (C-12). Same-strand segments whose arc-length distance (along that strand, between nearest ends) is < 2*D are "adjacent" and skipped; segments of different strands are never adjacent.

1. `yarn/checks/slider-check.mjs` exporting `checkFrames(bake)` -> `{pass, maxStep, minDistance, lengthRatioMin, lengthRatioMax, failures}` (failures = array of short strings naming frame index and reason):
   - C-13a step: for each pair of consecutive frames with the same strand layout, maxStep = max distance any point moves. Fail if maxStep > 0.25*D.
   - C-12/C-13b: in EVERY frame, minDistance = min exact segment-segment distance between non-adjacent segments (Ericson, Real-Time Collision Detection 5.1.9). Fail if < 1.0*D (allow 1e-9 relative tolerance).
   - C-13d length: total polyline length of each frame / rest_length; fail if outside [0.97, 1.03]. Strand count or point count may change only between frame i-1 and i when i is in stop_frames, otherwise fail (and skip the step test there).
   - Any non-finite number, empty frames, D <= 0 -> pass false with a failure, never throw.
   - Use a uniform grid (cell = 2*D) broad phase: 10 strands x 200 points x 120 frames must finish in < 60 s on one CPU.
   - CLI: `node yarn/checks/slider-check.mjs bake.json` prints the result JSON, exit 0 if pass else 1.
2. `yarn/checks/slider_ccd.py` (Python 3, uses **IPC Toolkit `ipctk` (MIT) and numpy**, installed in the job): `python3 yarn/checks/slider_ccd.py bake.json` prints JSON `{"pass":bool,"steps_checked":n,"first_bad_step":i or null,"ipctk":version}`, exit 0 if pass else 1.
   - For each consecutive frame pair with the same layout, stack all strands' points into one vertex array V (n x 3, float64), edges E = consecutive points within each strand (int32 array k x 2), faces = empty (0 x 3 int32).
   - mesh = ipctk.CollisionMesh(V0, E, F). Exclude adjacent segments: set `mesh.can_collide = fn(vi, vj)` returning False when vi, vj are on the same strand and their arc-length distance < 2*D (precompute per-vertex strand id and cumulative arc length from frame 0).
   - Check the step with `ipctk.is_step_collision_free(mesh, V0, V1, min_distance=0.5*D)` (look up the exact signature in the installed ipctk with help() if a call fails; print what you used). A step that is not collision free fails.
   - Never crash on a bad file: print {"pass":false,"error":...} and exit 1.
3. Test file `yarn/checks/slider-check.test.mjs` (exit 1 on failure) with your own good and bad bakes for checkFrames. It may skip the Python part.
Credits: "IPC Toolkit ipctk (MIT)", "Ericson, Real-Time Collision Detection (algorithm)".

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
