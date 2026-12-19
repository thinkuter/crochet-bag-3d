#!/usr/bin/env node
// usage: node farm/agent.mjs <part> <model> <outRoot>
// Free-model agent loop: write files -> run the part's check -> feed failures back (up to N rounds).
// Keys are read from env and only sent to the model API. Checks run with a scrubbed env (no keys).
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
const [, , part, modelName, outRootArg] = process.argv;
const repo = resolve('.');
const outDir = resolve(outRootArg || 'out', `${part}__${modelName}`);
mkdirSync(outDir, { recursive: true });
const task = JSON.parse(readFileSync(`parts/${part}/task.json`, 'utf8'));
const models = JSON.parse(readFileSync('farm/models.json', 'utf8'));
const m = models[modelName];
const deadline = Date.now() + (Number(process.env.AGENT_MINUTES || 20) * 60000);
const res = { part, model: modelName, pass: false, rounds: 0, http429: 0, httpErr: 0, seconds: 0, error: null, files: task.files };
const t0 = Date.now();
const log = (s) => { process.stdout.write(`[${part}/${modelName}] ${s}\n`); };
const brief = (task.brief || ['spec/constitution.md', 'spec/spec.md', 'spec/contract.md', 'spec/decisions.md'])
  .filter(existsSync).map(f => `<<< ${f} >>>\n` + readFileSync(f, 'utf8')).join('\n\n');
