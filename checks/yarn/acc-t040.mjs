// Hidden acceptance for T040 (CrochetPARADE adapter, C-7). usage: node acc-t040.mjs <work> <outdir>  (check.sh solves the layout first)
import { ok, done, imp } from './lib.mjs'; import { readFileSync, existsSync } from 'node:fs'; import { join } from 'node:path';
const [work, out] = process.argv.slice(2);
const m = await imp(work, 'yarn/pattern/adapter.mjs');
ok(['parse', 'toText', 'attachPositions'].every(k => typeof m[k] === 'function'), 'exports parse, toText, attachPositions');
const bag = readFileSync(join(work, 'pattern/bag.txt'), 'utf8');
let g; try { g = m.parse(bag); } catch (e) { ok(false, 'parse(bag.txt) throws: ' + e.message); }
ok(g && Array.isArray(g.stitches) && g.stitches.length > 200, `parse(bag.txt) gives stitches[] (${g && g.stitches && g.stitches.length})`);
if (g) { const t = m.toText(g); ok(t === bag, 'C-7: toText(parse(bag.txt)) is identical to bag.txt'); if (t !== bag) { const i = [...t].findIndex((c, k) => c !== bag[k]); console.log('first diff at char', i, JSON.stringify(bag.slice(Math.max(0, i - 30), i + 30)), 'vs', JSON.stringify(String(t).slice(Math.max(0, i - 30), i + 30))); }
  const again = m.toText(m.parse(m.toText(g))); ok(again === bag, 'C-7: text -> graph -> text -> graph -> text stable'); }
const s = '25ch,turn\n24sc,turn\n'; let h; try { h = m.parse(s); } catch (e) { ok(false, 'parse small throws: ' + e.message); }
if (h && h.stitches) { const ch = h.stitches.filter(x => x.type === 'ch'), sc = h.stitches.filter(x => x.type === 'sc');
  ok(h.stitches.length === 49 && ch.length === 25 && sc.length === 24, `25ch + 24sc = 49 stitches (got ${h.stitches.length}: ${ch.length} ch, ${sc.length} sc)`);
  const byId = new Map(h.stitches.map(x => [x.id, x]));
  ok(sc.every(x => Array.isArray(x.parents) && x.parents.some(p => byId.get(p) && byId.get(p).type === 'ch')), 'every sc in row 2 has a ch parent (parents[] of ids)');
  ok(m.toText(h) === s, 'small pattern round-trips'); }
const lay = join(out, 'layout.json');
if (existsSync(lay) && g) { const L = JSON.parse(readFileSync(lay, 'utf8')); const r = m.attachPositions(g, L); const st = (r && r.stitches) || g.stitches;
  const withPos = st.filter(x => x.position && x.position.every && x.position.every(Number.isFinite)).length;
  ok(withPos > 0 && st.every(x => !x.position || x.position.every(Number.isFinite)), `attachPositions gives finite [x,y,z] positions (${withPos}/${st.length})`);
  if (withPos !== (L.nodes || []).length) console.log(`WARN (soft, unverified rule): ${withPos} positioned stitches vs ${(L.nodes || []).length} solver nodes`);
} else ok(false, 'layout.json from the CrochetPARADE solve exists');
done();
