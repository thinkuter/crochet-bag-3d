// Hidden acceptance for T011 (C-3 linking numbers via pyknotid). usage: node acc-t011.mjs <work>
import { ok, done, circle, imp } from './lib.mjs';
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const work = process.argv[2];
const m = await imp(work, 'yarn/checks/linking.mjs');
ok(typeof m.linkingMatrix === 'function', 'linking.mjs exports linkingMatrix');
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
function torusLink(k, n = 400) { const o = []; for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n, v = 2 * t + k * Math.PI; o.push([(2 + Math.cos(v)) * Math.cos(t), (2 + Math.cos(v)) * Math.sin(t), Math.sin(v)]); } return o; }
const cases = [
  ['Hopf link', [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1)], 1],
  ['separate rings', [circle([0, 0, 0], X, Y, 1), circle([5, 0, 0], X, Z, 1)], 0],
  ['ring beside ring, not through', [circle([0, 0, 0], X, Y, 1), circle([3, 0, 0], X, Z, 1)], 0],
  ['torus link T(2,4)', [torusLink(0), torusLink(1)], 2],
];
for (const [name, strands, want] of cases) {
  let r; try { r = await m.linkingMatrix({ diameter: 0.1, strands }); } catch (e) { r = { error: String(e) }; }
  const v = r && r.matrix ? r.matrix[0][1] : NaN;
  ok(Math.abs(Math.abs(v) - want) < 1e-6 && r.matrix[1][0] === v, `${name}: |Lk| = ${want} (got ${JSON.stringify(r && (r.matrix || r.error))})`);
  ok(r && r.backend === 'pyknotid', `${name}: backend is pyknotid (got ${r && r.backend})`);
}
const h1 = await m.linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1)] });
const h2 = await m.linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1).reverse()] });
ok(h1.matrix[0][1] === -h2.matrix[0][1] && h1.matrix[0][1] !== 0, 'reversing one loop flips the sign');
const three = await m.linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1), circle([9, 0, 0], X, Y, 1)] });
ok(three.matrix.length === 3 && Math.abs(three.matrix[0][1]) === 1 && three.matrix[0][2] === 0 && three.matrix[1][2] === 0, '3 loops: matrix 3x3, only 0-1 linked');
writeFileSync('/tmp/acc-hopf.json', JSON.stringify({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1)] }));
const py = spawnSync('python3', [work + '/yarn/checks/linking.py', '/tmp/acc-hopf.json'], { encoding: 'utf8', timeout: 120000 });
let pj = null; try { pj = JSON.parse(py.stdout.trim().split('\n').pop()); } catch {}
ok(pj && pj.backend === 'pyknotid' && Math.abs(pj.matrix[0][1]) === 1, 'python CLI prints JSON with backend pyknotid: ' + (py.stdout || '').slice(-200) + (py.stderr || '').slice(-300));
done();
