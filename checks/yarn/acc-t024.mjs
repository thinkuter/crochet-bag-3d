// Hidden acceptance for T024 (cord physics + knot playground on Knots Made Easy, C-1 C-2 C-4 C-10 C-11). usage: node acc-t024.mjs <work> <outdir>
import { ok, done, imp } from './lib.mjs'; import { readFileSync, existsSync } from 'node:fs'; import { join } from 'node:path';
const [work, out] = process.argv.slice(2);
// candidate A = Knots Made Easy (default); candidate B = Jolt rod: SIM_MODULE=yarn/sim/c11-jolt.mjs SIM_PAGE=yarn/pages/cord-sim-jolt.html SIM_CREDIT=jolt
const SIM = process.env.SIM_MODULE || 'yarn/sim/c11.mjs', PAGE = process.env.SIM_PAGE || 'yarn/pages/cord-sim.html', JOLT = process.env.SIM_CREDIT === 'jolt';
const arfilP = join(work, 'yarn/cord/arfil.json'); ok(existsSync(arfilP), 'yarn/cord/arfil.json exists');
const A = existsSync(arfilP) ? JSON.parse(readFileSync(arfilP, 'utf8')) : {};
ok(/placeholder until D-6/i.test(JSON.stringify(A)), 'arfil.json marks its numbers "placeholder until D-6"');
ok(['diameter_mm', 'wales', 'v_period_mm', 'linear_density_g_per_m'].every(k => typeof A[k] === 'number' && A[k] > 0), 'arfil.json has diameter_mm, wales, v_period_mm, linear_density_g_per_m');
const m = await imp(work, SIM); ok(typeof m.makeSim === 'function', 'exports makeSim');
const fin = P => P.every(p => p.every(Number.isFinite));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// C-11a mass
const s = await m.makeSim({ knot: 'straight', length_m: 0.5 });
ok(s && s.n > 10 && typeof s.step === 'function', `makeSim straight 0.5 m (n=${s && s.n})`);
const want = A.linear_density_g_per_m * 0.5 / 1000; ok(Math.abs(s.mass - want) / want <= 0.05, `C-11a mass ${s.mass} kg vs ${want} kg (+-5%)`);
ok(Math.abs(s.restLength - 0.5) < 0.01, `rest length 0.5 m (got ${s.restLength})`);
// C-11b / C-4 hang from end and pull: stretch <= 1%
s.grab(0, s.positions()[0]); for (let i = 0; i < 120; i++) s.step();
ok(fin(s.positions()), 'C-8 no NaN while hanging'); const hang = s.length();
ok(Math.abs(hang - s.restLength) / s.restLength <= 0.01, `C-11b/C-4 hanging length within 1% of rest (${(hang * 100).toFixed(2)} cm)`);
// C-11e settle: release a held-up cord over the table, count bounces of the lowest point
const t = await m.makeSim({ knot: 'straight', length_m: 0.3 }); const p0 = t.positions(); const mid = Math.floor(t.n / 2);
t.grab(mid, [p0[mid][0], p0[mid][1] + 0.05, p0[mid][2]]); for (let i = 0; i < 30; i++) t.step(); t.release(mid);
let prev = null, dirs = 0, last = 0, settled = -1, ys = [];
for (let f = 0; f < 120; f++) { const q = t.positions(); t.step(); const P = t.positions(); const v = Math.max(...P.map((p, i) => dist(p, q[i]))) * 60; ys.push(P[mid][1]);
  if (settled < 0 && v < 0.005) settled = f; }
for (let i = 2; i < ys.length; i++) { const d = Math.sign(ys[i] - ys[i - 1]); if (d && last && d !== last && Math.abs(ys[i] - ys[i - 1]) > 1e-4) dirs++; if (d) last = d; }
ok(settled >= 0 && settled <= 60, `C-11e settles within 1 s (frame ${settled}, speed < 5 mm/s)`);
ok(Math.floor(dirs / 2) <= 2, `C-11e at most 2 bounces (${Math.floor(dirs / 2)})`);
// C-2 during a drag + C-1 continuity
const k = await m.makeSim({ knot: 'overhand', length_m: 0.6 }); const d = 2 * (k.radius + (k.displacementPeak ?? 0)); /* C-12: rendered outer diameter = 2*(tube radius + texture displacement peak) */ let minD = Infinity, maxGap = 0; const end = k.n - 1;
k.grab(end, k.positions()[end]);
for (let f = 0; f < 90; f++) { const e = k.positions()[end]; k.move(end, [e[0] + 0.002, e[1], e[2]]); k.step(); const P = k.positions();
  if (!fin(P)) { minD = -1; break; }
  if (f % 10 === 9) { for (let i = 0; i < P.length; i++) for (let j = i + Math.max(3, Math.ceil(2.2 * d / (k.restLength / (k.n - 1)))); j < P.length; j++) minD = Math.min(minD, dist(P[i], P[j])); }
  for (let i = 1; i < P.length; i++) maxGap = Math.max(maxGap, dist(P[i], P[i - 1])); }
ok(minD >= 1.0 * d, `C-2/C-12 no self-pass or overlap during drag (min ${(minD * 1000).toFixed(2)} mm >= 1.0 rendered d = ${(d * 1000).toFixed(2)} mm)`);
ok(maxGap <= 1.5 * k.restLength / (k.n - 1), `C-1/C-4 no gaps while dragging (max segment ${(maxGap * 1000).toFixed(2)} mm)`);
// C-11g speed: 1 m of cord, 60 steps under 1 s on the CI CPU
const p = await m.makeSim({ knot: 'straight', length_m: 1 }); const t0 = performance.now(); for (let i = 0; i < 60; i++) p.step(); const ms = performance.now() - t0;
ok(ms < 1000, `C-11g/T024 60 steps of 1 m cord in ${ms.toFixed(0)} ms (< 1000 = 60 fps on CI)`);
const src = [SIM, PAGE].map(f => existsSync(join(work, f)) ? readFileSync(join(work, f), 'utf8') : '').join('\n');
ok((JOLT ? /Jolt/i.test(src) : /Knots Made Easy|behnamazimi\/knots/i.test(src)) && /MIT/.test(src), JOLT ? 'credits Jolt Physics / JoltPhysics.js (MIT)' : 'credits Knots Made Easy (MIT)');
// page
const puppeteer = (await import('puppeteer-core')).default; const http = await import('node:http'); const { extname } = await import('node:path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = join(work, decodeURIComponent(q.url.split('?')[0])); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const port = srv.address().port; const errs = [];
const b = await puppeteer.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try { const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  pg.on('console', c => c.type() === 'error' && errs.push(c.text())); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(`http://127.0.0.1:${port}/${PAGE}`, { waitUntil: 'load', timeout: 60000 });
  await pg.waitForFunction('window.__ready === true', { timeout: 60000 }).catch(() => {});
  ok(await pg.evaluate('window.__ready === true'), 'page sets window.__ready'); ok(await pg.$('canvas') !== null, 'page has a canvas');
  await pg.touchscreen.tap(195, 420); await new Promise(r => setTimeout(r, 500));
  await pg.screenshot({ path: join(out, JOLT ? 'cord-sim-jolt.png' : 'cord-sim.png') }); ok(errs.length === 0, `0 console errors (${errs.slice(0, 3).join(' | ')})`);
} catch (e) { ok(false, 'page run: ' + e.message); } finally { await b.close(); srv.close(); }
done();
