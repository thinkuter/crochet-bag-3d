// SPDX-License-Identifier: GPL-3.0-or-later
// Tests for yarn/pattern/adapter.mjs (T040). Exits 1 on any failure.
// Credit: CrochetPARADE (codeberg.org/crochetparade, GPL-3.0).
import * as m from './adapter.mjs';

let fail = 0;
function assert(cond, msg) {
  console.log((cond ? 'PASS ' : 'FAIL ') + msg);
  if (!cond) fail++;
}

// 1. Small pattern: 25ch + 24sc = 49 stitches; every sc has a ch parent.
const s = '25ch,turn\n24sc,turn\n';
let h;
try { h = m.parse(s); } catch (e) { assert(false, 'parse small throws: ' + e.message); h = null; }
if (h) {
  const ch = h.stitches.filter(x => x.type === 'ch');
  const sc = h.stitches.filter(x => x.type === 'sc');
  assert(h.stitches.length === 49 && ch.length === 25 && sc.length === 24,
    `25ch + 24sc = 49 stitches (got ${h.stitches.length}: ${ch.length} ch, ${sc.length} sc)`);
  const byId = new Map(h.stitches.map(x => [x.id, x]));
  assert(sc.every(x => Array.isArray(x.parents) && x.parents.some(p => byId.get(p) && byId.get(p).type === 'ch')),
    'every sc in row 2 has a ch parent (parents[] of ids)');
  assert(m.toText(h) === s, 'small pattern round-trips');
}

// 2. Round trip on bag.txt (character for character).
const bag = `COLOR:beige|#CFBC9C
25ch,turn
24sc,turn
(24sc,turn
)*14
( (1sc,1dc)*12,turn
24sc,turn
)*3
( 1sc,(1dc,1sc)*11,1dc,turn
24sc,turn
)*3
COLOR:black|#161616
(24sc,turn
)*2
COLOR:beige|#CFBC9C
24sc,turn
`;
let g;
try { g = m.parse(bag); } catch (e) { assert(false, 'parse(bag.txt) throws: ' + e.message); g = null; }
if (g) {
  assert(Array.isArray(g.stitches) && g.stitches.length > 200,
    `parse(bag.txt) gives stitches[] (${g && g.stitches.length})`);
  const t = m.toText(g);
  assert(t === bag, 'C-7: toText(parse(bag.txt)) is identical to bag.txt');
  if (t !== bag) {
    const i = [...t].findIndex((c, k) => c !== bag[k]);
    console.log('first diff at char', i, JSON.stringify(bag.slice(Math.max(0, i - 30), i + 30)),
      'vs', JSON.stringify(String(t).slice(Math.max(0, i - 30), i + 30)));
  }
  const again = m.toText(m.parse(m.toText(g)));
  assert(again === bag, 'C-7: text -> graph -> text -> graph -> text stable');
}

// 3. attachPositions gives finite positions.
if (g) {
  const layout = { nodes: g.stitches.map((s, i) => ({ x: i * 0.5, y: i * 0.2, z: 0 })) };
  const r = m.attachPositions(g, layout);
  const st = (r && r.stitches) || g.stitches;
  const withPos = st.filter(x => x.position && x.position.every && x.position.every(Number.isFinite)).length;
  assert(withPos === st.length && st.every(x => !x.position || x.position.every(Number.isFinite)),
    `attachPositions gives finite [x,y,z] positions (${withPos}/${st.length})`);
}

// 4. Layout with fewer nodes than stitches: extra stitches keep no position.
if (g) {
  const layout = { nodes: g.stitches.slice(0, 3).map((s, i) => ({ x: i, y: i, z: i })) };
  const r = m.attachPositions(g, layout);
  const st = r.stitches;
  assert(st[0].position && st[1].position && st[2].position,
    'first 3 stitches get positions');
  assert(!st[3].position, '4th stitch (beyond nodes) has no position');
}

// 5. attachPositions guards non-finite layout values.
if (g) {
  const layout = { nodes: [{ x: NaN, y: 0, z: 0 }, { x: 1, y: Infinity, z: 0 }, { x: 2, y: 2, z: 2 }] };
  const r = m.attachPositions(g, layout);
  const st = r.stitches;
  assert(!st[0].position && !st[1].position && st[2].position,
    'non-finite layout values produce no position; finite value does');
}

if (fail > 0) { console.log(`\n${fail} test(s) failed`); process.exit(1); }
console.log('ALL ADAPTER TESTS PASS');
