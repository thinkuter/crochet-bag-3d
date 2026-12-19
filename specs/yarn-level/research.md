# Research: yarn-level 3D crochet (what already exists)

Read 2026-12-19 17:37-17:50 UTC. Licences read from GitHub's repo record (github-com provider) unless noted.
Rule followed: search for what already solves it before any build is briefed.

## Reuse (code or data we may legally use)

| What | Gives us | Licence | Use |
|---|---|---|---|
| CT2Yarn (Luo, Umetani, PG 2026) github.com/chang9luo/ct2yarn | 18 micro-CT scans of real crochet, each recovered as ONE continuous yarn path: chain stitches (C/O/S), single-stitch patches x3, tension loose/normal/tight, letter shapes | Code MIT. Dataset CC BY 4.0 (Zenodo 10.5281/zenodo.22822228, raw 27 GB; processed 2.27 GB GitHub release; `download_data.py --sample` fetches single samples) | Truth set: fit and test our ch + sc yarn shapes against real yarn paths. Credit authors. |
| CrochetPARADE (already on runner /root/crochet-3d) | Pattern language, stitch graph, 3D node solver, chart SVG export (`p` key) | Code GPL-3.0; manual CC BY-NC-SA | Pattern layer: text -> stitch graph -> node positions -> chart. Our repo is GPL-3.0, compatible. |
| three.js (mrdoob/three.js) | Renderer, MeshPhysicalMaterial anisotropy + sheen, WebGPU compute cloth example | MIT | Viewer, cord shader base, cloth starting point |
| three-simplecloth (bandinopla) | Cloth sim for three.js WebGPU | MIT | Drape candidate A |
| jspdown/cloth | WebGPU XPBD + small-steps cloth | MIT | Drape candidate B (XPBD reference) |
| knitout-live-visualizer (CMU textiles-lab) | Yarn-level 2D drawing of knit loops from stitch programs | MIT | Ideas + code for per-stitch yarn spline drawing |
| stitchMeshing (Kui Wu, SIGGRAPH 2018) | Stitch-mesh generation, yarn relaxation (C++) | LGPL-3.0 | Algorithm reference; port ideas, not code into the web app |
| CrochetCharts (Stitch Works) | Crochet chart editor, symbol sets (C++/Qt, archived) | GPL-3.0 | Chart symbol reference only |

## Prebuilt swaps (user, 2026-12-19 18:35-18:36Z: "Use prebuilt tools if they solve the problem" / "it has to be like this though" / "And it need to be interactive")
Bar for a swap: the result must still be the real cord simulated, real knots and patterns made from it, live and touchable in the browser, and it must feel real when touched (C-11, user 18:37Z). A prebuilt solver that feels like rubber or jelly fails C-11 and gets replaced by PositionBasedDynamics' Cosserat rods. Licences read 18:40Z from GitHub repo records.

| Task | Prebuilt | Licence | Decision |
|---|---|---|---|
| T024 cord physics + knot playground | Knots Made Easy, github.com/behnamazimi/knots (live knots-made-easy.pages.dev): three.js + React, own rope physics (no physics library), knots tie themselves step by step: overhand, slip knot, figure-eight, bowline, clove hitch, zeppelin, square, poacher's, daisy chain; camera, pause, scrub steps | MIT | SWAP IN as the base. Replace its smooth rope with our Arfil cord (T020-T022), add direct drag of the strand. Slip knot + chain are crochet's first steps. |
| T011 interlock check (C-3) | pyknotid (SPOCKnots): linking numbers and knot invariants of space curves | MIT | SWAP IN for C-3 in CI (Python). |
| T010 no-intersection check (C-2) | three-mesh-bvh (gkjohnson) BVH spatial queries | MIT | SWAP IN for the BVH; segment-segment distance is a few lines on top. |
| T034 yarn relaxation (later) | PositionBasedDynamics (Jan Bender): Cosserat elastic rods, XPBD | MIT | Use for live rod physics (port core to TS/WASM) if Knots Made Easy's solver can't hold crochet loops. |
| T034 offline relaxation (later) | DisMech dismech-rods: discrete elastic rods + implicit contact, knot tying | GPL-3.0 (compatible with our repo) | Use offline on Actions for baking products. |
| T021 cord texture bake | Material Maker (RodZill4) node-based procedural textures; CC0 knit fabric scans (ambientCG/Poly Haven) | MIT / CC0 | NO SWAP: none models a 3 mm knitted tube of satin filaments at the needed detail ("it has to be like this"). Our own procedural bake stays; Material Maker may be used as the bake tool. |
| T012 truth data | CT2Yarn `download_data.py --sample` + its yarn viewer | MIT / CC BY 4.0 | Already reused. |
| T040 pattern layer | CrochetPARADE | GPL-3.0 | Already reused. |
| Fallback XPBD | THREE-XPBD (markeasting) | MIT | Fallback only. |
| Ideas only | Ten Minute Physics demos (matthias-research/pages) | none found | Ideas only. |