const partPrompt = readFileSync(`parts/${part}/prompt.md`, 'utf8');
const format = `\n\n# OUTPUT FORMAT\nReturn ONLY these files, each as a line "FILE: <path>" followed by one fenced code block holding the complete file:\n${task.files.map(f => '- ' + f).join('\n')}\nNo other text. Do not use external CDNs or network fetches (except lighting.js hdrUrl${task.network ? ' and the downloads this part names' : ''}). Code must be complete, no placeholders.\nIMPORTANT: put the files in your final answer (the message content), NOT in your reasoning or thinking. Begin the answer with "FILE:". No drafts, no "..." or "rest unchanged" elisions: every file in full, every round.`;
const messages = [
  { role: 'system', content: 'You are a senior graphics engineer. You write complete, working code that passes automated checks. Follow the contract exactly.' },
  { role: 'user', content: brief + `\n\n# YOUR PART: ${part}\n` + partPrompt + format },
];
function parseFiles(text) {
  const out = {};
  const re = /FILE:\s*`?([^\s`]+)`?\s*\n+```[^\n]*\n([\s\S]*?)```/g;
  let mm; while ((mm = re.exec(text))) out[mm[1].replace(/^\.\//, '')] = mm[2];
  if (Object.keys(out).length < task.files.length) {
    // fallback: unfenced "FILE: path" sections (some models skip the fences)
    const parts = text.split(/^\s*\**FILE:\s*`?([^\s`*]+)`?\**\s*$/m);
    for (let i = 1; i + 1 < parts.length; i += 2) {
      const k = parts[i].replace(/^\.\//, '');
      if (k in out) continue;
      let body = parts[i + 1].replace(/^\s*\n/, '');
      const f = body.match(/^```[^\n]*\n([\s\S]*?)```/); if (f) body = f[1];
      if (body.trim()) out[k] = body.replace(/\s+$/, '') + '\n';
    }
  }
  if (!Object.keys(out).length && task.files.length === 1) {
    const b = text.match(/```[^\n]*\n([\s\S]*?)```/); if (b) out[task.files[0]] = b[1];
  }
  return out;
}
async function callModel() {
  const key = m.keyEnv ? process.env[m.keyEnv] : null;
  if (m.keyEnv && !key) throw new Error('missing secret ' + m.keyEnv);
  const url = m.url.replace('${CLOUDFLARE_ACCOUNT_ID}', process.env.CLOUDFLARE_ACCOUNT_ID || '');
  const body = { model: m.model, max_tokens: Math.max(task.max_tokens || 8000, Number(process.env.AGENT_MAX_TOKENS || 16000)), temperature: 0.2, stream: false, messages, ...(m.extra || {}) };
  for (let tries = 1; ; tries++) {
    if (Date.now() > deadline) throw new Error('deadline');
    let r, txt;
    try {
      r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) },
        body: JSON.stringify(body), signal: AbortSignal.timeout(Math.max(30000, Math.min(480000, deadline - Date.now()))) });
      txt = await r.text();
    } catch (e) { res.httpErr++; if (tries >= 3) throw new Error('fetch ' + e.message); await new Promise(s => setTimeout(s, 10000)); continue; }
    if (r.ok) { const j = JSON.parse(txt); const ch = j.choices?.[0] || {}; const c = ch.message?.content || '';
      if (!c.trim()) { res.empty = (res.empty || 0) + 1; res.lastFinish = ch.finish_reason; const rc = ch.message?.reasoning_content || ch.message?.reasoning || ''; lastReasoning = rc; if (/FILE:/.test(rc) && rc.includes('```')) return rc; return ''; }
      return c; }
    if (r.status === 429) res.http429++; else res.httpErr++;
    if (tries >= 4 || ![408, 429, 500, 502, 503, 504].includes(r.status)) throw new Error('HTTP ' + r.status + ': ' + txt.slice(0, 200));
    await new Promise(s => setTimeout(s, 20000 * tries));
  }
}
const work = `/tmp/w/${part}__${modelName}`;
cpSync(repo, work, { recursive: true, filter: (s) => !s.includes('/.git') && !s.startsWith(join(repo, 'out')) && !s.startsWith(join(repo, 'node_modules')) });
if (existsSync(join(repo, 'node_modules'))) symlinkSync(join(repo, 'node_modules'), join(work, 'node_modules'));
const safeEnv = {}; for (const k of ['PATH', 'HOME', 'CHROME', 'BLENDER', 'VENDOR', 'SOLVE_TIMEOUT_MS', 'LANG', 'TMPDIR']) if (process.env[k]) safeEnv[k] = process.env[k];
const rounds = task.rounds || 4;
let lastReasoning = '';
try {
  if (!m) throw new Error('unknown model ' + modelName);
  for (let i = 1; i <= rounds && Date.now() < deadline; i++) {
    res.rounds = i;
    lastReasoning = '';
    const content = await callModel();
    writeFileSync(join(outDir, `raw-${i}.txt`), content);
    if (lastReasoning) writeFileSync(join(outDir, `reasoning-${i}.txt`), lastReasoning);
    messages.push({ role: 'assistant', content: content || '(empty answer)' });
    const files = parseFiles(content);
    const missing = task.files.filter(f => !(f in files));
    let feedback;
    if (!content.trim()) feedback = `Your answer content was EMPTY (finish_reason ${res.lastFinish}); the files were only in your reasoning, which is discarded. Think briefly, then write ALL files in the answer content in the OUTPUT FORMAT, starting with "FILE:".`;
    else if (missing.length) feedback = `Missing files: ${missing.join(', ')}. Use the exact OUTPUT FORMAT: a line "FILE: <path>" then one fenced code block, for every file.`;
    if (feedback) writeFileSync(join(outDir, `check-${i}.log`), 'CHECK NOT RUN: ' + feedback + '\n');
    else {
      for (const f of task.files) { mkdirSync(dirname(join(work, f)), { recursive: true }); writeFileSync(join(work, f), files[f]); }
      mkdirSync(join(outDir, 'gen'), { recursive: true });
      const c = spawnSync('sh', [`parts/${part}/check.sh`, work, join(outDir, 'gen')], { cwd: work, env: safeEnv, encoding: 'utf8', timeout: Math.max(60000, deadline - Date.now()), maxBuffer: 1 << 24 });
      const full = (c.stdout || '') + '\n' + (c.stderr || '');
      writeFileSync(join(outDir, `check-${i}.log`), full.slice(-200000));
      // feedback: drop solver progress spam so the real error is what the model sees
      const outTxt = full.split('\n').filter(l => !/Iteration = \d+ Error =|^\[console\] \[CDP\]/.test(l)).join('\n').slice(-6000);
      log(`round ${i} check exit ${c.status}`);
      if (c.status === 0) { res.pass = true; break; }
      feedback = `The automated check FAILED (exit ${c.status}). Output (last part):\n${outTxt.slice(-3500)}\nFix the cause and return ALL files again in the OUTPUT FORMAT.`;
    }
    messages.push({ role: 'user', content: feedback });
  }
  if (!res.pass && !res.error) res.error = 'check not passed';
} catch (e) { res.error = String(e.message || e).slice(0, 300); }
for (const f of task.files) if (existsSync(join(work, f))) { mkdirSync(dirname(join(outDir, 'files', f)), { recursive: true }); cpSync(join(work, f), join(outDir, 'files', f)); }
res.seconds = Math.round((Date.now() - t0) / 1000);
writeFileSync(join(outDir, 'result.json'), JSON.stringify(res, null, 2));
log(JSON.stringify(res));
