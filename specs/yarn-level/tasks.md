# Tasks: yarn-level 3D crochet

Spec Kit `tasks.md`. [P] = can run in parallel. Every task is done only when its checks pass in CI.
Builders: free agents in GitHub Actions on thinkuter/crochet-bag-3d (public, GPL-3.0). Runner Claude plans and reviews only.
Each task brief must carry: this folder (spec, plan, research), the check IDs it must pass, credit lines for reused code/data.

## Pass checks (C-1..C-9): the gate for all free-model code
C-1 Continuity: each strand is one connected centreline from start to fasten-off; no gap > 1% of cord diameter; strand count = cuts + colour joins + 1.
C-2 No intersection (VITAL, see C-12): min distance between non-neighbouring yarn segments >= 1.0 x the RENDERED outer diameter (tube radius + texture displacement peak), over the whole piece, at every frame AND between frames (continuous collision detection with IPC Toolkit / ipctk, MIT). Zero violations, no allowance in motion. Touching cords flatten (cross-section squash), never cross.
C-3 Interlock: for each stitch, Gauss linking number between its loop and each parent loop the graph names = +-1; and 0 with loops it must not pass through.
C-4 Length kept: relaxed yarn length within +-3% of rest length per stitch; total yarn length reported in metres (gives a material estimate).
C-5 Real-sample match: ch and sc built at CT2Yarn scale vs CT2Yarn yarn paths (chain + single-stitch patches): mean Chamfer distance <= 0.5 x yarn diameter after alignment; tension loose/normal/tight trend matches (cell height order).
C-6 Gauge match: 10 x 10 cm swatch of the maker's stitch matches her measured gauge (stitches and rows per 10 cm, D-2) within +-8%.
C-7 Pattern round trip: text -> graph -> text identical; stated stitch counts verified; chart symbol count = stitch count; written text regenerates the same graph.
C-8 Render sanity (headless): no NaN/inf vertices; no back faces visible through fabric at macro framings (ray test from 50 random macro cameras hits yarn or the inside of the piece, never empty background through a stitch that should be solid).
C-9 Phone budget: on-screen triangles <= 400k, draw calls <= 30, textures <= 150 MB, bundle <= 15 MB (CI); fps on iPhone 17 via perf.html: swatch >= 55 fps median, bag >= 50 fps (user taps once, page reports).
C-10 Cord texture at macro (user's ask 2026-12-19 18:31Z, "I need this by higher detailed texture", on the CMU simulation image): the interlocked loops look like that simulation, but every strand shows the Arfil cord's own surface, not a smooth tube. At the closest zoom (one cord >= 300 px wide on an iPhone screen): (a) knitted-tube V chevrons visible, wale count around = W exactly, V period within +-10% of the measured cord (D-2); (b) >= 128 texels per V loop in height/normal maps, no blur or pixel steps; (c) fine filament streaks inside each loop (2-4 texels per filament) with the highlight running along them (anisotropy direction map); (d) no seam around the tube, no visible repeat over 10 cm of cord (tile >= 8 V periods plus per-strand offset/twist jitter); (e) silhouette shows the V bumps (real displacement at T0, not only a normal map). Check: CI renders fixed macro framings and measures (a), (b), (d) from the image; the user judges (c), (e) side by side with IMG_1145/IMG_1146.
C-11 Feels real when touched (user's ask 2026-12-19 18:37Z, "it need to feel real like real yarn and fabric when interacting with them"): dragging, pulling and dropping must read as real cord and real crochet fabric, never rubber or jelly. Measured against the real cord and a real swatch (D-6):
  (a) weight: linear density in the sim = measured g/m (+-5%);
  (b) stretch: 50 cm cord with a 100 g weight stretches as measured (+-1% of length); pulling twice as hard never stretches more than measured + 1%;
  (c) bend: 10 cm cord held flat droops to the measured angle (+-5 degrees);
  (d) friction: a slip knot pulls closed smoothly and an overhand knot never unties or passes through itself under drag;
  (e) no wobble: after release, motion settles within 1 s with at most 2 visible bounces;
  (f) fabric drape: 20 x 20 cm swatch hung by one corner and laid over a 10 cm cup matches photos of the real swatch in the same setup (outline overlap >= 85%);
  (g) touch response: the grabbed point follows the finger in the same frame, 60 fps on iPhone while dragging.
  CI checks (a)-(e) numerically; (f) by outline overlap from photos; (g) on the iPhone perf page; the user gives the final yes by touching it.

C-12 Always clean (user 2026-12-19 19:15Z, "Make sure textures don't overlap with anything, so the chord is always clean. The knots and the patterns and the chord is always clean, like in real life. It doesn't interfere with anything." / "This one is really vital. I need nothing to overlap with anything."). Every page and every product, at every zoom, still or moving:
  a. Cord vs cord, inside knots and stitches: C-2 at 1.0 x rendered diameter, frames + between frames (ipctk CCD). 0 violations.
  b. Cord vs everything else (floor, table, hand target, bag hardware, body): no surface crossing, same test. 0 violations.
  c. Texture never pokes out: collision radius = rendered radius + displacement peak + 2% margin, so the bumps of the knitted surface can't enter a neighbour.
  d. Texture clean on the cord: no visible seam where the texture wraps; texel stretch within +-10% along the cord, also in the tightest knot bend; no z-fighting or flicker over 600 frames; no shimmer when zooming (mipmaps + anisotropic filtering).
  e. No frame is shown before the contact pass: the solver resolves contact first, then the frame draws.
  f. CI replays recorded drag sessions (fast pulls included) and every baked product through ipctk; any overlap fails the build and the product is not published.
## Phase 0: setup
- [ ] T001 Copy this spec folder into repo `specs/yarn-level/`; add credits file (CT2Yarn MIT + CC BY 4.0, CrochetPARADE GPL-3.0, three.js MIT, Jolt Physics + JoltPhysics.js MIT, DisMech GPL-3.0, three-gpu-pathtracer MIT, Knots Made Easy MIT).
- [ ] T002 Get D-1 (stitch name/video) and D-2 (cord macro photo with ruler) from the user; fill `cord/arfil.json`.

## Phase 1: checks first (free agents, start now) 
- [ ] T010 [P] `yarn/checks/`: C-1, C-2, C-4, C-8 on a plain curve format (polyline + diameter). Use three-mesh-bvh (MIT) for the BVH in C-2. Unit tests with hand-made failing cases (two crossing tubes, a gap, stretched yarn).
- [ ] T011 [P] `yarn/checks/`: C-3 linking-number check using pyknotid (MIT) in CI, with tests (linked rings = 1, unlinked = 0).
- [ ] T012 [P] CI job: download CT2Yarn processed samples for chain + single-stitch patches (`download_data.py --sample ...`), export their yarn paths to our curve format, cache them. C-5 harness.

## Phase 2: cord (P1)
- [ ] T020 [P] `yarn/cord/`: spline + rotation-minimising frames + tube mesh (T0: 32 verts around, dense enough along to displace each V bump; T1: 8-12 around), curvature flattening, per-strand random tile offset + twist jitter. Tests: no twist drift over 1 m of cord, seamless UV around (C-10 d).
- [ ] T021 [P] Procedural knitted-tube bake (Actions): model the cord's tiny inner yarn as real 3D knit loops in a W-wale tube (W=4 until D-2), each loop made of filament bundles; bake height, normal, AO, filament-direction maps, tile = 8 V periods along x W wales around at 2048 x 512 (>= 128 texels per V loop), tileable both ways. Output KTX2 + PNG preview + one macro test render. Must pass C-10 a, b, d.
- [ ] T022 Cord material: displacement at T0 from the height map, anisotropy from the direction map, sheen for the satin edge, colours beige/black from the photos. Use three.js MeshPhysicalMaterial anisotropy + sheen only, no custom shader; photoreal stills via three-gpu-pathtracer (MIT). `pages/cord.html`: one strand at macro next to IMG_1145/IMG_1146 for SC-2 and C-10 c, e review.
- [ ] T024 Cord physics + knot playground `pages/cord-sim.html`, BUILT ON Knots Made Easy (behnamazimi/knots, MIT, credit it): keep its rope physics and knot steps, swap its rope for our Arfil cord (T020-T022), add touch-drag of the strand. Knots Made Easy only (proven: live site ties 9 knots in a browser). If it fails C-11, fallback = PositionBasedDynamics Cosserat rods (Jan Bender, MIT, published research). No hand-written solver (user 19:05Z + 19:13Z: proven prebuilt tools only); agents write glue only. Target: one strand as a discrete elastic rod (stretch, bend, twist) with self-contact and friction, cross-section squash under contact, parameters in `cord/arfil.json`; drag the strand, tie an overhand knot and a slip knot live on iPhone. Must pass C-1, C-2, C-4, C-10, C-11 a-e, g, C-12 a-f and hold >= 55 fps with 1 m of cord. Next after the first 6; this solver is reused by T034.
- [ ] T023 Target look page `pages/swatch-cmu-look.html`: a small sc swatch of interlocked loops framed like the CMU simulation image, every strand with the T021/T022 cord surface. Needs T031 + T034. This is the picture the user asked for on 2026-12-19 18:31Z.

## Phase 3: stitch library (P2)
- [ ] T030 Stitch cell JSON format + loader + port joining (C-1 on joined rows).
- [ ] T031 [P] ch, sl st, sc fitted to CT2Yarn (C-3, C-5).
- [ ] T032 [P] hdc, dc (C-3; proportions from CrochetPARADE stitch sizes).
- [ ] T033 The maker's stitch (after D-1) + bobble/puff (C-3, C-6).
- [ ] T034 Relaxation: DisMech dismech-rods (GPL-3.0) offline on Actions for products; live small patch uses Knots Made Easy's engine (or the PBD fallback). No hand-written solver. 20 x 20 swatch passes C-1..C-4.

## Phase 4: pattern layer (P3)
- [ ] T040 [P] CrochetPARADE adapter: text -> graph JSON -> node positions (C-7).
- [ ] T041 [P] Chart SVG with standard symbols + written instructions (US; per D-3) (C-7).
- [ ] T042 `pages/editor.html`: swatch, tap stitch -> change type/colour/insert/delete; 3D, chart, text update (SC-5).

## Phase 5: bag (P4)
- [ ] T050 Bag pattern (body, flap with bobbles, black stripe) as pattern text; full bake on runner (C-1..C-8).
- [ ] T051 LOD: real yarn near focus, T2 maps far, dithered fade; zoom bag -> single loop with no pop (C-8, C-9).
- [ ] T052 Reuse clasp, chain, lights from `claude-design-bag` (backup first).

## Phase 6: cloth (P5)
- [ ] T060 [P] Jolt soft-body cloth (JoltPhysics.js, MIT) on coarse mesh (C-11 e-g), fallback three.js compute cloth / jspdown, strap anchors, floor + self collision, CPU fallback.
- [ ] T061 Shell mapping: yarn rides deformed faces; fabric must pass C-11 f, g; C-2 and C-12 re-checked on 10 extreme drape poses and recorded drags: zero penetration in motion, no allowance.
- [ ] T062 `pages/bag.html` + `pages/perf.html`; iPhone check (C-9). Body avatar is a later spec.

C-13 Slider clean at every value (user ~19:40Z: "Smooth morph between stops; C-12 no-overlap at every slider value, not only at the stops"):
  a. Baked frames per transition: >= 120 per stop-to-stop span; consecutive frames move no vertex more than 0.25 x cord diameter (so the scrub looks smooth and the linear in-between is checkable).
  b. Every baked frame passes C-12 a-c (min distance >= 1.0 x rendered diameter between non-neighbouring segments, against floor and hardware too).
  c. Between frames: ipctk CCD on the linear motion from each frame to the next finds no collision (this is what makes every slider value clean, not only the stops and frames).
  d. Length kept: total cord length within +-3% of rest length at every frame; strand count changes only at stops the spec names (fringe cuts at S3).
  e. Stops match their sources: S1 knot linking/crossing sequence = the Knots Made Easy steps for the picked knot (over/under order at each crossing, Knot Atlas idea); S2 passes C-3 and C-7 for the picked pattern; S3 passes C-1..C-4 and C-12 for the product.
  f. Every picker combination (4 knots x 5 patterns x 2 products) passes a-e in CI; a failing combination is not offered in the picker.
C-14 Look check, CMU "simulation" render (headless three.js render of a fixed 8 x 8 sc swatch framing, 1024 x 1024, plus the same at each slider stop):
  a. Round tube: in the mesh, every cross-section's min/max radius ratio >= 0.9 away from contacts, >= 0.8 at contacts (squash allowed, no flat ribbons); in the render, the luminance profile across each strand (sampled at 30 points along 20 strands) fits a cosine-lobe shading curve with R^2 >= 0.85.
  b. Sheen: each strand has a highlight band along it: peak/median luminance across the strand >= 1.3, highlight present on >= 80% of sampled points along the strand.
  c. Soft contact shadows: within 0.5 x diameter of every contact (distance < 1.2 x diameter) the shaded strand is >= 15% darker than its own median; the darkening ramps over >= 0.2 x diameter (no hard step: max luminance step between neighbouring pixels in the ramp <= 12%).
  d. Clean: C-12 a-c pass on the rendered pose; no NaN, no z-fighting (two renders 1 frame apart differ by < 1% of pixels).
  e. Background and framing: black background, one strand colour per C-10 colours; the user gives the final yes side by side with the CMU image (the image itself is not stored in the repo).

C-15 Benchmark vs knotjam.com (user ~20:10Z; testing only, see specs/product/spec.md B-1..B-3). A CI job (dispatch only) opens knotjam.com in headless Chrome, and our slider page, at matched framings: one straight cord, one overhand knot, close-up of a crossing. It saves screenshots as a 7-day CI artifact only (never committed) and commits only numbers: tube roundness R2, sheen ratio, contact darkening/width (C-14 measures), fps over 10 s of drag. Pass: each of our numbers >= knotjam's minus 10%. Feel (drag, pull, drop) is judged by the user on iPhone from a side-by-side sheet. If knotjam does not render headless (WebGPU), mark that line UNVERIFIED and the user judges from their own screenshots. No code, asset or bundle content from knotjam is read beyond what a browser shows.
C-16 Pattern round trip (product goal G5): CrochetPARADE text -> stitch graph -> 3D -> stitch graph -> CrochetPARADE text gives the same graph (same stitches, parents, colours, order) for every pattern in stops.json and both products; a deliberately broken pattern is rejected with its line number. Crochetability (G3): a refused edit names the reason.

## Phase 7: complexity slider (P6) (checks first; user ~19:40Z)
- [ ] T070 [P] `yarn/checks/slider-check.mjs` + CI python `yarn/checks/slider_ccd.py` (ipctk, MIT): C-13 a-d on a baked frame file (format: `{rest_length, diameter, frames:[[x,y,z,...] per strand]}`). Tests with hand-made bad cases: a frame jump > 0.25 D, two strands crossing between frames (frames clean, motion not), stretched cord.
- [ ] T071 [P] `yarn/checks/look-check.mjs`: C-14 a-d from a mesh + a headless render (Playwright + three.js). Tests: a flat ribbon fails a, a matte tube fails b, a hard-edged shadow fails c, a good tube passes.
- [ ] T072 [P] `yarn/slider/stops.json` + loader: stops S0..S3, picker lists (FR-14), credits per knot/pattern source. C-7 for pattern entries.
- [ ] T073 Transition bake (Actions, offline): S0->S1 per knot from Knots Made Easy steps relaxed by the T024 engine; S1->S2 untie then work the pattern loop by loop; S2->S3 grow into the product (DisMech, T034). Output baked frames (Draco/meshopt compressed). Must pass C-13 a-f. Needs T024, T034.
- [ ] T074 `pages/slider.html`: slider + knot/pattern/product pickers scrubbing baked frames, FR-15 look (MeshPhysicalMaterial sheen, soft shadow map, GTAO). Must pass C-9, C-13, C-14 and SC-8.
- [ ] T075 Product: knotted net shawl with long fringe: net of knots at mesh nodes (picked knot), fringe cords >= 25 cm hanging from one edge; pattern text + bake. C-1..C-4, C-12, C-13 d-e.
- [ ] T076 Product: flap bag stop reuses T050; C-13 d-e.

## Phase 8: Knot Jam for crochet (specs/product, checks first)
- [ ] T080 [P] `checks/bench/knotjam.mjs` (harness, mine): C-15 screenshot+measure job using T071's measures; artifact-only screenshots.
- [ ] T081 [P] `yarn/pattern/roundtrip.mjs`: C-16 CrochetPARADE <-> stitch graph round trip + crochetability check with reasons. Needs T040.
- [ ] T082 `yarn/export/bundle.mjs`: PG-3 export bundle (pattern.txt, chart.svg, CrochetPARADE text, materials). Needs T081.
- [ ] T083 `pages/studio.html`: G1-G4 flow on a product: handle, personalise (stitch, colour, size), refuse non-crochetable edits, export. C-9, C-12, C-13, C-16.

## What free agents can start first (no user input needed)
T010, T011, T012, T020, T021, T040; then T070, T071, T072 (checks and data for the slider). They need nothing from D-1..D-5 and make every later task checkable.
