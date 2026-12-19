# Feature spec: yarn-level 3D crochet (cord -> stitches -> patterns -> bag -> cloth)

Spec Kit `spec.md`. Branch name when built: `yarn-level`. Created 2026-12-19 17:50 UTC.
Supersedes the fabric surface of `specs/claude-design-bag` (clasp, chain, lighting may be reused).
Serves the top-level product goal `specs/product/spec.md` ("Knot Jam for crochet", user 2026-12-19 ~20:10Z); benchmark knotjam.com, testing only (C-15).

## User's words (2026-12-19 17:34-17:36 UTC)
"make a highly detailed 3d model of the yarn than use it to make actual 3d knots and patterns with no visual problems so you can zoom in to actual yarn fabric and see the knots and patterns in full detail than use that to make a complexe model for the bag"
"I want to be able to zoom in and see how the yarn is knotted to patterns so crochet people can see what pattern is that and edit it"
"Also the bag is just the start i want the model to act like real clothes"
"I want this so crochet makers can see what the actual pattern is and custmers know what's they're getting"
Reference: CMU "Representing Crochet with Stitch Meshes" (their link).

## Users
- Maker (the maker, other crochet makers): reads the stitch and pattern from the 3D, edits it, gets chart + written instructions.
- Customer: turns, zooms and handles the product, sees what they will get.

## User stories (priority order)
P1 Cord, simulated. As anyone, I zoom onto one strand and it looks like the maker's Arfil cord (knitted tube, V chevrons, satin sheen), and when I drag it or tie a knot it bends, squashes and slides like the real cord.
User's goal in one line (2026-12-19 18:32Z): "Simulating the cord and making knots and patterns with it to make interactive products with it". Follow-ups on the CMU simulation image: "I need this by higher detailed texture" / "The cord need to be like that for yarn".
P2 Stitch library. As a maker, I see each stitch (ch, sl st, sc, hdc, dc, V-stitch, puff/bobble) built from that cord, loops passing through the right loops, and can name it on sight.
P3 Swatch + pattern. As a maker, I open a swatch of the maker's stitch, see its chart and written instructions, tap a stitch to change type or colour, and the yarn, chart and text all update.
P4 Bag. As a customer, I see the bag whole and zoom smoothly from bag to single loop with no jump, gap or overlap.
P5 Cloth. As a customer, the bag hangs from its strap, sags, folds and swings like real fabric; later, clothes drape on a body.
P6 Complexity slider (user 2026-12-19 ~19:40Z). As anyone, I drag one slider from one straight cord -> a simple knot -> a stitch pattern -> a product (first a knotted net shawl with long fringe, then the flap bag) and watch the cord become each one smoothly, never passing through itself or anything else. Two pickers choose which knot and which pattern. Look target: the CMU crochet-meshes "simulation" render: round smooth tube loops, soft sheen, soft contact shadows, nothing passing through anything.

