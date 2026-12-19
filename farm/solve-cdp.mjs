#!/usr/bin/env node
// usage: node /root/crochet-3d/tools/solve-cdp.mjs <pattern.txt> <out-layout.json> [port]
// Headless solve via Chrome DevTools Protocol (CDP) over --remote-debugging-pipe
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';

const [, , patFile, outFile, portArg] = process.argv;
if (!patFile || !outFile) { console.error('usage: node solve-cdp.mjs <pattern.txt> <out.json> [port]'); process.exit(2); }
const port = Number(portArg || 8765);
const VENDOR = resolve(process.env.VENDOR || 'vendor/CrochetPARADE');
const TIMEOUT_MS = Number(process.env.SOLVE_TIMEOUT_MS || 150000);
const pattern = readFileSync(patFile, 'utf8');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/plain', '.txt': 'text/plain' };

let resolveResult; const resultP = new Promise(r => { resolveResult = r; });

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/result') {
    let body = ''; req.on('data', c => body += c); req.on('end', () => { res.end('ok'); resolveResult(JSON.parse(body)); });
    return;
  }
  if (url.pathname === '/pattern.txt') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end(pattern); }
  let rel = url.pathname === '/' || url.pathname === '/auto.html' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = resolve(VENDOR, rel);
  if (!file.startsWith(VENDOR + '/') || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end('nf'); }
  let data = readFileSync(file);
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(data);
});

await new Promise(r => server.listen(port, '127.0.0.1', r));
console.error(`Server listening on http://127.0.0.1:${port}/`);

const userDataDir = mkdtempSync(join(tmpdir(), 'cp-chrome-'));
const chrome = spawn(process.env.CHROME || '/usr/lib/chromium/chromium', [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--disable-software-rasterizer',
  '--disable-dev-shm-usage',
  '--disable-gpu-sandbox',
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  `--user-data-dir=${userDataDir}`,
  '--remote-debugging-pipe',
  `http://127.0.0.1:${port}/`
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

chrome.stdout?.on('data', d => console.error('[chrome stdout]', d.toString()));
chrome.stderr?.on('data', d => console.error('[chrome stderr]', d.toString()));
chrome.on('exit', (code, sig) => console.error(`[chrome exited] code=${code} sig=${sig}`));

// Hard exit after 150s
const hardTimer = setTimeout(() => {
  console.error('[CDP] Hard timeout 150s');
  try { chrome.kill('SIGKILL'); } catch {}
  server.close();
  process.exit(1);
}, TIMEOUT_MS);

async function cleanup() {
  clearTimeout(hardTimer);
  try { chrome.kill('SIGKILL'); } catch {}
  server.close();
}
process.on('exit', cleanup);
process.on('SIGTERM', () => { cleanup(); process.exit(1); });
process.on('SIGINT', () => { cleanup(); process.exit(1); });

// Pipe protocol: write JSON + '\0' to stdio[3], read NUL-delimited JSON from stdio[4]
let buf = '';
let msgId = 1;
const pending = new Map();
let pageSessionId = null;

function send(method, params, sessionId = pageSessionId) {
  const id = msgId++;
  const msg = { id, method, params };
  if (sessionId) msg.sessionId = sessionId;
  chrome.stdio[3].write(JSON.stringify(msg) + '\0');
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`Timeout: ${method}`)); } }, TIMEOUT_MS);
  });
}

chrome.stdio[4].on('data', d => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\0')) >= 0) {
    const m = JSON.parse(buf.slice(0, i));
    buf = buf.slice(i + 1);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) p.reject(new Error(JSON.stringify(m.error)));
      else p.resolve(m.result);
    }
    if (m.method === 'Runtime.consoleAPICalled') {
      const args = m.params.args.map(a => a.value ?? a.description).join(' ');
      console.error('[console]', args);
    }
    if (m.method === 'Runtime.exceptionThrown') {
      console.error('[exception]', m.params.exceptionDetails.text);
    }
  }
});

