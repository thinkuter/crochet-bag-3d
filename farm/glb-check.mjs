// usage: node farm/glb-check.mjs <file.glb> <minX,maxX> <minY,maxY> <minZ,maxZ>  (spans in metres)
import { readFileSync } from 'node:fs';
const [, , f, ...spans] = process.argv;
const b = readFileSync(f);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('not glb');
const len = b.readUInt32LE(12); const j = JSON.parse(b.slice(20, 20 + len).toString());
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
const nodeT = {}; (j.nodes || []).forEach((n, i) => { if (n.mesh !== undefined) nodeT[n.mesh] = n; });
(j.meshes || []).forEach((me, mi) => {
  const n = nodeT[mi] || {}; const t = n.translation || [0, 0, 0], s = n.scale || [1, 1, 1];
  for (const p of me.primitives) { const a = j.accessors[p.attributes.POSITION]; if (!a.min) continue;
    for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.min[k] * s[k] + t[k]); mx[k] = Math.max(mx[k], a.max[k] * s[k] + t[k]); } }
});
const size = mx.map((v, k) => +(v - mn[k]).toFixed(4));
const draco = (j.extensionsUsed || []).includes('KHR_draco_mesh_compression');
const info = { file: f, size, draco, meshes: (j.meshes || []).length, materials: (j.materials || []).length, bytes: b.length };
console.log(JSON.stringify(info));
let ok = draco;
spans.forEach((s, k) => { const [lo, hi] = s.split(',').map(Number); if (!(size[k] >= lo && size[k] <= hi)) { ok = false; console.log(`axis ${'xyz'[k]} span ${size[k]} not in [${lo},${hi}]`); } });
if (!draco) console.log('no KHR_draco_mesh_compression');
process.exit(ok ? 0 : 1);
