// usage: node farm/check-tests.mjs <workdir> <outdir> : runs the agent's test/e2e.mjs against checks/fixture
import { serve } from './serve.mjs';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
const [, , dir, out] = process.argv;
const { port, close } = await serve(dir);
const r = spawnSync(process.execPath, ['test/e2e.mjs', `http://127.0.0.1:${port}/checks/fixture/index.html`, out], { cwd: dir, encoding: 'utf8', timeout: 240000, env: process.env });
close();
console.log((r.stdout || '').slice(-2000), (r.stderr || '').slice(-2000));
let ok = r.status === 0;
try { const j = JSON.parse(readFileSync(`${out}/report.json`, 'utf8')); console.log('report', JSON.stringify(j));
  ok = ok && j.pass === true && j.fps > 0 && Array.isArray(j.shots) && j.shots.length === 4 && ['consoleErrors', 'pageErrors'].every(k => k in j);
  for (const [i, b] of ['fibre', 'bobbles', 'clasp', 'hero'].entries()) if (!existsSync(`${out}/${i}-${b}.png`)) { ok = false; console.log('missing shot', i, b); }
} catch (e) { ok = false; console.log('no report.json', e.message); }
process.exit(ok ? 0 : 1);
