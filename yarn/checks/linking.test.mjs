// SPDX-License-Identifier: GPL-3.0-or-later
// T011 yarn-level C-3 interlock tests: linking number via pyknotid.
// Tests: Hopf link -> |Lk|=1; two far rings -> 0; T(2,4) torus link -> |Lk|=2;
// reversing one loop flips the sign; 3-loop matrix shape; python CLI prints pyknotid JSON.
// Exits 1 on failure.
import { linkingMatrix } from './linking.mjs';
import { interlockOk } from './linking.mjs';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const failures = [];

function circle(c, u, v, r, n = 200) {
  const o = [];
  for (let i = 0; i < n; i++) {
    const t = 2 * Math.PI * i / n;
    o.push([
      c[0] + r * (Math.cos(t) * u[0] + Math.sin(t) * v[0]),
      c[1] + r * (Math.cos(t) * u[1] + Math.sin(t) * v[1]),
      c[2] + r * (Math.cos(t) * u[2] + Math.sin(t) * v[2]),
    ]);
  }
  return o;
}

function torusLink(k, n = 400) {
  const o = [];
  for (let i = 0; i < n; i++) {
    const t = 2 * Math.PI * i / n;
    const v = 2 * t + k * Math.PI;
    o.push([(2 + Math.cos(v)) * Math.cos(t),
            (2 + Math.cos(v)) * Math.sin(t),
            Math.sin(v)]);
  }
  return o;
}

async function check(name, cond) {
  console.log((cond ? 'PASS ' : 'FAIL ') + name);
  if (!cond) failures.push(name);
}

async function main() {
  const cases = [
    ['Hopf link', [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1)], 1],
    ['separate rings', [circle([0, 0, 0], X, Y, 1), circle([5, 0, 0], X, Z, 1)], 0],
    ['ring beside ring, not through', [circle([0, 0, 0], X, Y, 1), circle([3, 0, 0], X, Z, 1)], 0],
    ['torus link T(2,4)', [torusLink(0), torusLink(1)], 2],
  ];
  for (const [name, strands, want] of cases) {
    let r;
    try { r = await linkingMatrix({ diameter: 0.1, strands }); }
    catch (e) { r = { error: String(e) }; }
    const v = r && r.matrix ? r.matrix[0][1] : NaN;
    check(`${name}: |Lk| = ${want}`, Math.abs(Math.abs(v) - want) < 1e-6 && r.matrix[1][0] === v);
    check(`${name}: backend is pyknotid`, r && r.backend === 'pyknotid');
  }

  const h1 = await linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1)] });
  const h2 = await linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1).reverse()] });
  check('reversing one loop flips the sign',
    h1.matrix[0][1] === -h2.matrix[0][1] && h1.matrix[0][1] !== 0);

  const three = await linkingMatrix({ diameter: 0.1, strands: [circle([0, 0, 0], X, Y, 1), circle([1, 0, 0], X, Z, 1), circle([9, 0, 0], X, Y, 1)] });
  check('3 loops: matrix 3x3, only 0-1 linked',
    three.matrix.length === 3 &&
    Math.abs(three.matrix[0][1]) === 1 &&
    three.matrix[0][2] === 0 &&
    three.matrix[1][2] === 0);

  // interlockOk: child passes through parent -> |Lk| 1; not through -> 0
  const mat = [[0, 1, 0], [1, 0, 0], [0, 0, 0]];
  check('interlockOk linked parent passes', interlockOk(mat, [{ child: 0, parents: [1] }]) === true);
  check('interlockOk wrong parent fails', interlockOk(mat, [{ child: 0, parents: [2] }]) === false);
  check('interlockOk no-parent extra link fails', interlockOk([[0, 1], [1, 0]], [{ child: 0, parents: [] }]) === false);

  if (failures.length) {
    console.log(`\n${failures.length} test(s) failed:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('ALL LINKING TESTS PASS');
}

main().catch((e) => {
  console.error('FAIL test harness threw:', e);
  process.exit(1);
});
