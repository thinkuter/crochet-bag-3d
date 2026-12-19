// SPDX-License-Identifier: GPL-3.0-or-later
// yarn/cord/tube.test.mjs
// Tests for yarn/cord/tube.mjs
// Credits: see tube.mjs; RMF method Wang, Juttler, Zheng, Liu (2008).
// Run: node yarn/cord/tube.test.mjs  (exits 1 on failure)

import { rmfFrames, tubeMesh } from './tube.mjs';

let failures = 0;
function assert(cond, msg) {
  if (cond) {
    console.log('ok:', msg);
  } else {
    console.error('FAIL:', msg);
    failures += 1;
  }
}
function vlen(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function isFiniteVec(v) { return Number.isFinite(v[0]) && Number.isFinite(v[1]) && Number.isFinite(v[2]); }
function approxEq(a, b, tol = 1e-6) {
  return Math.abs(a - b) <= tol;
}
function vecEq(a, b, tol = 1e-6) {
  return approxEq(a[0], b[0], tol) && approxEq(a[1], b[1], tol) && approxEq(a[2], b[2], tol);
}

// --- rmfFrames ---
const straight = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]];
const fStraight = rmfFrames(straight);
assert(fStraight.length === 4, 'rmfFrames returns one frame per point');

let orthonormal = true;
for (const fr of fStraight) {
  if (!fr || !isFiniteVec(fr.t) || !isFiniteVec(fr.n) || !isFiniteVec(fr.b)) { orthonormal = false; break; }
  if (Math.abs(vlen(fr.t) - 1) > 1e-6) { orthonormal = false; break; }
  if (Math.abs(vlen(fr.n) - 1) > 1e-6) { orthonormal = false; break; }
  if (Math.abs(vlen(fr.b) - 1) > 1e-6) { orthonormal = false; break; }
  if (Math.abs(vdot(fr.t, fr.n)) > 1e-6) { orthonormal = false; break; }
  if (Math.abs(vdot(fr.t, fr.b)) > 1e-6) { orthonormal = false; break; }
  if (Math.abs(vdot(fr.n, fr.b)) > 1e-6) { orthonormal = false; break; }
}
assert(orthonormal, 'frames are unit and orthonormal, no NaN');
assert(Math.abs(fStraight[0].t[0] - 1) < 1e-6 && fStraight[0].t[1] === 0 && fStraight[0].t[2] === 0, 'tangent along +X');
assert(Math.abs(vdot(fStraight[0].n, fStraight[0].t)) < 1e-6, 'first normal perpendicular to t0');

// Repeated points must not produce NaN.
const repeated = [[0, 0, 0], [0, 0, 0], [1, 0, 0], [1, 0, 0], [2, 0, 0]];
const fRep = rmfFrames(repeated);
let repNaN = false;
for (const fr of fRep) {
  for (const k of ['t', 'n', 'b']) {
    if (!isFiniteVec(fr[k])) { repNaN = true; }
  }
}
assert(!repNaN, 'repeated points produce no NaN');
assert(fRep.length === 5, 'repeated points: one frame per point');

// All identical points: no NaN, arbitrary but valid frame.
const same = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
const fSame = rmfFrames(same);
let sameNaN = false;
for (const fr of fSame) {
  if (!isFiniteVec(fr.t) || !isFiniteVec(fr.n) || !isFiniteVec(fr.b)) { sameNaN = true; }
}
assert(!sameNaN, 'all-identical points produce no NaN');

// --- tubeMesh ---
const pts = [[0, 0, 0], [1, 0, 0], [2, 0, 0]];
const m = tubeMesh(pts, { radius: 0.01, radial: 8 });
const n = 3;
const radial = 8;
const vpr = radial + 1;

assert(m.positions.length === n * vpr * 3, 'positions count');
assert(m.normals.length === n * vpr * 3, 'normals count');
assert(m.uvs.length === n * vpr * 2, 'uvs count');
assert(m.indices.length === (n - 1) * radial * 6, 'indices count');

// No NaN anywhere.
let meshNaN = false;
for (const c of m.positions) if (!Number.isFinite(c)) meshNaN = true;
for (const c of m.normals) if (!Number.isFinite(c)) meshNaN = true;
for (const c of m.uvs) if (!Number.isFinite(c)) meshNaN = true;
assert(!meshNaN, 'tubeMesh outputs contain no NaN');

