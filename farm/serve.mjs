// tiny static server: import { serve } from './serve.mjs'; const {port, close} = await serve(dir)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream', '.txt': 'text/plain', '.webp': 'image/webp', '.ktx2': 'image/ktx2' };
export function serve(dir) {
  return new Promise(res => {
    const s = createServer(async (q, r) => {
      const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
      try { const b = await readFile(join(dir, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(b); }
      catch { r.writeHead(404); r.end('not found'); }
    }).listen(0, '127.0.0.1', () => res({ port: s.address().port, close: () => s.close() }));
  });
}
