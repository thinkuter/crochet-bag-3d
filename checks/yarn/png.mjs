// Minimal PNG decoder (8-bit RGB/RGBA/grey, non-interlaced) for hidden checks. Planner-written harness code.
import { readFileSync } from 'node:fs'; import { inflateSync } from 'node:zlib';
export function readPng(path) {
  const b = readFileSync(path); if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG: ' + path);
  let p = 8, w, h, depth, ctype, inter; const idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; ctype = d[9]; inter = d[12]; }
    if (type === 'IDAT') idat.push(d); if (type === 'IEND') break; p += 12 + len; }
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[ctype]; if (depth !== 8 || !ch || inter) return { w, h, depth, ctype, unsupported: true };
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = new Uint8Array(w * h * 4); let prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) { const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0; let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255; }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, s = x * ch; if (ch >= 3) { out[o] = cur[s]; out[o + 1] = cur[s + 1]; out[o + 2] = cur[s + 2]; out[o + 3] = ch === 4 ? cur[s + 3] : 255; } else { out[o] = out[o + 1] = out[o + 2] = cur[s]; out[o + 3] = ch === 2 ? cur[s + 1] : 255; } }
    prev = cur; }
  return { w, h, depth, ctype, data: out };
}
