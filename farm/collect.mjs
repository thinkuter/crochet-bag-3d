// usage: node farm/collect.mjs <artsDir> : picks the best passing answer per part, copies it in, updates scoreboard + assets/INDEX.md
import { readdirSync, readFileSync, existsSync, cpSync, mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const arts = process.argv[2]; const wave = process.env.WAVE || '?'; const run = process.env.RUN_ID || '?';
const rows = [];
for (const d of existsSync(arts) ? readdirSync(arts) : []) { const f = join(arts, d, 'result.json'); if (existsSync(f)) rows.push({ dir: join(arts, d), ...JSON.parse(readFileSync(f, 'utf8')) }); }
const score = x => (x.pass ? 0 : 1e9) + x.rounds * 1e5 + x.seconds;
const best = {};
for (const r of rows) if (!best[r.part] || score(r) < score(best[r.part])) best[r.part] = r;
if (!existsSync('scoreboard.tsv')) writeFileSync('scoreboard.tsv', 'utc\trun\twave\tpart\tmodel\tpass\trounds\thttp429\thttpErr\tseconds\tchosen\terror\n');
const now = new Date().toISOString().slice(0, 16);
for (const r of rows) appendFileSync('scoreboard.tsv', [now, run, wave, r.part, r.model, r.pass, r.rounds, r.http429, r.httpErr, r.seconds, best[r.part] === r && r.pass, (r.error || '').replace(/\s+/g, ' ').slice(0, 120)].join('\t') + '\n');
mkdirSync('shots', { recursive: true }); mkdirSync('assets/textures', { recursive: true });
for (const [part, r] of Object.entries(best)) {
  if (!r.pass) continue;
  if (existsSync(join(r.dir, 'files'))) cpSync(join(r.dir, 'files'), '.', { recursive: true });
  const gen = join(r.dir, 'gen');
  for (const f of existsSync(gen) ? readdirSync(gen) : []) {
    if (f.endsWith('.glb')) cpSync(join(gen, f), join('assets', f));
    else if (part === 'blender-bake' && f.endsWith('.png')) cpSync(join(gen, f), join('assets/textures', f));
    else if (f.endsWith('.png')) cpSync(join(gen, f), join('shots', `${part}-${f}`));
  }
}
const have = p => existsSync(p);
const L = ['# assets/INDEX.md', '', 'Reusable parts made by free models in GitHub Actions (models and runs in ../scoreboard.tsv). Licence of everything made here: GPL-3.0 (this repo). All generated from code; no photos.', '',
  '| asset | what | made by | licence / credit |', '|---|---|---|---|'];
const by = p => best[p] && best[p].pass ? `${best[p].model} (wave ${wave}, run ${run})` : 'earlier wave (see scoreboard)';
if (have('src/parts/yarn-material.js')) L.push(`| ../src/parts/yarn-material.js | three.js yarn/cord material (ply twist, fibre fuzz, sheen), beige + black | ${by('yarn')} | GPL-3.0; needs three.js (MIT) |`);
for (const [f, w] of [['bag.glb', 'bag body + flap + bobbles + stripe + clasp + rings, Draco'], ['flap.glb', 'bobble flap, Draco'], ['stripe.glb', 'black stripe + corded edge, Draco']]) if (have('assets/' + f)) L.push(`| ${f} | ${w} | ${by('blender-build')}, built in Blender 4.5 | GPL-3.0 |`);
for (const f of existsSync('assets/textures') ? readdirSync('assets/textures') : []) L.push(`| textures/${f} | 1024 map baked from procedural yarn (Blender Cycles) | ${by('blender-bake')} | GPL-3.0 |`);
L.push('| studio HDRI (link only) | Poly Haven "Studio Small 09": https://polyhaven.com/a/studio_small_09 , 2k: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/studio_small_09_2k.hdr | Poly Haven | CC0, not committed |');
writeFileSync('assets/INDEX.md', L.join('\n') + '\n');
console.log(Object.fromEntries(Object.entries(best).map(([p, r]) => [p, r.pass ? r.model : 'FAIL'])));
