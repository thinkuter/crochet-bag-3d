export const YARN = {
  beige: '#CFBC9C',
  black: '#161616'
};

const canvasCache = new Map();

function getCanvas(kind, size = 512) {
  const key = `${kind}-${size}`;
  if (canvasCache.has(key)) return canvasCache.get(key);
  const canvas = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(size, size)
    : document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvasCache.set(key, canvas);
  return canvas;
}

function createHeightField(ctx, size, kind) {
  const data = new Float32Array(size * size);
  const plyCount = 3;
  const plyFrequency = 8.0;
  const plyAmplitude = 0.35;
  const fuzzFrequency = 64.0;
  const fuzzAmplitude = 0.08;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let h = 0;

      // Twisted ply ridges (diagonal along U)
      const plyPhase = (u + v) * plyFrequency * Math.PI * 2;
      for (let p = 0; p < plyCount; p++) {
        const phase = plyPhase + (p / plyCount) * Math.PI * 2;
        h += Math.sin(phase) * plyAmplitude / plyCount;
      }

      // High-frequency fibre fuzz
      const fuzz = noise2D(u * fuzzFrequency, v * fuzzFrequency) * fuzzAmplitude;
      h += fuzz;

      // Kind-specific detail
      if (kind === 'sc') {
        // Small V stitch tiles: rows of V shapes
        const stitchU = 16.0;
        const stitchV = 12.0;
        const su = u * stitchU;
        const sv = v * stitchV;
        const iu = Math.floor(su);
        const iv = Math.floor(sv);
        const fu = su - iu;
        const fv = sv - iv;
        // V shape: two diagonals meeting at center of cell
        const vCenter = 0.5;
        const d1 = Math.abs(fu - vCenter) + Math.abs(fv - vCenter);
        const d2 = Math.abs(fu - vCenter) + Math.abs(fv - (1 - vCenter));
        const vShape = Math.max(0, 0.35 - Math.min(d1, d2) * 1.8);
        h += vShape * 0.25;
      } else if (kind === 'bobble') {
        // Round puff bumps (periodic)
        const bobbleU = 6.0;
        const bobbleV = 6.0;
        const bu = u * bobbleU;
        const bv = v * bobbleV;
        const iu = Math.floor(bu);
        const iv = Math.floor(bv);
        const fu = bu - iu;
        const fv = bv - iv;
        const dx = fu - 0.5;
        const dy = fv - 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const bobble = Math.max(0, 0.5 - dist * 2.2);
        h += bobble * 0.3;
      } else if (kind === 'cord') {
        // Pure twisted ply along U (stronger diagonal ridges)
        const cordFreq = 10.0;
        const cordPhase = u * cordFreq * Math.PI * 2;
        for (let p = 0; p < 4; p++) {
          h += Math.sin(cordPhase + p * Math.PI / 2) * 0.15;
        }
      }

      data[y * size + x] = h;
    }
  }
  return data;
}

function heightToNormal(height, size, strength = 1.0) {
  const normal = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = height[y * size + x];
      const hl = height[y * size + ((x - 1 + size) % size)];
      const hr = height[y * size + ((x + 1) % size)];
      const hu = height[((y - 1 + size) % size) * size + x];
      const hd = height[((y + 1) % size) * size + x];
      const dx = (hr - hl) * 0.5 * strength;
      const dy = (hd - hu) * 0.5 * strength;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const nx = (dx / len) * 0.5 + 0.5;
      const ny = (dy / len) * 0.5 + 0.5;
      const nz = (1 / len) * 0.5 + 0.5;
      const i = (y * size + x) * 4;
      normal[i] = Math.round(nx * 255);
      normal[i + 1] = Math.round(ny * 255);
      normal[i + 2] = Math.round(nz * 255);
      normal[i + 3] = 255;
    }
  }
  return normal;
}

function createRoughnessMap(height, size, baseRoughness = 0.5, variation = 0.15) {
  const rough = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const h = height[i];
    const r = Math.max(0, Math.min(1, baseRoughness + (h - 0.5) * variation * 2));
    const v = Math.round(r * 255);
    const idx = i * 4;
    rough[idx] = v;
    rough[idx + 1] = v;
    rough[idx + 2] = v;
    rough[idx + 3] = 255;
  }
  return rough;
}

function noise2D(x, y) {
  // Simple 2D value noise (integer lattice + bilinear interpolation)
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const hash = (ix, iy) => {
    let h = (ix * 374761393 + iy * 668265263) ^ 0x9e3779b9;
    h = (h ^ (h >>> 13)) * 0x5bd1e995;
    h = (h ^ (h >>> 15)) * 0x5bd1e995;
    h = h ^ (h >>> 15);
    return (h >>> 0) / 4294967296;
  };
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  const x1 = a + (b - a) * u;
  const x2 = c + (d - c) * u;
  return x1 + (x2 - x1) * v;
}

function buildMaps(THREE, kind, size = 512) {
  const canvas = getCanvas(kind, size);
  const ctx = canvas.getContext('2d');
  const height = createHeightField(ctx, size, kind);
  const normalData = heightToNormal(height, size, 1.2);
  const roughData = createRoughnessMap(height, size, kind === 'cord' ? 0.4 : 0.5, 0.12);

  const normalImg = new ImageData(new Uint8ClampedArray(normalData), size, size);
  const roughImg = new ImageData(new Uint8ClampedArray(roughData), size, size);

  const normalTex = new THREE.DataTexture(normalImg.data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.colorSpace = THREE.NoColorSpace;
  normalTex.needsUpdate = true;

  const roughTex = new THREE.DataTexture(roughImg.data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.needsUpdate = true;

  return { normalTex, roughTex };
}

export function createYarnMaterial(THREE, { color = 'beige', repeat = [8, 8], kind = 'sc' } = {}) {
  function parseColor(c) {
    if (typeof c === 'string' && c.startsWith('#')) {
      return new THREE.Color(c);
    }
    if (YARN[c]) return new THREE.Color(YARN[c]);
    return new THREE.Color(YARN.beige);
  }

  const baseColor = parseColor(color);
  const sheenColor = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.18);
  const { normalTex, roughTex } = buildMaps(THREE, kind);

  const mat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.5,
    metalness: 0,
    clearcoat: kind === 'cord' ? 0.12 : 0.05,
    clearcoatRoughness: 0.2,
    sheen: 0.85,
    sheenRoughness: 0.35,
    sheenColor: sheenColor,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: roughTex,
    side: THREE.DoubleSide
  });

  mat.normalMap.repeat.set(repeat[0], repeat[1]);
  mat.roughnessMap.repeat.set(repeat[0], repeat[1]);

  mat.userData = { normalTex, roughTex, kind };
  return mat;
}
