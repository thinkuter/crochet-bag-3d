// Hidden acceptance for T072 (slider stops + pickers). Planner-written harness code. usage: node acc-t072.mjs <work> <outdir>
import { ok, done, imp } from './lib.mjs';
const [work] = process.argv.slice(2);
let m; try { m = await imp(work, 'yarn/slider/stops.mjs'); } catch (e) { ok(false, 'stops.mjs imports: ' + e.message); done(); }
let S; try { S = m.loadStops(); } catch (e) { ok(false, 'loadStops() runs: ' + e.message); done(); }
ok(Array.isArray(S.stops) && S.stops.length === 4, 'exactly 4 stops');
ok(JSON.stringify((S.stops || []).map(s => [s.t, s.id])) === JSON.stringify([[0, 'cord'], [1, 'knot'], [2, 'pattern'], [3, 'product']]), 'stops t/id are 0 cord,1 knot,2 pattern,3 product');
const ids = a => (a || []).map(x => x.id).join(',');
ok(ids(S.knots) === 'overhand,slip,figure-eight,square', 'knot ids exact: ' + ids(S.knots));
ok(ids(S.patterns) === 'chain,sc-swatch,v-stitch,bobble-row,net-mesh', 'pattern ids exact: ' + ids(S.patterns));
ok(ids(S.products) === 'net-shawl,flap-bag', 'product ids exact: ' + ids(S.products));
for (const k of ['knots', 'patterns', 'products']) for (const x of S[k] || [])
  ok(['label', 'credit', 'text'].every(f => typeof x[f] === 'string' && x[f].trim().length > 2), `${k}/${x.id} has label, credit, text`);
const shawl = (S.products || []).find(p => p.id === 'net-shawl');
ok(shawl && /(2[5-9]|[3-9]\d|\d{3})\s*cm/.test(shawl.text), 'net-shawl text names a fringe >= 25 cm');
const eq = (a, b) => a && Math.abs(a.frac - b.frac) < 1e-12 && a.from === b.from && a.to === b.to;
const cases = [[0, { from: 0, to: 1, frac: 0 }], [1.25, { from: 1, to: 2, frac: 0.25 }], [2, { from: 2, to: 3, frac: 0 }], [3, { from: 2, to: 3, frac: 1 }], [-1, { from: 0, to: 1, frac: 0 }], [7, { from: 2, to: 3, frac: 1 }], [0.999, { from: 0, to: 1, frac: 0.999 }]];
for (const [t, want] of cases) { let got; try { got = m.stopAt(t); } catch (e) { got = e.message; } ok(eq(got, want), `stopAt(${t}) = ${JSON.stringify(want)} (got ${JSON.stringify(got)})`); }
for (const bad of [NaN, 'x', undefined]) { let threw = null; try { m.stopAt(bad); } catch (e) { threw = e; } ok(threw instanceof RangeError, `stopAt(${String(bad)}) throws RangeError`); }
let C = []; try { C = m.combinations(); } catch (e) { ok(false, 'combinations() runs: ' + e.message); }
ok(C.length === 40, `40 combinations (got ${C.length})`);
ok(new Set(C.map(c => c.key)).size === 40 && C.every(c => c.key === `${c.knot}/${c.pattern}/${c.product}`), 'keys unique and knot/pattern/product');
try { const p = m.pick({ knot: 'slip', pattern: 'net-mesh', product: 'flap-bag' }); ok(p.knot.id === 'slip' && p.pattern.id === 'net-mesh' && p.product.id === 'flap-bag' && typeof p.pattern.text === 'string', 'pick returns full objects'); } catch (e) { ok(false, 'pick works: ' + e.message); }
{ let msg = ''; try { m.pick({ knot: 'granny-knot', pattern: 'chain', product: 'flap-bag' }); } catch (e) { msg = e.message; } ok(msg.includes('granny-knot'), 'pick throws naming an unknown id'); }
done();