## Functional requirements
FR-1 One source of truth: a stitch graph (which stitch goes into which loop, in what order, colour). Chart, written instructions and 3D are all generated from it.
FR-2 Yarn is one continuous centreline per strand (from start knot to fasten-off), with a cord profile; no stitch is a stand-in texture at close range.
FR-3 Every stitch type is defined once as a yarn path in a stitch cell with fixed entry/exit points, so neighbouring stitches join without gaps.
FR-4 Loops interlock correctly: each new loop passes through the parent loop(s) the graph names (front loop, back loop, both, around the post, into the space).
FR-5 Yarn never passes through yarn (contact solved), and keeps its length (no stretching beyond tolerance).
FR-6 Level of detail: whole piece runs on iPhone; real yarn geometry near the camera, baked detail further away, smooth fade between them.
FR-7 Cord look: knitted-tube geometry/normal detail along and around the cord, anisotropic satin highlight following the filaments, colour from the maker's real cord (beige, black).
FR-8 Pattern editing: tap a stitch -> change type, colour, or insert/delete; stitch counts re-checked; chart and text regenerate.
FR-9 Pattern output: chart in standard crochet chart symbols (SVG) and written instructions in US terms; [NEEDS CLARIFICATION: also UK terms? Arabic?].
FR-10 Cloth: the piece deforms as cloth (gravity, strap anchor, collision with itself and a floor/body); yarn follows the deformation.
FR-11 Everything free: open-source parts only, credited; code written by free agents; runs in the browser with no paid service.
FR-13 Slider: one continuous value t in [0, 3] with stops S0 straight cord (t=0), S1 knot (t=1), S2 stitch pattern (t=2), S3 product (t=3). Between stops the cord moves as a simulated process: the knot ties itself, the knot unties and the pattern is worked loop by loop, the swatch grows into the product. Every in-between state is a frame baked offline by the contact solver (T024 engine / DisMech), so the slider only scrubs checked frames; it never interpolates positions the solver didn't make, except linearly between two adjacent baked frames that C-13 has proven clean.
FR-14 Pickers: knot = overhand, slip knot, figure-eight, square knot (Knots Made Easy steps); pattern = chain, sc swatch, V-stitch, bobble row, net mesh. Product picker: net shawl with long fringe (first), flap bag (second). Changing a picker rebakes nothing at run time: every combination is baked in CI.
FR-15 Look: three.js MeshPhysicalMaterial (sheen + low roughness) on a round tube, PCF soft shadow map plus three.js GTAO/SAO post pass (prebuilt three.js examples, MIT) for soft contact shadows; no custom shader. At swatch framing the tube reads round and smooth (displacement peak <= 5% of diameter); the knitted-tube detail (C-10) shows only at macro zoom.
FR-12 Pages follow the user's dark design rules (pure black, Apple system font, one bottom text panel, unique line icons, phone first).

## Success criteria (measurable)
SC-1 The maker, shown a 3D zoom of her stitch without being told, names the stitch and counts stitches and rows correctly.
SC-2 Side by side at the same framing, a macro render of the cord and of the swatch next to her photos IMG_1145/IMG_1146: a person cannot pick the render by its flaws (no seams, no floating loops, no see-through backing). Judged by the user.
SC-3 Automated checks in `tasks.md` (C-1 to C-9) all pass in CI for every stitch type and the bag.
SC-4 iPhone 17 Safari: 20 x 20 stitch swatch at macro zoom >= 55 fps median; whole bag >= 50 fps; first view < 3 s on Wi-Fi; memory < 400 MB.
SC-5 Editing a stitch updates 3D, chart and text in < 1 s on iPhone for a bag-size piece.
SC-6 Run cost is $0.
SC-8 Slider: dragging the slider end to end on iPhone holds >= 55 fps, every frame passes C-12 and C-13, and the look check C-14 passes at all four stops.
SC-7 Touching it feels real: cord and fabric pass C-11, and the user, dragging the cord and the swatch on their iPhone, says it moves like the real thing.

## Out of scope (this spec)
Garments on a body avatar (only the cloth core is built; avatar is a later spec), ads/TikTok render, shop/checkout, AI pattern-from-photo.

## Decisions only the user can make
D-1 Which stitch is in the maker's fabric (my guess: V-stitch family, ~60%). One short video of her working a row, or her name for it.
D-2 Cord measurements: a macro photo of cord next to a ruler (diameter, V spacing, wales).
D-3 Instruction languages: US terms only, or US + UK, or also Arabic.
D-4 First stitch set: the maker's stitch + ch, sl st, sc, hdc, dc, bobble (proposed) or a different list.
D-6 Feel measurements of the real cord and a swatch (5 minutes, kitchen scale + ruler + phone): weigh 1 m of cord; hang 50 cm with a 100 g weight and measure the stretch; photo of 10 cm of cord held flat off a table edge; photos of a 20 x 20 cm swatch hung by one corner and laid over a cup.
D-5 Whether to ask the Crochet Sim author for a licence (their engine is the closest match; without one we only learn from it).
D-7 Look conflict (decided for now, headless rule): the user asked for both "higher detailed texture" (C-10, 18:31Z) and the CMU "round smooth tube" (19:4xZ). Decision until the user says otherwise: smooth round silhouette at swatch and product framing, knitted-tube detail fades in only at macro zoom.
