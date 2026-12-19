// Hidden acceptance for T012 (CT2Yarn export + chamfer, C-5 harness). usage: node acc-t012.mjs <work> <outdir>
import { ok, done, imp } from './lib.mjs';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const [work, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const ex = await imp(work, 'yarn/data/ct2yarn-export.mjs');
const ch = await imp(work, 'yarn/checks/chamfer.mjs');
ok(typeof ex.parseNpy === 'function', 'exports parseNpy');
ok(typeof ch.chamfer === 'function', 'exports chamfer');
// synthetic .npy v1.0 float32 (3,3)
const hdr = "{'descr': '<f4', 'fortran_order': False, 'shape': (3, 3), }"; let h = hdr; while ((10 + h.length + 1) % 64) h += ' '; h += '\n';
const pre = Buffer.alloc(10); pre.write('\x93NUMPY', 0, 'latin1'); pre[6] = 1; pre[7] = 0; pre.writeUInt16LE(h.length, 8);
const vals = new Float32Array([1, 2, 3, 4, 5, 6, 7.5, -8, 9]);
const npy = Buffer.concat([pre, Buffer.from(h, 'latin1'), Buffer.from(vals.buffer)]);
const ab = npy.buffer.slice(npy.byteOffset, npy.byteOffset + npy.length);
let p; try { p = ex.parseNpy(ab); } catch (e) { p = { error: String(e) }; }
ok(p && p.shape && p.shape.join() === '3,3' && p.data && p.data[7] === -8 && p.data[6] === 7.5, 'parseNpy reads a float32 (3,3) .npy: ' + JSON.stringify(p && (p.shape || p.error)));
const r = spawnSync('node', [work + '/yarn/data/ct2yarn-export.mjs', out], { cwd: work, encoding: 'utf8', timeout: 300000 });
console.log((r.stdout || '').slice(-800), (r.stderr || '').slice(-800));
ok(r.status === 0, 'export CLI exits 0');
const curves = {};
for (const k of ['chain', 'single']) {
  const f = `${out}/${k}.json`; ok(existsSync(f), `${k}.json written`); if (!existsSync(f)) continue;
  const j = JSON.parse(readFileSync(f, 'utf8')); curves[k] = j;
  const pts = (j.strands || []).flat();
  ok(pts.length >= 100 && pts.every(q => q.length === 3 && q.every(Number.isFinite)), `${k}: >= 100 finite xyz points (got ${pts.length})`);
  ok(Number.isFinite(j.diameter) && j.diameter > 0, `${k}: diameter > 0 (got ${j.diameter})`);
  ok(/CT2Yarn/i.test(JSON.stringify(j.source || '')) && /CC BY 4\.0/.test(JSON.stringify(j.license || '')) && /MIT/.test(JSON.stringify(j.license || '')), `${k}: source + license credit (CT2Yarn, MIT, CC BY 4.0)`);
  ok(/e5953bf0636fd0d73277ce7f39c28d9c13e7142a/.test(JSON.stringify(j.source || '')), `${k}: source pins commit e5953bf`);
}
if (curves.chain && curves.single) {
  const c = curves.chain, d = c.diameter, a = 0.7;
  const moved = { diameter: d, strands: c.strands.map(s => s.map(([x, y, z]) => [Math.cos(a) * x - Math.sin(a) * y + 13, Math.sin(a) * x + Math.cos(a) * y - 4, z + 7])) };
  const same = await ch.chamfer(c, moved, { align: true });
  ok(Number.isFinite(same) && same < 0.01 * d, `chamfer(chain, rigidly moved chain) < 0.01 d (got ${same}, d ${d})`);
  const raw = await ch.chamfer(c, moved, { align: false });
  ok(raw > 1 * d, `chamfer without align is large (got ${raw})`);
  const diff = await ch.chamfer(c, curves.single, { align: true });
  ok(diff > same + 0.05 * d, `chamfer(chain, single) clearly larger than self (got ${diff})`);
}
done();