// Duplicate vertex: same position and normal, u = 1 vs u = 0.
const dupOffset = radial * 3;
const dupUvOffset = radial * 2;
const p0 = [m.positions[0], m.positions[1], m.positions[2]];
const pd = [m.positions[dupOffset], m.positions[dupOffset + 1], m.positions[dupOffset + 2]];
assert(vecEq(p0, pd), 'duplicate vertex: same position');
const n0 = [m.normals[0], m.normals[1], m.normals[2]];
const nd = [m.normals[dupOffset], m.normals[dupOffset + 1], m.normals[dupOffset + 2]];
assert(vecEq(n0, nd), 'duplicate vertex: same normal');
assert(m.uvs[0] === 0, 'first vertex u = 0');
assert(m.uvs[dupUvOffset] === 1, 'duplicate vertex u = 1');

// u = j / radial, v non-decreasing.
let uOk = true;
for (let i = 0; i < n; i++) {
  for (let j = 0; j <= radial; j++) {
    const base = i * vpr * 2 + j * 2;
    const expU = j === radial ? 1 : j / radial;
    if (!approxEq(m.uvs[base], expU)) { uOk = false; }
  }
}
assert(uOk, 'u = j / radial (duplicate u = 1)');

let vOk = true;
let prevV = -1;
for (let i = 0; i < n; i++) {
  const v = m.uvs[i * vpr * 2 + 1];
  if (v < prevV - 1e-6) { vOk = false; }
  prevV = v;
}
assert(vOk, 'v non-decreasing along the centreline');

// CCW winding: face normals align with vertex normals (outward).
let outward = true;
for (let i = 0; i < n - 1; i++) {
  for (let j = 0; j < radial; j++) {
    const base0 = i * vpr * 3 + j * 3;
    const base1 = base0 + 3;
    const base2 = (i + 1) * vpr * 3 + j * 3;
    const base3 = base2 + 3;
    const a = [m.positions[base0], m.positions[base0 + 1], m.positions[base0 + 2]];
    const b = [m.positions[base1], m.positions[base1 + 1], m.positions[base1 + 2]];
    const c = [m.positions[base3], m.positions[base3 + 1], m.positions[base3 + 2]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const fn = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0]
    ];
    const na = [m.normals[base0], m.normals[base0 + 1], m.normals[base0 + 2]];
    const nb = [m.normals[base1], m.normals[base1 + 1], m.normals[base1 + 2]];
    const nc = [m.normals[base3], m.normals[base3 + 1], m.normals[base3 + 2]];
    const avg = [(na[0] + nb[0] + nc[0]) / 3, (na[1] + nb[1] + nc[1]) / 3, (na[2] + nb[2] + nc[2]) / 3];
    if (vdot(fn, avg) <= 0) { outward = false; }
  }
}
assert(outward, 'indices are CCW seen from outside (face normals outward)');

// flatten squashes the cross-section along b (no NaN, runs).
const mFlat = tubeMesh(pts, { radius: 0.01, radial: 8, flatten: 0.5 });
let flatNaN = false;
for (const c of mFlat.positions) if (!Number.isFinite(c)) flatNaN = true;
assert(!flatNaN, 'flatten mesh has no NaN');

// twist rotates rings along the curve (no NaN, runs).
const mTwist = tubeMesh(pts, { radius: 0.01, radial: 8, twist: 1 });
let twistNaN = false;
for (const c of mTwist.positions) if (!Number.isFinite(c)) twistNaN = true;
assert(!twistNaN, 'twist mesh has no NaN');

// Empty points.
const mEmpty = tubeMesh([]);
assert(mEmpty.positions.length === 0 && mEmpty.indices.length === 0, 'empty points -> empty mesh');

// Single point: one ring, no indices.
const mSingle = tubeMesh([[0, 0, 0]], { radius: 0.01, radial: 6 });
assert(mSingle.positions.length === 1 * 7 * 3, 'single point: one ring');
assert(mSingle.indices.length === 0, 'single point: no indices');

// Object-style points {x,y,z}.
const objPts = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }];
const fObj = rmfFrames(objPts);
assert(fObj.length === 3, 'rmfFrames accepts {x,y,z} points');
const mObj = tubeMesh(objPts, { radius: 0.01, radial: 4 });
assert(mObj.positions.length === 3 * 5 * 3, 'tubeMesh accepts {x,y,z} points');

// Duplicate vertex check on object-style points too.
const mObjDup = tubeMesh(objPts, { radius: 0.01, radial: 4 });
const vprObj = 5;
const p0o = [mObjDup.positions[0], mObjDup.positions[1], mObjDup.positions[2]];
const pdo = [mObjDup.positions[4 * 3], mObjDup.positions[4 * 3 + 1], mObjDup.positions[4 * 3 + 2]];
assert(vecEq(p0o, pdo), 'object-style duplicate vertex: same position');

if (failures > 0) {
  console.error(`${failures} test(s) failed`);
  process.exit(1);
}
console.log('All tube tests passed');
process.exit(0);
