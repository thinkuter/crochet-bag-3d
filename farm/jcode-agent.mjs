#!/usr/bin/env node
// usage: node farm/jcode-agent.mjs <part> <model> <outRoot>
// Same contract as farm/agent.mjs, but the coding agent is headless jcode (free OpenAI-compatible routes only).
// The route comes from farm/models.json. The key comes from an Actions secret (env), goes to jcode on stdin
// (jcode provider add --api-key-stdin) and is never printed; every saved log is masked.
// Never uses `jcode login` (no Claude/Anthropic login, no paid provider).
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, symlinkSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
const [, , part, modelName, outRootArg] = process.argv;
const repo = resolve('.');
const tag = `jcode-${modelName}`;
const outDir = resolve(outRootArg || 'out', `${part}__${tag}`);
mkdirSync(outDir, { recursive: true });
const task = JSON.parse(readFileSync(`parts/${part}/task.json`, 'utf8'));
const m = JSON.parse(readFileSync('farm/models.json', 'utf8'))[modelName];
const deadline = Date.now() + (Number(process.env.AGENT_MINUTES || 20) * 60000);
const res = { part, model: tag, agent: 'jcode', pass: false, rounds: 0, http429: 0, httpErr: 0, seconds: 0, error: null, files: task.files };
const t0 = Date.now();
const log = (s) => { process.stdout.write(`[${part}/${tag}] ${s}\n`); };
const SECRET_VARS = ['NVIDIA_API_KEY', 'GEMINI_API_KEY', 'ZAI_API_KEY', 'CLOUDFLARE_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'OPENROUTER_API_KEY'];
const secrets = SECRET_VARS.map(k => process.env[k]).filter(v => v && v.length >= 6);
const mask = (s) => { let t = String(s || ''); for (const v of secrets) t = t.split(v).join('***'); return t; };
const JCODE = process.env.JCODE_BIN || 'jcode';

// per-agent jcode home, so three parallel agents never share a config or key file
const jhome = `/tmp/jh/${part}__${tag}`;
mkdirSync(jhome, { recursive: true });
const safeEnv = { HOME: jhome, XDG_CONFIG_HOME: join(jhome, '.config'), XDG_DATA_HOME: join(jhome, '.local/share'), XDG_STATE_HOME: join(jhome, '.local/state'), XDG_CACHE_HOME: join(jhome, '.cache'), JCODE_SERVERLESS: '0' };
for (const k of ['PATH', 'CHROME', 'BLENDER', 'VENDOR', 'SOLVE_TIMEOUT_MS', 'LANG', 'TMPDIR']) if (process.env[k]) safeEnv[k] = process.env[k];
const checkEnv = {}; for (const k of ['PATH', 'HOME', 'CHROME', 'BLENDER', 'VENDOR', 'SOLVE_TIMEOUT_MS', 'LANG', 'TMPDIR']) if (process.env[k]) checkEnv[k] = process.env[k];

const work = `/tmp/w/${part}__${tag}`;
const rounds = task.rounds || 4;
try {
  if (!m) throw new Error('unknown model ' + modelName);
  const key = m.keyEnv ? process.env[m.keyEnv] : null;
  if (m.keyEnv && !key) throw new Error('missing secret ' + m.keyEnv);
  const baseUrl = m.url.replace('${CLOUDFLARE_ACCOUNT_ID}', process.env.CLOUDFLARE_ACCOUNT_ID || '').replace(/\/chat\/completions\/?$/, '');
  const add = spawnSync(JCODE, ['--no-update', 'provider', 'add', modelName, '--base-url', baseUrl, '--model', m.model, '--overwrite', '--set-default',
    ...(key ? ['--api-key-stdin'] : ['--no-api-key'])], { env: safeEnv, input: key ? key : '', encoding: 'utf8', timeout: 60000 });
  writeFileSync(join(outDir, 'jcode-setup.log'), mask(`exit ${add.status} signal ${add.signal}\n${add.stdout}\n${add.stderr}`));
  if (add.status !== 0) throw new Error('jcode provider add failed, exit ' + add.status);

  cpSync(repo, work, { recursive: true, filter: (s) => !s.includes('/.git') && !s.startsWith(join(repo, 'out')) && !s.startsWith(join(repo, 'node_modules')) });
  if (existsSync(join(repo, 'node_modules'))) symlinkSync(join(repo, 'node_modules'), join(work, 'node_modules'));
  const briefFiles = (task.brief || ['spec/constitution.md', 'spec/spec.md', 'spec/contract.md', 'spec/decisions.md']).filter(existsSync);
  writeFileSync(join(work, 'JCODE_TASK.md'), `# YOUR PART: ${part}\n\nFirst read these files: ${briefFiles.join(', ')}, then parts/${part}/prompt.md (your task).\n\n` +
    `Write ONLY these files (complete, no placeholders, no "..." elisions):\n${task.files.map(f => '- ' + f).join('\n')}\n\n` +
    `Test your work by running: sh parts/${part}/check.sh . /tmp/gen-${part}\nKeep fixing until that check exits 0. Do not edit parts/, checks/, farm/, spec/ or .github/. ` +
    `No external CDNs or network fetches in the code (except lighting.js hdrUrl${task.network ? ' and the downloads this part names' : ''}).\n`);

  let msg = 'Read JCODE_TASK.md in the current directory and do exactly what it says. Write the files with your tools, then run the check it names.';
  for (let i = 1; i <= rounds && Date.now() < deadline; i++) {
    res.rounds = i;
    const left = deadline - Date.now();
    const j = spawnSync(JCODE, ['--no-update', '--provider-profile', modelName, '--model', m.model, '-C', work, 'run', msg],
      { cwd: work, env: safeEnv, encoding: 'utf8', timeout: Math.max(60000, Math.min(left - 90000, 7 * 60000)), maxBuffer: 1 << 26, killSignal: 'SIGKILL' });
    const jout = mask(`exit ${j.status} signal ${j.signal}\n${j.stdout || ''}\n--- stderr ---\n${j.stderr || ''}`);
    writeFileSync(join(outDir, `jcode-${i}.log`), jout.slice(-400000));
    // jcode's own log (provider errors, retries) lives in its HOME; save a masked tail per round
    try {
      const ld = join(jhome, '.jcode', 'logs');
      const txt = existsSync(ld) ? readdirSync(ld).filter(f => f.endsWith('.log')).sort().map(f => readFileSync(join(ld, f), 'utf8')).join('\n') : 'no jcode log dir';
      writeFileSync(join(outDir, `jcode-internal-${i}.log`), mask(txt).slice(-60000));
    } catch (e) { writeFileSync(join(outDir, `jcode-internal-${i}.log`), 'log copy failed: ' + e.message); }
    res.http429 += (jout.match(/\b429\b/g) || []).length ? 1 : 0;
    if (j.status !== 0) { res.httpErr++; res.lastJcodeExit = j.status ?? j.signal; }
    log(`round ${i} jcode exit ${j.status ?? j.signal}`);
    const missing = task.files.filter(f => !existsSync(join(work, f)));
    let feedback;
    if (missing.length) {
      feedback = `Missing files: ${missing.join(', ')}. Write every file listed in JCODE_TASK.md with your write tool, then run the check.`;
      writeFileSync(join(outDir, `check-${i}.log`), 'CHECK NOT RUN: ' + feedback + '\n');
    } else {
      mkdirSync(join(outDir, 'gen'), { recursive: true });
      const c = spawnSync('sh', [`parts/${part}/check.sh`, work, join(outDir, 'gen')], { cwd: work, env: checkEnv, encoding: 'utf8', timeout: Math.max(60000, deadline - Date.now()), maxBuffer: 1 << 24 });
      const full = mask((c.stdout || '') + '\n' + (c.stderr || ''));
      writeFileSync(join(outDir, `check-${i}.log`), full.slice(-200000));
      const outTxt = full.split('\n').filter(l => !/Iteration = \d+ Error =|^\[console\] \[CDP\]/.test(l)).join('\n');
      log(`round ${i} check exit ${c.status}`);
      if (c.status === 0) { res.pass = true; break; }
      feedback = `The automated check FAILED (exit ${c.status}). Output (last part):\n${outTxt.slice(-3500)}`;
    }
    msg = `Read JCODE_TASK.md again. Your files are in the current directory. ${feedback}\nFix the cause in the files, then run the check again until it exits 0.`;
  }
  if (!res.pass && !res.error) res.error = 'check not passed';
} catch (e) { res.error = mask(String(e.message || e)).slice(0, 300); }
for (const f of task.files) if (existsSync(join(work, f))) { mkdirSync(dirname(join(outDir, 'files', f)), { recursive: true }); cpSync(join(work, f), join(outDir, 'files', f)); }
res.seconds = Math.round((Date.now() - t0) / 1000);
writeFileSync(join(outDir, 'result.json'), JSON.stringify(res, null, 2));
log(JSON.stringify(res));