// 1. Get targets (browser level, no sessionId)
console.error('[CDP] Getting targets...');
const targets = await send('Target.getTargets', {});
const pageTarget = targets.targetInfos.find(t => t.type === 'page');
if (!pageTarget) throw new Error('No page target found');
console.error('[CDP] Found page target:', pageTarget.targetId);

// 2. Attach to page target with flatten=true
console.error('[CDP] Attaching to page target...');
const attachResult = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });
pageSessionId = attachResult.sessionId;
console.error('[CDP] Page sessionId:', pageSessionId);

// 3. Enable domains
await send('Runtime.enable', {}, pageSessionId);
await send('Page.enable', {}, pageSessionId);

// Give page time to initialize
await new Promise(r => setTimeout(r, 3000));

// Inject pattern and trigger solve - call app's own solve functions directly
const injectCode = `
(async () => {
  console.log('[CDP] Starting solve');
  const txt = await (await fetch('/pattern.txt')).text();
  console.log('[CDP] Pattern loaded:', txt.slice(0, 50));

  // Wait for Module to be ready (WASM initialization)
  console.log('[CDP] Waiting for Module...');
  let waitCount = 0;
  while (!(typeof Module !== 'undefined' && Module.calledRun)) {
    if (waitCount > 240) { // 60 seconds max (250ms * 240)
      throw new Error('Module not ready after 60s');
    }
    await new Promise(r => setTimeout(r, 250));
    waitCount++;
  }
  console.log('[CDP] Module ready, calledRun:', Module.calledRun);

  // Call processTextSafe(text, '') to get [json0, dot]
  // json0 is a JSON STRING (not object) containing {dimen, elements: [...]}
  // dot is the simple DOT format string
  console.log('[CDP] Calling processTextSafe...');
  const [json0, dot] = processTextSafe(txt, '');
  console.log('[CDP] processTextSafe returned json0 type:', typeof json0, 'dot length:', dot?.length);
  console.log('[CDP] json0 preview:', json0?.slice(0, 100));

  // Call performLayoutAsync(dot) to get json1 with positions
  console.log('[CDP] Calling performLayoutAsync...');
  const json1 = await performLayoutAsync(dot);
  console.log('[CDP] performLayoutAsync returned json1 length:', json1?.length);

  // Call transformJsonWithPos(json0, json1) to get final solved layout
  // Both args must be JSON strings
  console.log('[CDP] Calling transformJsonWithPos...');
  const solved = transformJsonWithPos(json0, json1);
  console.log('[CDP] transformJsonWithPos returned solved objects:', solved?.objects?.length);

  // Post result
  const result = {
    source: 'CrochetPARADE',
    nodes: solved.objects.map(o => {
      const pos = o.pos.split(',');
      return {
        x: parseFloat(pos[0]) || 0,
        y: parseFloat(pos[1]) || 0,
        z: parseFloat(pos[2]) || 0,
        id: o._gvid,
        type: o.label?.split('|')[0] || 'unknown',
        color: o.label?.split('|')[2] || 'default'
      };
    })
  };
  await fetch('/result', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result) });
  console.log('[CDP] Result posted');
})();
`;

console.error('[CDP] Injecting solve script...');
await send('Runtime.evaluate', { expression: injectCode, awaitPromise: true, returnByValue: true, userGesture: true }, pageSessionId);

console.error('[CDP] Waiting for result...');
const res = await resultP;

await cleanup();

if (res.error) { console.error(JSON.stringify({ ok: false, error: res.error })); process.exit(1); }

const nodes = res.nodes;
const missing = nodes.filter(n => !isFinite(n.x) || !isFinite(n.y) || !isFinite(n.z)).length;
const bbox = [0, 1, 2].map(d => {
  const key = ['x', 'y', 'z'][d];
  const v = nodes.map(p => p[key]);
  return [Math.min(...v), Math.max(...v)];
});
const out = {
  source: 'CrochetPARADE',
  nodes
};
writeFileSync(outFile, JSON.stringify(out));
console.log(JSON.stringify({ ok: true, nodes: nodes.length, missing, bbox }));
process.exit(0);