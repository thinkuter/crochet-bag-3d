// Hidden acceptance for T021 (procedural Arfil knitted-tube bake, C-10). usage: node acc-t021.mjs <work> <outdir>
import { ok, done } from './lib.mjs'; import { readPng } from './png.mjs';
import { spawnSync } from 'node:child_process'; import { existsSync, mkdirSync } from 'node:fs'; import { join } from 'node:path';
const [work, outArg] = process.argv.slice(2); const out = join(outArg, 'bake'); mkdirSync(out, { recursive: true });
const t0 = Date.now(); const r = spawnSync('node', ['yarn/cord/bake.mjs', out], { cwd: work, encoding: 'utf8', timeout: 180000 });
const secs = (Date.now() - t0) / 1000; console.log((r.stdout || '').slice(-800), (r.stderr || '').slice(-1500));
ok(r.status === 0, `bake.mjs exits 0 (status ${r.status})`); ok(secs < 120, `bake runs in < 120 s (${secs.toFixed(1)} s)`);
const names = ['height', 'normal', 'ao', 'dir', 'preview']; const M = {};
for (const n of names) { const f = join(out, n + '.png'); ok(existsSync(f), `${n}.png written`); if (!existsSync(f)) continue;
  try { M[n] = readPng(f); } catch (e) { ok(false, `${n}.png decodes: ${e.message}`); continue; }
  ok(M[n].w === 2048 && M[n].h === 512 && M[n].depth === 8 && !M[n].unsupported, `${n}.png is 2048x512 8-bit non-interlaced (got ${M[n].w}x${M[n].h} depth ${M[n].depth} type ${M[n].ctype})`); }
const W = 2048, H = 512, good = n => M[n] && M[n].data && M[n].w === W && M[n].h === H;
const chan = (n, c) => { const d = M[n].data, a = new Float64Array(W * H); for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + c] / 255; return a; };
const mean = a => a.reduce((s, v) => s + v, 0) / a.length, std = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
function acorr(a, dx, dy) { const m = mean(a); let num = 0, den = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = a[y * W + x] - m, u = a[((y + dy) % H) * W + ((x + dx) % W)] - m; num += v * u; den += v * v; } return den ? num / den : 0; }
if (good('height')) { const h = chan('height', 0);
  const ax = acorr(h, 256, 0), ay = acorr(h, 0, 128), hx = acorr(h, 128, 0), hy = acorr(h, 0, 64);
  ok(ax > 0.6, `C-10d: height repeats every 256 px along x (8 V periods per tile), r=${ax.toFixed(3)}`);
  ok(ay > 0.6, `C-10a: height repeats every 128 px around y (W=4 wales), r=${ay.toFixed(3)}`);
  ok(ax - hx >= 0.05 && ay - hy >= 0.05, `period lags beat half-period lags (x ${ax.toFixed(2)} vs ${hx.toFixed(2)}, y ${ay.toFixed(2)} vs ${hy.toFixed(2)})`);
  let sx = 0, nx = 0, wx = 0, sy = 0, ny = 0, wy = 0;
  for (let y = 0; y < H; y++) { for (let x = 1; x < W; x++) { sx += Math.abs(h[y * W + x] - h[y * W + x - 1]); nx++; } wx += Math.abs(h[y * W] - h[y * W + W - 1]); }
  for (let x = 0; x < W; x++) { for (let y = 1; y < H; y++) { sy += Math.abs(h[y * W + x] - h[(y - 1) * W + x]); ny++; } wy += Math.abs(h[x] - h[(H - 1) * W + x]); }
  ok(wx / H <= 2 * sx / nx + 1e-3, `C-10d: no seam across x wrap (${(wx / H).toFixed(4)} vs neighbour ${(sx / nx).toFixed(4)})`);
  ok(wy / W <= 2 * sy / ny + 1e-3, `C-10d: no seam across y wrap (${(wy / W).toFixed(4)} vs neighbour ${(sy / ny).toFixed(4)})`);
  const lv = new Set(M.height.data.filter((_, i) => i % 4 === 0)).size; ok(lv >= 128, `C-10e: height has real relief, ${lv} distinct levels >= 128`);
  // filament streaks: high-pass residual (pixel minus 5x5 box) carries > 2% of variance
  let hp = 0; const vr = std(h) ** 2; let cnt = 0;
  for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) { let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += h[(y + j) * W + x + i]; hp += (h[y * W + x] - s / 25) ** 2; cnt++; }
  ok(hp / cnt > 0.02 * vr, `C-10c: fine filament detail in height (high-pass ${(hp / cnt / vr * 100).toFixed(2)}% of variance > 2%)`); }
if (good('normal')) { const R = chan('normal', 0), G = chan('normal', 1), B = chan('normal', 2);
  ok(Math.abs(mean(R) - 0.5) < 0.06 && Math.abs(mean(G) - 0.5) < 0.06 && mean(B) > 0.75, `normal map is tangent-space (means R ${mean(R).toFixed(3)} G ${mean(G).toFixed(3)} B ${mean(B).toFixed(3)})`);
  ok(std(R) > 0.03 && std(G) > 0.03, `normal map has relief (std R ${std(R).toFixed(3)} G ${std(G).toFixed(3)})`); }
if (good('ao')) { const a = chan('ao', 0); const mid = a.filter(v => v > 0.2 && v < 0.8).length / a.length;
  ok(mean(a) > 0.4 && mean(a) < 0.95 && std(a) > 0.03 && mid > 0.2, `ao plausible (mean ${mean(a).toFixed(3)} std ${std(a).toFixed(3)} midtones ${(mid * 100).toFixed(1)}%)`); }
if (good('dir')) { const R = chan('dir', 0), G = chan('dir', 1); ok(std(R) + std(G) > 0.03, `C-10c: filament direction map varies (std ${(std(R) + std(G)).toFixed(3)})`); }
const ready = names.filter(good);
for (let i = 0; i < ready.length; i++) for (let j = i + 1; j < ready.length; j++) { const a = M[ready[i]].data, b = M[ready[j]].data; let s = 0; for (let k = 0; k < a.length; k += 4) s += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]); s /= (a.length / 4) * 3 * 255; ok(s > 0.02, `${ready[i]} and ${ready[j]} are different maps (mean diff ${s.toFixed(3)})`); }
if (good('preview')) { const d = M.preview.data, cs = new Set(); for (let k = 0; k < d.length; k += 4) cs.add((d[k] << 16) | (d[k + 1] << 8) | d[k + 2]); ok(cs.size >= 1000, `preview is a shaded render (${cs.size} colours >= 1000)`); }
console.log('NOTE: KTX2 not checked (no encoder in the job).'); done();
