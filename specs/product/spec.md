# Product spec: "Knot Jam for crochet" (top-level goal)

Spec Kit `spec.md`. Created 2026-12-19 20:15 UTC. Every feature spec (e.g. `specs/yarn-level`) serves this goal.

## User's words (2026-12-19 ~20:10Z)
"Goal: "Knot Jam for crochet". People start from a product model, manipulate the cord, knots and stitches, personalise it (stitch, colour, size) while it stays crochetable, then send it to a crochet shop as a written pattern plus stitch chart the shop can recreate (CrochetPARADE pattern <-> 3D)."
"Benchmark: knotjam.com ... Use it for testing only for now: compare our cord look, knots and feel against it. Copy none of its code or assets."
"Later, once we reach a product: either ask its maker for a licence, or make our own open-source version so everyone can use it. Keep our engine open and self-contained so that second path stays possible."

## Users
- Customer: starts from a product, personalises it, orders it.
- Crochet shop / maker: receives a written pattern + stitch chart and makes the exact piece.

## User stories (priority order)
G1 Start from a product. As a customer, I open a product model (first the knotted net shawl with long fringe, then the flap bag) and turn, zoom and handle it down to a single loop of cord.
G2 Play with the cord. As anyone, I drag the cord, tie and untie knots, and pull stitches, and it moves like real cord (C-11) and never passes through anything (C-12, C-13).
G3 Personalise, stay crochetable. As a customer, I change stitch, colour and size; every change is re-checked as a valid crochet pattern (C-7 stitch counts, loops interlock, yarn length budget), and a change that cannot be crocheted is refused with the reason in plain words, never silently accepted.
G4 Send to a shop. As a customer, I send my piece to a crochet shop as a written pattern (US terms; D-3 for more) plus a stitch chart (SVG) plus a 3D view link; the shop can recreate it exactly.
G5 Round trip. As a shop or maker, I paste a CrochetPARADE pattern and get the 3D piece; I edit the 3D piece and get the CrochetPARADE pattern back. Pattern -> 3D -> pattern gives the same stitch graph (C-16).
G6 Open engine. As anyone, I can run, read and reuse the whole engine: it is open source (GPL-3.0 with credited MIT/Apache parts) and self-contained (no closed engine, no network service, no third-party asset needed at run time).

## Functional requirements
PG-1 One stitch graph is the source of truth for 3D, chart, written pattern and the CrochetPARADE text (FR-1 of yarn-level).
PG-2 Crochetability check runs on every edit: stitch counts per row/round, every loop has its parent loop, yarn per colour <= the size's budget, no stitch type outside the library.
PG-3 Export bundle: pattern.txt (written), chart.svg, pattern.crochetparade.txt, materials (cord, colour, length per colour, hook size), 3D link. No personal data in the bundle unless the customer types it.
PG-4 Import: CrochetPARADE text -> stitch graph -> 3D. Parse errors name the line.
PG-5 Engine self-contained: everything ships in the repo or as open-licence npm/pip packages listed in README credits; no code, assets, shaders or model files from any closed product.

## Benchmark: knotjam.com (testing only)
User's description (UNVERIFIED by us): free, closed web app running on device; Cosserat-rod XPBD in Rust/WASM (its bundle calls an "avbd_*" solver); WebGPU braided/twisted-yarn render with contact squash and soft shadows. No source, no licence, no model import/export.
Rules:
- B-1 Testing only: we compare our cord look, knots and feel against it. We copy none of its code, assets, shaders or data, and we do not decompile or extract its bundle.
- B-2 No licence = all rights reserved = ideas only (same rule as research.md "Learn from, do not copy").
- B-3 Its screenshots/recordings are never committed; they live only in CI artifacts (short retention) or the user's device. Only our measured numbers are committed.
- B-4 Comparison check C-15 (tasks.md).
- B-5 Later (decision D-8, at product stage): ask its maker for a licence, or ship our own open-source equivalent. Until then PG-5 keeps the second path open.

## Success criteria
SG-1 A customer goes from product -> personalised piece -> export bundle in < 3 minutes on iPhone, with no help.
SG-2 A crochet maker given only the export bundle makes the piece; the user judges it matches the 3D.
SG-3 C-16 round trip passes for every pattern in yarn/slider/stops.json and the two products.
SG-4 C-15: on the user's side-by-side, our cord look, knots and feel are judged equal or better than knotjam.com on each line of the C-15 sheet.
SG-5 Run cost $0; engine builds from a clean clone with only open-licence packages.

## Out of scope (now)
Payments, accounts, shop directory, shipping. (Sending = producing the bundle and a share link.)

## Decisions only the user can make
D-8 At product stage: ask knotjam's maker for a licence, or build our own open-source version.
D-9 Which shop(s) receive the bundle first, and in what form (link, PDF, email).
