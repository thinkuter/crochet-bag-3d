// SPDX-License-Identifier: GPL-3.0-or-later
// yarn/cord/tube.mjs
// L1 Cord: tube geometry along a centreline.
// Rotation-minimising frames: double-reflection method of
// Wang, Juttler, Zheng, Liu (2008), "Rotation Minimizing Frames".
// Credits: thinkuter/crochet-bag-3d (GPL-3.0); three.js (MIT, consumer);
// CT2Yarn (MIT / CC BY 4.0, truth data); Knots Made Easy (MIT, knot playground).
// Written by free agents. No external dependencies.

const EPS = 1e-12;

function _get(p, i) {
  const v = p[i];
  if (Array.isArray(v)) return [v[0], v[1], v[2]];
  return [v.x, v.y, v.z];
}
function _sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function _add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function _dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function _cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function _len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function _normalize(a) {
  const l = _len(a);
  if (l < EPS) return [0, 0, 0];
  return [a[0] / l, a[1] / l, a[2] / l];
}
function _anyPerpendicular(t) {
  const ax = Math.abs(t[0]), ay = Math.abs(t[1]), az = Math.abs(t[2]);
  let a;
  if (ax <= ay && ax <= az) a = [1, 0, 0];
  else if (ay <= az) a = [0, 1, 0];
  else a = [0, 0, 1];
  let r = _normalize(_cross(t, a));
  if (_len(r) < EPS) r = [1, 0, 0];
  return r;
}
function _firstNonZeroDiff(points, i, dir) {
  const n = points.length;
  let j = i + dir;
  while (j >= 0 && j < n) {
    const d = _sub(_get(points, j), _get(points, i));
    if (_len(d) > EPS) return _normalize(d);
    j += dir;
  }
  return [0, 0, 0];
}
function _lastNonZeroDiff(points, i) {
  let j = i - 1;
  while (j >= 0) {
    const d = _sub(_get(points, i), _get(points, j));
    if (_len(d) > EPS) return _normalize(d);
    j -= 1;
  }
  return [0, 0, 0];
}
function _tangentAt(points, i) {
  const n = points.length;
  if (n === 1) return [1, 0, 0];
  if (i === 0) return _firstNonZeroDiff(points, 0, 1);
  if (i === n - 1) return _lastNonZeroDiff(points, n - 1);
  let t = _normalize(_sub(_get(points, i + 1), _get(points, i - 1)));
  if (_len(t) < EPS) {
    const fw = _firstNonZeroDiff(points, i, 1);
    const bw = _lastNonZeroDiff(points, i);
    t = _len(fw) > EPS ? fw : (_len(bw) > EPS ? bw : [0, 0, 0]);
  }
  return t;
}

export function rmfFrames(points) {
  const n = points.length;
  const frames = new Array(n);
  if (n === 0) return frames;

  const tangents = new Array(n);
  for (let i = 0; i < n; i++) {
    let t = _tangentAt(points, i);
    if (_len(t) < EPS) {
      t = i > 0 ? [...tangents[i - 1]] : [1, 0, 0];
    }
    tangents[i] = t;
  }

  let n0 = _anyPerpendicular(tangents[0]);
  let b0 = _normalize(_cross(tangents[0], n0));
  n0 = _normalize(_cross(b0, tangents[0]));

  frames[0] = { t: tangents[0], n: n0, b: b0 };

  for (let i = 0; i < n - 1; i++) {
    const ti = tangents[i];
    const ti1 = tangents[i + 1];
    const ni = frames[i].n;
    let n1;
    const v = _add(ti, ti1);
    const vl = _len(v);
    if (vl > EPS) {
      // Reflect n_i across the plane perpendicular to the angle bisector v.
      // This maps t_i to t_{i+1} and keeps the frame rotation-minimising.
      const d = 2 * _dot(ni, v) / (vl * vl);
      n1 = [ni[0] - d * v[0], ni[1] - d * v[1], ni[2] - d * v[2]];
    } else {
      // Cusp (t_{i+1} ≈ -t_i): keep the normal.
      n1 = [...ni];
    }
    // Re-orthogonalise against t_{i+1} and normalise (removes numerical drift).
    const dot = _dot(n1, ti1);
    n1 = [n1[0] - dot * ti1[0], n1[1] - dot * ti1[1], n1[2] - dot * ti1[2]];
    const n1l = _len(n1);
    if (n1l < EPS) {
      n1 = _anyPerpendicular(ti1);
    } else {
      n1 = [n1[0] / n1l, n1[1] / n1l, n1[2] / n1l];
    }
    const b1 = _normalize(_cross(ti1, n1));
    frames[i + 1] = { t: ti1, n: n1, b: b1 };
  }

  return frames;
}

