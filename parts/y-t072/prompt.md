# T072: slider stops and pickers (yarn/slider/stops.json + yarn/slider/stops.mjs)
Read spec.md (P6, FR-13, FR-14) and tasks.md (T072). Write:
- `yarn/slider/stops.json`: `{"stops":[...4], "knots":[...4], "patterns":[...5], "products":[...2]}`.
  - stops: exactly 4 objects, t = 0,1,2,3 in order, ids "cord","knot","pattern","product", each with `{t,id,label}`.
  - knots ids exactly: "overhand","slip","figure-eight","square". patterns ids exactly: "chain","sc-swatch","v-stitch","bobble-row","net-mesh". products ids exactly: "net-shawl","flap-bag".
  - every knot/pattern/product object: `{id, label, credit, text}`. text = short instructions in YOUR OWN words (crochet US terms, e.g. "ch 1, sc in each st"), never copied from a book or site. credit = where the idea comes from, e.g. "Knots Made Easy engine (MIT)", "CrochetPARADE (GPL-3.0)", "own pattern". net-shawl text must say the fringe is at least 25 cm long.
- `yarn/slider/stops.mjs` exporting:
  - `loadStops()` -> the parsed JSON (read with node:fs relative to the module file via `new URL('./stops.json', import.meta.url)`).
  - `stopAt(t)` -> `{from, to, frac}`: clamp t into [0,3]; from = min(floor(t),2); to = from+1; frac = t-from (so t=3 gives {from:2,to:3,frac:1}, t=1.25 gives {from:1,to:2,frac:0.25}, t=-1 gives {from:0,to:1,frac:0}). NaN or non-number throws RangeError.
  - `combinations()` -> array of 40 objects `{knot, pattern, product, key}` with key "knot/pattern/product", every knot x pattern x product once.
  - `pick({knot, pattern, product})` -> `{knot, pattern, product}` with the full objects; unknown id throws Error naming the bad id.
- Test file `yarn/slider/stops.test.mjs` (exit 1 on failure).
No npm packages. Credits header: "SPDX-License-Identifier: GPL-3.0-or-later". (stops.json has no comments: JSON.)

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
