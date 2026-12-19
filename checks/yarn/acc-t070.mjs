// Hidden acceptance for T070 (slider bake check C-13 + ipctk CCD). Planner-written harness code. usage: node acc-t070.mjs <work> <outdir>
import { ok, done, imp, line, helix } from './lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { spawnSync } from 'node:child_process';
const [work, outArg] = process.argv.slice(2); const out = join(outArg, 'bakes'); mkdirSync(out, { recursive: true });
let m; try { m = await imp(work, 'yarn/checks/slider-check.mjs'); } catch (e) { ok(false, 'slider-check.mjs imports: ' + e.message); done(); }
const D = 1, flat = s => s.flat(), len = s => s.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - s[i][0], p[1] - s[i][1], p[2] - s[i][2]), 0);
const mk = (framesPts, extra = {}) => ({ rest_length: framesPts[0].reduce((a, s) => a + len(s), 0), diameter: D, frames: framesPts.map(f => f.map(flat)), ...extra });
const sh = (s, d) => s.map(p => p.map((v, k) => v + d[k]));
// strands sampled every 0.25 D
const A = line([-5, 0, 0], [5, 0, 0], 41), B = line([-5, 2, 0], [5, 2, 0], 41);
const good1 = mk(Array.from({ length: 21 }, (_, i) => [sh(A, [0, 0, 0.1 * i]), sh(B, [0, 0, 0.1 * i])]));
const H = helix(1.5, 1.2, 3, 0.25), rot = (s, a) => s.map(([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]);
const good2 = mk(Array.from({ length: 31 }, (_, i) => [rot(H, 0.1 * i)]));
const jump = mk([[A, B], [sh(A, [0, 0, 0.1]), sh(B, [0, 0, 0.1])], [sh(A, [0, 0, 0.6]), sh(B, [0, 0, 0.6])]]);
const C = line([0, -5, 1.5], [0, 5, 1.5], 41);
const cross = mk([[A, C], [A, sh(C, [0, 0, -3])]]);
const scale = (s, f) => s.map(([x, y, z]) => [x * f, y, z]);
const stretch = mk(Array.from({ length: 7 }, (_, i) => [scale(A, 1 + 0.01 * i)]));
const overlap = mk([[A, sh(A, [0, 0.8, 0])]]);
const recount = mk([[A, B], [A]]);
const bakes = { good1, good2, jump, cross, stretch, overlap, recount };
const run = b => { try { return m.checkFrames(JSON.parse(JSON.stringify(b))); } catch (e) { return { threw: e.message }; } };
const fin = x => typeof x === 'number' && Number.isFinite(x);
let r;
r = run(good1); ok(r.pass === true, `parallel translation passes (${JSON.stringify(r).slice(0, 300)})`);
ok(fin(r.maxStep) && Math.abs(r.maxStep - 0.1) < 1e-6, `maxStep 0.1 D for translation (got ${r.maxStep})`);
ok(fin(r.minDistance) && Math.abs(r.minDistance - 2) < 1e-6, `minDistance 2 D (got ${r.minDistance})`);
r = run(good2); ok(r.pass === true, `slowly rotating helix pitch 1.2 D passes (${JSON.stringify(r).slice(0, 300)})`);
ok(fin(r.minDistance) && r.minDistance > 1.0 && r.minDistance < 1.2, `helix minDistance in (1.0,1.2) D (got ${r.minDistance})`);
r = run(jump); ok(r.pass === false && fin(r.maxStep) && Math.abs(r.maxStep - 0.5) < 1e-6, `0.5 D frame jump fails with maxStep 0.5 (got pass ${r.pass}, ${r.maxStep})`);
r = run(cross); ok(r.pass === false, 'strands crossing between clean frames fail');
r = run(stretch); ok(r.pass === false && fin(r.lengthRatioMax) && r.lengthRatioMax > 1.05, `6% stretch fails on length (ratioMax ${r.lengthRatioMax}, maxStep ${r.maxStep})`);
ok(fin(r.maxStep) && r.maxStep <= 0.25, 'stretch case keeps small steps (fails on length only)');
r = run(overlap); ok(r.pass === false && fin(r.minDistance) && Math.abs(r.minDistance - 0.8) < 1e-6, `0.8 D overlap fails (minDistance ${r.minDistance})`);
r = run(recount); ok(r.pass === false, 'strand count change without stop_frames fails');
r = run({ ...good1, frames: [[[0, 0, NaN, 1, 0, 0]]] }); ok(r.pass === false && !r.threw, 'NaN input -> pass false, no throw');
ok(r.failures === undefined || Array.isArray(r.failures), 'failures is an array');
r = run({ rest_length: 1, diameter: 0, frames: [] }); ok(r.pass === false && !r.threw, 'D=0 / empty frames -> pass false, no throw');
// speed: 10 strands x 200 points x 120 frames
const many = Array.from({ length: 10 }, (_, k) => line([0, 1.5 * k, 0], [49.75, 1.5 * k, 0], 200));
const big = mk(Array.from({ length: 120 }, (_, i) => many.map(s => sh(s, [0, 0, 0.01 * i]))));
const t0 = Date.now(); r = run(big); const secs = (Date.now() - t0) / 1000;
ok(r.pass === true && secs < 60, `10x200x120 bake passes in < 60 s (${secs.toFixed(1)} s, pass ${r.pass})`);
// CLI
for (const [k, b] of Object.entries(bakes)) writeFileSync(join(out, k + '.json'), JSON.stringify(b));
const cli = f => spawnSync('node', ['yarn/checks/slider-check.mjs', join(out, f + '.json')], { cwd: work, encoding: 'utf8', timeout: 60000 });
ok(cli('good1').status === 0 && cli('jump').status === 1, 'CLI exits 0 on good, 1 on bad');
// ipctk CCD
const py = f => spawnSync('python3', ['yarn/checks/slider_ccd.py', join(out, f + '.json')], { cwd: work, encoding: 'utf8', timeout: 300000 });
const have = spawnSync('python3', ['-c', 'import ipctk'], { encoding: 'utf8' }).status === 0;
ok(have, 'ipctk importable in this job (harness)');
if (have) for (const [f, want] of [['good1', 0], ['good2', 0], ['cross', 1]]) {
  const p = py(f); let j = null; try { j = JSON.parse(p.stdout.trim().split('\n').pop()); } catch {}
  console.log(f, (p.stdout || '').slice(-400), (p.stderr || '').slice(-800));
  ok(p.status === want && j && j.pass === (want === 0), `slider_ccd.py ${f}: exit ${want} and pass ${want === 0} (got exit ${p.status}, ${JSON.stringify(j)})`);
  if (f === 'cross') ok(j && j.first_bad_step === 0, 'cross: first_bad_step 0');
}
done();
