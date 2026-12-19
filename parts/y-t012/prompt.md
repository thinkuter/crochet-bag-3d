# T012: CT2Yarn reference curves + chamfer check C-5
CT2Yarn: code MIT, CT scan data CC BY 4.0 (DOI 10.5281/zenodo.22822228), commit e5953bf0636fd0d73277ce7f39c28d9c13e7142a.
Network IS allowed for this part, only to download these two files with `fetch` (Node 22 built-in):
- https://raw.githubusercontent.com/chang9luo/ct2yarn/e5953bf0636fd0d73277ce7f39c28d9c13e7142a/applications/assets/stitch_templates/C_chain_stiches_curves_before_template_3927_4288.npy  (float32, shape (362,3))
- https://raw.githubusercontent.com/chang9luo/ct2yarn/e5953bf0636fd0d73277ce7f39c28d9c13e7142a/applications/assets/stitch_templates/single_stiches_patch1_curves_gt_template_10913_11726.npy (float32, shape (814,3))
Write:
- `yarn/data/ct2yarn-export.mjs`: `export function parseNpy(arrayBuffer)` -> `{shape:[...], data:Float32Array|Float64Array}` (NPY v1/v2 header, '<f4' and '<f8', C order). CLI `node yarn/data/ct2yarn-export.mjs <outdir>` downloads both files and writes `<outdir>/chain.json` and `<outdir>/single.json`, each `{name, points:[[x,y,z],...], diameter, units, source, license}` where diameter is estimated from the data (e.g. median nearest distance between neighbouring passes, must be > 0) and `source` includes the commit hash and URL, `license` says "CT2Yarn code MIT; data CC BY 4.0".
- `yarn/checks/chamfer.mjs`: `export function chamfer(a, b, {align=false}={})` -> number in units of diameter if `{diameter}` given in options else raw. a, b are `{points, diameter}`. Symmetric mean nearest-neighbour distance divided by a.diameter. With `align:true` first remove translation (centroids) and rotation (Kabsch on resampled equal-arc-length points, or ICP) so a rigidly moved copy scores < 0.01.

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