## Realism tools (user, 2026-12-19 19:05Z: "For realism find the best tools you can find on the subject we don't need to create a realism simulator stuff it already exist way better and cheaper")
Rule from here: no hand-written physics solver and no custom realism shader. User 19:13Z: "Ok then use proven best possible prebuilt tools": only tools with proof (shipped in products, or a working live demo of the exact job). Jolt rod for knots is NOT proven (self-contact of its rods unconfirmed) -> dropped from T024. Jolt README (read 19:14Z): "Used by Horizon Forbidden West and Death Stranding 2", soft body cloth. Free agents write glue, cord data, stitch templates and checks only. C-11 still judges the result. Licences read 19:09Z from GitHub repo records.

| Need | Tool | Licence | Decision |
|---|---|---|---|
| Live cloth drape + cord rods in the browser | Jolt Physics (jrouwe/JoltPhysics) via JoltPhysics.js (WASM); README lists Horizon Forbidden West and Death Stranding 2; soft bodies with edge + dihedral bend constraints, long-range tethers, Cosserat rod constraints, rigid-body collision; three.js has a JoltPhysics addon | MIT / MIT | SWAP IN: T060 cloth = Jolt soft body (proven in shipped games). Not for knots (unproven). |
| Never-overlap guarantee and check (C-2, C-12) | IPC Toolkit (ipc-sim/ipc-toolkit, Python `pip install ipctk`): broad- and narrow-phase continuous collision detection, the method behind intersection-free contact research (IPC) | MIT | SWAP IN: CI check between frames for drags and baked products; three-mesh-bvh stays for the live per-frame check. |
| Offline yarn relaxation for baked products | DisMech dismech-rods: discrete elastic rods, implicit contact, knot tying | GPL-3.0 | SWAP IN for T034 on Actions. No own solver. |
| Real-time cord look | three.js MeshPhysicalMaterial anisotropy + sheen | MIT | SWAP IN for T022. No custom cord shader. |
| Photoreal stills and ad frames | three-gpu-pathtracer (gkjohnson) | MIT | SWAP IN for stills. |
| Fabric parameters | Homogenized Yarn-Level Cloth (data-driven knit fabric models for standard cloth solvers) | not checked | Read for stiffness values only. |
| Interactive yarn-level fabric | SIGGRAPH 2026 "Interactive Yarn-level Knitwear with Nested Douglas-Rachford Splitting"; Stanford periodic yarn-level cloth | paper, no code found | Watch. Swap in if code appears. |
| Yarn rendering ideas | H5uan/YarnCloth (OpenGL) | none found | Ideas only. |

What is hard (for planning): one cord tying knots live = solved (rods with self-contact and friction run in real time). A whole crochet fabric simulated loop by loop live = research frontier, because thousands of loops touch each other at once. Standard method we follow: coarse cloth (Jolt) carries the drape, the real yarn loops ride on it (T061), and full loop-by-loop simulation runs only on a small zoomed patch live, or offline (DisMech) for whole products.

## Learn from, do not copy (no licence = all rights reserved)

| What | Why it matters | Licence |
|---|---|---|
| Crochet Sim github.com/yunniko/crochet-simulator, live crochet.app.craftodejnice.cz | Closest to the goal: Rust/WASM core simulates actual yarn loop-through-loop, discrete elastic rod bending, IPC-style barrier contact, self-intersection checks, click-to-place stitch editor | None found (repo `license: null`) -> ideas only. Optional: ask the author for a licence. |
| crochet-engine (now InbarDanieli/crochet-engine) | Pattern text -> stitch graph -> spring solver -> mesh; stitch-count checks; "yarn" style real loops per stitch; reward/score functions | None found -> ideas only |
| CMU "Representing Crochet with Stitch Meshes" (Guo, Lin, Narayanan, McCann, SCF 2020) | Stitch = mesh tile carrying yarn; handles the hook-held loop | Paper only, no code found |
| Yuksel et al. "Stitch Meshes" (SIGGRAPH 2012) | Coarse mesh faces = stitches, yarn generated per face then relaxed | Paper |
| Kui Wu "Real-Time Knit Deformation and Rendering" + "Real-time Fiber-level Cloth Rendering" | Exactly our LOD idea: deform a coarse stitch mesh, add yarn on top in real time, fibers in shader | Papers |

