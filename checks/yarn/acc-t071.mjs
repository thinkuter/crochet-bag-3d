// Hidden acceptance for T071 (C-14 look check). Planner-written harness code. usage: node acc-t071.mjs <work> <outdir>
import { ok, done, imp, line } from './lib.mjs';
import { readPng } from './png.mjs';
import { existsSync, mkdirSync } from 'node:fs';
const [work, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
let m; try { m = await imp(work, 'yarn/checks/look-check.mjs'); } catch (e) { ok(false, 'look-check.mjs imports: ' + e.message); done(); }
const safe = (f, ...a) => { try { return f(...a); } catch (e) { return { threw: e.message }; } };
const X = n => Array.from({ length: n }, (_, i) => -1 + 2 * (i + 0.5) / n);

// 1 profileRoundness
const round = X(32).map(x => 0.2 + 0.8 * Math.sqrt(1 - x * x));
const r1 = safe(m.profileRoundness, round);
ok(r1.pass === true && r1.r2 > 0.99 && Math.abs(r1.a - 0.2) < 0.02 && Math.abs(r1.b - 0.8) < 0.02, `round profile passes, a~0.2 b~0.8 (got ${JSON.stringify(r1)})`);
ok(safe(m.profileRoundness, X(32).map(() => 0.6)).pass === false, 'flat profile fails');
const flat = safe(m.profileRoundness, X(32).map(() => 0.6)); ok(flat.r2 === 0, 'constant profile r2 = 0');
ok(safe(m.profileRoundness, X(32).map(x => (x < 0 ? 0.2 : 0.9))).pass === false, 'step profile fails');
ok(safe(m.profileRoundness, X(32).map(x => 0.9 - 0.7 * Math.sqrt(1 - x * x))).pass === false, 'inverted (dark centre) profile fails (b <= 0)');
ok(safe(m.profileRoundness, [0.5, 0.6]).pass === false, 'n < 8 fails, no throw');
ok(safe(m.profileRoundness, X(32).map((x, i) => (i === 5 ? NaN : 0.5))).pass === false, 'NaN in profile fails, no throw');

// 2 sheen
const shiny = X(32).map(x => 0.3 + 0.3 * Math.sqrt(1 - x * x) + 0.6 * Math.exp(-((x - 0.2) ** 2) / 0.01));
const s1 = safe(m.sheen, shiny); ok(s1.pass === true && s1.ratio >= 1.3, `sheen profile passes (got ${JSON.stringify(s1)})`);
const s2 = safe(m.sheen, X(32).map(x => Math.sqrt(1 - x * x))); ok(s2.pass === false, `matte sqrt profile fails (ratio ${s2.ratio})`);
ok(Number.isFinite(s2.ratio), 'sheen ratio finite');

// 3 contactShadow (pxPerD = 40 -> ramp length >= 60)
const P = 40, far = 0.8;
const soft = Array.from({ length: 80 }, (_, i) => (i < 20 ? far * (0.7 + 0.3 * i / 20) : far));
const c1 = safe(m.contactShadow, soft, P);
ok(c1.pass === true && Math.abs(c1.darkening - 0.3) < 0.03 && c1.width >= 0.2, `soft linear ramp passes (got ${JSON.stringify(c1)})`);
const hard = Array.from({ length: 80 }, (_, i) => (i < 10 ? far * 0.5 : far));
const c2 = safe(m.contactShadow, hard, P); ok(c2.pass === false && c2.maxStep > 0.12, `hard-edged shadow fails (got ${JSON.stringify(c2)})`);
ok(safe(m.contactShadow, Array(80).fill(far), P).pass === false, 'no darkening fails');
ok(safe(m.contactShadow, soft.slice(0, 30), P).pass === false, 'ramp shorter than 1.5 pxPerD fails, no throw');
const narrow = Array.from({ length: 80 }, (_, i) => (i < 4 ? far * (0.7 + 0.3 * i / 4) : far));
const c3 = safe(m.contactShadow, narrow, P); ok(c3.pass === false, `too-narrow shadow (0.1 D) fails (got ${JSON.stringify(c3)})`);

// 4 sectionRoundness
const ring = (rx, ry, n = 48) => Array.from({ length: n }, (_, i) => [rx * Math.cos(2 * Math.PI * i / n) + 3, ry * Math.sin(2 * Math.PI * i / n) - 2]);
ok(safe(m.sectionRoundness, ring(1, 1)).pass === true, 'circle section passes');
ok(safe(m.sectionRoundness, ring(1, 0.85)).pass === false, 'ellipse 0.85 fails off contact');
ok(safe(m.sectionRoundness, ring(1, 0.85), { atContact: true }).pass === true, 'ellipse 0.85 passes at contact');
ok(safe(m.sectionRoundness, ring(1, 0.5), { atContact: true }).pass === false, 'flat ribbon section fails even at contact');

// 5 lookCheck: two strands crossing, touching at exactly D (metres)
const D = 0.004;
const curve = { diameter: D, strands: [
  line([-0.03, 0, 0], [0.03, 0, 0], 61),
  line([0, -0.03, D], [0, 0.03, D], 61),
] };
// strand 2 lies at z = D across strand 1: centre distance exactly D at the crossing (touching, C-12 clean)
if (!process.env.CHROME) ok(false, 'CHROME env set (the job sets it)');
let L = null; const t0 = Date.now();
try { L = await Promise.race([m.lookCheck(curve, out, { size: 1024 }), new Promise((_, r) => setTimeout(() => r(new Error('timeout 240 s')), 240000))]); }
catch (e) { ok(false, 'lookCheck runs: ' + e.message); done(); }
console.log('lookCheck', JSON.stringify(L), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
ok(L && existsSync(out + '/look.png'), 'look.png written');
let img = null; try { img = readPng(out + '/look.png'); } catch (e) { ok(false, 'look.png decodes: ' + e.message); }
if (img) {
  ok(img.w === 1024 && img.h === 1024 && !img.unsupported, `look.png 1024x1024 8-bit (got ${img.w}x${img.h})`);
  if (img.data) { const ch = img.data.length / (img.w * img.h); let mn = 255, mx = 0; for (let i = 0; i < img.data.length; i += ch) { const v = img.data[i + 1]; if (v < mn) mn = v; if (v > mx) mx = v; } ok(mx - mn > 80, `image is not blank (green range ${mn}..${mx})`); }
}
ok(L && L.nan === false, 'no NaN measures');
ok(L && L.contact && L.contact.count >= 1, 'the crossing is found as a contact');
ok(L && L.roundnessR2Median >= 0.85, `tubes read round (R2 median ${L && L.roundnessR2Median})`);
ok(L && L.sheenFraction >= 0.8, `sheen on >= 80% of profiles (${L && L.sheenFraction})`);
ok(L && L.pass === true, 'good crossing render passes C-14');
done();
