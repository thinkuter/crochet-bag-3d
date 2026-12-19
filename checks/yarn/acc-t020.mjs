// Hidden acceptance for T020 (RMF + tube mesh, C-10 d seam, C-8). usage: node acc-t020.mjs <work>
import { ok, done, line, helix, imp } from './lib.mjs';
const work = process.argv[2];
const m = await imp(work, 'yarn/cord/tube.mjs');
ok(typeof m.rmfFrames === 'function' && typeof m.tubeMesh === 'function', 'exports rmfFrames, tubeMesh');
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a); return a.map(v => v / l); };
const sc = (a, k) => a.map(v => v * k), add = (a, b) => a.map((v, i) => v + b[i]);
function tangents(P) { return P.map((p, i) => nrm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]))); }
function refRMF(P) { // Wang et al. 2008 double reflection
  const T = tangents(P); let r = nrm(cr(T[0], Math.abs(T[0][2]) < 0.9 ? [0, 0, 1] : [0, 1, 0])); const R = [r];
  for (let i = 0; i < P.length - 1; i++) {
    const v1 = sub(P[i + 1], P[i]), c1 = dot(v1, v1); const rL = sub(r, sc(v1, 2 * dot(v1, r) / c1)), tL = sub(T[i], sc(v1, 2 * dot(v1, T[i]) / c1));
    const v2 = sub(T[i + 1], tL), c2 = dot(v2, v2); r = c2 < 1e-20 ? rL : sub(rL, sc(v2, 2 * dot(v2, rL) / c2)); R.push(nrm(r));
  }
  return { T, R };
}
const H = helix(0.05, 0.02, 3.17, 0.002); // ~1 m of cord
let len = 0; for (let i = 1; i < H.length; i++) len += Math.hypot(...sub(H[i], H[i - 1]));
const F = m.rmfFrames(H); const ref = refRMF(H);
ok(Array.isArray(F) && F.length === H.length && F.every(f => f.t && f.n && f.b), `rmfFrames returns ${H.length} frames {t,n,b}`);
let drift = 0, orth = 0;
const ang = (i) => { const n = F[i].n, r = ref.R[i], b = cr(ref.T[i], r); return Math.atan2(dot(n, b), dot(n, r)); };
const a0 = ang(0);
for (let i = 0; i < H.length; i++) {
  let d = ang(i) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); drift = Math.max(drift, Math.abs(d) * 180 / Math.PI);
  orth = Math.max(orth, Math.abs(dot(F[i].t, F[i].n)), Math.abs(dot(F[i].n, F[i].b)), Math.abs(Math.hypot(...F[i].n) - 1));
}
ok(drift < 1, `twist drift over ${len.toFixed(2)} m of helix < 1 deg (got ${drift.toFixed(3)} deg)`);
ok(orth < 1e-3, `frames orthonormal (max error ${orth.toExponential(2)})`);
function check(name, P, opts, radial) {
  const g = m.tubeMesh(P, opts); const N = P.length, V = radial + 1;
  const okArr = g && g.positions && g.normals && g.uvs && g.indices;
  ok(okArr && g.positions.length === N * V * 3 && g.normals.length === N * V * 3 && g.uvs.length === N * V * 2, `${name}: ${N} rings x ${V} verts (seam duplicated)`);
  ok(okArr && g.indices.length === (N - 1) * radial * 6 && Math.max(...g.indices) < N * V, `${name}: ${(N - 1) * radial * 2} triangles, indices in range`);
  if (!okArr) return g;
  ok([...g.positions, ...g.normals, ...g.uvs].every(Number.isFinite), `${name}: no NaN/Inf`);
  let seam = 0, unit = 0, umin = 1, umax = 0, vmono = true;
  for (let i = 0; i < N; i++) {
    const a = i * V, b = i * V + radial;
    for (let k = 0; k < 3; k++) seam = Math.max(seam, Math.abs(g.positions[a * 3 + k] - g.positions[b * 3 + k]), Math.abs(g.normals[a * 3 + k] - g.normals[b * 3 + k]));
    for (let j = 0; j < V; j++) { const q = (a + j) * 3; unit = Math.max(unit, Math.abs(Math.hypot(g.normals[q], g.normals[q + 1], g.normals[q + 2]) - 1)); umin = Math.min(umin, g.uvs[(a + j) * 2]); umax = Math.max(umax, g.uvs[(a + j) * 2]); }
    if (i && g.uvs[a * 2 + 1] < g.uvs[(a - V) * 2 + 1]) vmono = false;
  }
  ok(seam < 1e-6, `${name}: seam vertices share position and normal (max diff ${seam})`);
  ok(Math.abs(g.uvs[0]) < 1e-6 && Math.abs(g.uvs[radial * 2] - 1) < 1e-6 && umin >= -1e-6 && umax <= 1 + 1e-6, `${name}: u runs 0..1 around, seam u=0 and u=1`);
  ok(vmono, `${name}: v non-decreasing along the cord`);
  ok(unit < 1e-3, `${name}: unit normals`);
  return g;
}
function ratio(g, P, i, radial) { // cross-section extent ratio at ring i
  const V = radial + 1, c = P[i]; let mx = 0, mn = Infinity;
  for (let j = 0; j < radial; j++) { const q = (i * V + j) * 3; const r = Math.hypot(g.positions[q] - c[0], g.positions[q + 1] - c[1], g.positions[q + 2] - c[2]); mx = Math.max(mx, r); mn = Math.min(mn, r); }
  return { mn, mx, q: mn / mx };
}
const S = line([0, 0, 0], [0.3, 0, 0], 61);
const gs = check('straight', S, { radius: 0.0015, radial: 32 }, 32);
if (gs && gs.positions) { const r = ratio(gs, S, 30, 32); ok(Math.abs(r.q - 1) < 1e-6 && Math.abs(r.mx - 0.0015) < 1e-7, `straight: round cross-section of radius 1.5 mm (ratio ${r.q})`); }
const gh = check('helix', H, { radius: 0.0015 }, 32);
if (gh && gh.positions) { let q = 1; for (let i = 1; i < H.length - 1; i += 7) q = Math.min(q, ratio(gh, H, i, 32).q); ok(q >= 0.85, `helix: cross-section ratio >= 0.85 everywhere (min ${q.toFixed(3)})`); }
const gf = m.tubeMesh(S, { radius: 0.0015, radial: 32, flatten: 0.8 });
if (gf && gf.positions) { const r = ratio(gf, S, 30, 32); ok(Math.abs(r.q - 0.8) < 0.02, `flatten 0.8 gives minor/major 0.8 (got ${r.q.toFixed(3)})`); }
const g8 = check('T1 radial 8', S, { radius: 0.0015, radial: 8 }, 8);
const dup = [[0, 0, 0], [0.01, 0, 0], [0.01, 0, 0], [0.02, 0.001, 0], [0.03, 0, 0]];
const gd = m.tubeMesh(dup, { radius: 0.001, radial: 12 });
ok(gd && gd.positions && [...gd.positions, ...gd.normals].every(Number.isFinite), 'repeated point: no NaN');
const gt = m.tubeMesh(S, { radius: 0.0015, radial: 32, twist: Math.PI / 2, offset: 0.25 });
ok(gt && gt.positions && gt.positions.length === gs.positions.length && [...gt.positions].some((v, i) => Math.abs(v - gs.positions[i]) > 1e-6), 'twist/offset options change the mesh');
done();