export function tubeMesh(points, { radius = 0.0015, radial = 32, twist = 0, offset = 0, flatten = 1 } = {}) {
  const n = points.length;
  if (n === 0) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      indices: new Uint32Array(0)
    };
  }
  if (radial < 3) radial = 3;
  const r = radius > 0 ? radius : 1e-6;
  const f = flatten > 0 ? flatten : 1e-3;

  const frames = rmfFrames(points);

  // Arc length per point (non-decreasing).
  const s = new Array(n);
  s[0] = 0;
  for (let i = 1; i < n; i++) {
    s[i] = s[i - 1] + _len(_sub(_get(points, i), _get(points, i - 1)));
  }

  const vertsPerRing = radial + 1;
  const numVerts = n * vertsPerRing;
  const positions = new Float32Array(numVerts * 3);
  const normals = new Float32Array(numVerts * 3);
  const uvs = new Float32Array(numVerts * 2);

  const twoPi = 2 * Math.PI;
  const invRadial = 1 / radial;

  for (let i = 0; i < n; i++) {
    const fr = frames[i];
    const nn = fr.n;
    const bb = fr.b;
    const si = s[i];
    const base = i * vertsPerRing * 3;
    const baseUv = i * vertsPerRing * 2;
    const v = si / (2 * r);
    // theta for j == 0; reused for the duplicated last vertex (j == radial)
    // so position and normal are bit-identical (no floating-point drift from
    // twoPi * radial * invRadial).
    const theta0 = twist * si + offset * twoPi;
    for (let j = 0; j <= radial; j++) {
      const theta = j === radial ? theta0 : (twoPi * j * invRadial + theta0);
      const c = Math.cos(theta);
      const sn = Math.sin(theta);
      // Ellipse cross-section: radius along n, radius*flatten along b.
      const ox = r * (c * nn[0] + f * sn * bb[0]);
      const oy = r * (c * nn[1] + f * sn * bb[1]);
      const oz = r * (c * nn[2] + f * sn * bb[2]);
      const p = _get(points, i);
      positions[base + j * 3 + 0] = p[0] + ox;
      positions[base + j * 3 + 1] = p[1] + oy;
      positions[base + j * 3 + 2] = p[2] + oz;
      // Unit ellipse normal in 3D: normalize(c * n + (sn / f) * b).
      const nx = c * nn[0] + (sn / f) * bb[0];
      const ny = c * nn[1] + (sn / f) * bb[1];
      const nz = c * nn[2] + (sn / f) * bb[2];
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const invNl = nl > EPS ? 1 / nl : 1;
      normals[base + j * 3 + 0] = nx * invNl;
      normals[base + j * 3 + 1] = ny * invNl;
      normals[base + j * 3 + 2] = nz * invNl;
      // u wraps 0..1; the duplicated last vertex uses u = 1.
      const u = j === radial ? 1 : j * invRadial;
      uvs[baseUv + j * 2 + 0] = u;
      uvs[baseUv + j * 2 + 1] = v;
    }
  }

  // Indices: (n-1)*radial quads, two triangles each, CCW seen from outside.
  const numQuads = (n - 1) * radial;
  const indices = new Uint32Array(numQuads * 6);
  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    const base0 = i * vertsPerRing;
    const base1 = (i + 1) * vertsPerRing;
    for (let j = 0; j < radial; j++) {
      const v00 = base0 + j;
      const v01 = base0 + j + 1;
      const v10 = base1 + j;
      const v11 = base1 + j + 1;
      indices[idx++] = v00;
      indices[idx++] = v01;
      indices[idx++] = v11;
      indices[idx++] = v00;
      indices[idx++] = v11;
      indices[idx++] = v10;
    }
  }

  return { positions, normals, uvs, indices };
}