## Products already in market (competitors, not reusable)
- Crochet 3D (crochet3d.com, iPhone/Android): amigurumi rounds, live 3D, stitch-count check. Surface level, not yarn level.
- Yarnify3D (yarnify3d.com, free beta): pattern editor + live 3D + PDF.
- Knotly (knotly.com): "lifelike" 3D crochet simulator for amigurumi.
- Pixlaine: pixel/tapestry crochet charts + amigurumi 3D.
- knotjam.com (user 2026-12-19 ~20:10Z): free, closed, on-device web app; per the user, Cosserat-rod XPBD in Rust/WASM ("avbd_*" solver in its bundle) and WebGPU braided/twisted yarn with contact squash and soft shadows; no source, no licence, no import/export. BENCHMARK ONLY (C-15): look, knots and feel targets; copy nothing (specs/product B-1..B-5). Our open, self-contained engine must match it; D-8 later: licence or our own open version.
Gap none of them fill (as far as their pages show): flat-fabric bags and clothes, real cord type (knitted tube), zoom to yarn level, shop/customer view. That gap is ours.

## Cord read (photos IMG_1143, IMG_1144-1147, earlier IMG_1114)
- Arfil cord = small knitted tube (circular-knit "cord"), not twisted plies. Face shows V chevrons along the cord, roughly 2 V columns per side -> likely 4 wales around. My read, to confirm with a macro photo next to a ruler.
- Diameter about 3 mm (vs. finger width). Glossy satin multifilament (polyester or nylon), strong anisotropic highlights along filaments, very few loose fibres (a few flyaways in IMG_1146), slightly flattened where it bends tight.

## Stitch in the maker's fabric (IMG_1144-1147, IMG_1114)
- Columns of stacked V's; each V's point sits on a small hole; round knobs (stitch tops) between columns.
- Best guess: V-stitch family ((dc, ch 1, dc) worked into the gap of the V below), possibly a textured/"wheat" variant. Confidence about 60%. A 10-second video of the maker working one row, or her name for it, settles it.

## Knot and slider candidates (user 19:4xZ list). Licences read 2026-12-19 20:02Z from GitHub repo records plus a root file listing.

| Repo | Gives us | Licence | Decision |
|---|---|---|---|
| followorbounce/knots "Knot Atlas" | three.js rope knots scrubbed step by step, over/under checker | None (no LICENSE file in root) | Ideas only: the step scrubber and the over/under check shape our slider stops and the C-12 crossing test. No code copied. |
| puripant/knot "Knot.js" | browser rope sim: drag, tighten, contacts, min bend radius, GLB export | None (no LICENSE file in root) | Ideas only: min bend radius and tighten-on-drag become check thresholds (C-11). No code copied. |
| AssortedFantasy/knot-check | scrubbable knot animation (two-loop shoelace) | MIT | Usable. Candidate for the slider "simple knot" stop's keyframe scrub glue, if it beats Knots Made Easy data on C-1/C-12. Credit in README if used. |
| knitscape/knitscape (UW, also machineagency/knitscape-2024) | chart-based yarn-level spring sim in the browser | MIT | Usable for ideas and the yarn-spring relax step of the "stitch pattern" stop. Keep CrochetPARADE for crochet patterns unless KnitScape beats it on the checks (it is knitting, not crochet). |
| AelarLiadon/CrochetSim | crochet pattern -> 3D mesh | AGPL-3.0 | Compatible with our GPL-3.0 only as a combined AGPL work (network-use source offer). Ideas only for now; no code until the owner agrees to the AGPL terms for the site. |

Kept: Knots Made Easy (T024 engine), CrochetPARADE (patterns), CT2Yarn (tube look), Jolt (T060 cloth). None of the five above beats them on a check yet.
