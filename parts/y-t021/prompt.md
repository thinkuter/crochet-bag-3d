# T021: procedural bake of the Arfil knitted-tube surface (C-10)
The cord is a knitted tube (~3 mm, satin polyester): around the tube there are W=4 wales; along it, V-shaped chevron loops (stockinette V's), each V made of many fine parallel filaments with a satin sheen. Read spec.md C-10 and plan.md L1.
Write `yarn/cord/bake.mjs`: CLI `node yarn/cord/bake.mjs <outdir>` writes five PNGs, each exactly 2048 x 512, 8-bit RGBA, non-interlaced, written with your own PNG encoder using `node:zlib` deflateSync + CRC32 (no npm packages):
- `height.png` (grey in RGB): x runs ALONG the cord, y AROUND it. Exactly 8 V periods along x (256 px each) and 4 wales around y (128 px each) so >= 128 texels per V loop. Each V = two slanted half-loops (legs) meeting at the centre line of the wale, raised bulge profile (real relief: use the full 0..255 range, many levels), with fine filament grooves running along each leg (2-4 px apart) and small random variation per filament. Must tile seamlessly in x and y (periodic noise only).
- `normal.png`: tangent-space normal from height (Sobel, wrap-around), encoded 0.5+0.5*n.
- `ao.png`: cavity/ambient occlusion from height (dark in the grooves between legs and wales), mean around 0.6-0.85.
- `dir.png`: filament direction per texel (RG = 0.5+0.5*(cos a, sin a) along the leg), for the anisotropic satin highlight.
- `preview.png`: a lit render of the tile (beige #CFBC9C base, one directional light + anisotropic Kajiya-Kay/Ashikhmin satin highlight along dir) so a human can judge it.
Must finish in < 120 s with plain Node. Use typed arrays.

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
