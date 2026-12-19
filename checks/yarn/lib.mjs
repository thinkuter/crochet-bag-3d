// Shared helpers for my hidden acceptance checks (harness code, written by the planner, not by models).
export const fail = [];
export function ok(cond, msg) { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fail.push(msg); }
export function done() { if (fail.length) { console.log(`\n${fail.length} acceptance check(s) failed:\n- ` + fail.join('\n- ')); process.exit(1); } console.log('ALL ACCEPTANCE CHECKS PASS'); }
export const line = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / (n - 1)));
export function helix(R, pitch, turns, step = 0.1) {
  const L = turns * Math.hypot(2 * Math.PI * R, pitch); const n = Math.ceil(L / step) + 1; const out = [];
  for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * turns * 2 * Math.PI; out.push([R * Math.cos(t), R * Math.sin(t), pitch * t / (2 * Math.PI)]); }
  return out;
}
export function circle(c, u, v, r, n = 200) { const o = []; for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n; o.push(c.map((cc, k) => cc + r * (Math.cos(t) * u[k] + Math.sin(t) * v[k]))); } return o; }
export async function imp(work, rel) { return import('file://' + work + '/' + rel); }
