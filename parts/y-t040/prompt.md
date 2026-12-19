# T040: CrochetPARADE adapter -> stitch graph (C-7)
CrochetPARADE (GPL-3.0, codeberg.org/crochetparade) is the pattern language used in `pattern/bag.txt` (read it). Write `yarn/pattern/adapter.mjs` exporting:
- `parse(text)` -> `{lines, stitches:[{id, type, row, parents:[ids], color}] , ...}`. Expand repeats `(...)*n` and counts like `24sc`, `(1sc,1dc)*12`; `COLOR:name|#hex` lines set the colour; `turn` ends a row. Row 1 `25ch` gives 25 ch stitches; each later stitch's `parents` = the id(s) of the stitch(es) in the previous row it is worked into (work back along the previous row after a turn; ch row: sc goes into ch). Keep everything needed to reproduce the text exactly.
- `toText(graph)` -> the ORIGINAL text, character for character (C-7 round trip: `toText(parse(t)) === t`). Simplest: store the source lines/tokens in the graph and rebuild from them.
- `attachPositions(graph, layout)` -> graph with `position:[x,y,z]` on stitches, where `layout` is the CrochetPARADE solver output `{nodes:[{x,y,z,...}], ...}` (node i -> i-th stitch in order; stitches beyond the nodes get no position). Positions must be finite.
Test: `'25ch,turn\n24sc,turn\n'` gives 49 stitches (25 ch, 24 sc), every sc has a ch parent. Credit CrochetPARADE (GPL-3.0).

Rules for every file you write:
- Plain JavaScript ES modules (.mjs), runnable with Node 22 (`node file.mjs`). NOT TypeScript (deviation from plan.md, agreed by the planner). No npm packages except the ones named below; no CDNs.
- Units: metres unless named otherwise. No NaN, ever (guard zero-length vectors and repeated points).
- Put a licence/credit header comment at the top of each file: "SPDX-License-Identifier: GPL-3.0-or-later" plus credits named below.
- Your own tests go in the test file listed; they must exit 1 on failure. The planner also runs hidden acceptance checks with the exact API below; the check output is sent back to you if something fails.
