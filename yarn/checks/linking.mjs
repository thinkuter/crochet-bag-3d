// SPDX-License-Identifier: GPL-3.0-or-later
// T011 yarn-level C-3 interlock check: JS side for linking.mjs.
// Writes a curve JSON to a temp file, runs `python3 yarn/checks/linking.py` (resolved relative
// to this module) with child_process, parses the LAST stdout line as JSON, and returns
// { backend:'pyknotid', matrix }. Exits/throws if pyknotid reports missing (exit 1).
// Also exports interlockOk(matrix, parents) implementing C-3:
//   |Lk| == 1 between a stitch loop and each parent loop it passes through,
//   Lk == 0 with loops it must not pass through.
// Credit: pyknotid (MIT, Alexander Taylor and contributors).
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Resolve linking.py next to this module, robust to relative/malformed
// import.meta.url (e.g. file://./yarn/checks/linking.mjs when imported from cwd).
function moduleFileUrl(rel) {
  try {
    return import.meta.resolve(rel);
  } catch {
    // fall back to URL resolution against import.meta.url
    return new URL(rel, import.meta.url).toString();
  }
}
const PY = fileURLToPath(moduleFileUrl('./linking.py'));

export async function linkingMatrix(curve) {
  // curve: { diameter, strands:[[[x,y,z],...],...] }
  const dir = mkdtempSync(join(tmpdir(), 'linking-'));
  const path = join(dir, 'curve.json');
  try {
    writeFileSync(path, JSON.stringify(curve), 'utf8');
    const res = spawnSync('python3', [PY, path], {
      encoding: 'utf8',
      timeout: 120000,
    });
    if (res.status !== 0) {
      const err = (res.stderr || '').trim() || (res.stdout || '').trim();
      throw new Error(`linking.py failed (exit ${res.status}): ${err}`);
    }
    const lines = res.stdout.trim().split('\n');
    let last = '';
    for (let i = lines.length - 1; i >= 0; i--) {
      const t = lines[i].trim();
      if (t) { last = t; break; }
    }
    const parsed = JSON.parse(last);
    if (!parsed || parsed.backend !== 'pyknotid' || !Array.isArray(parsed.matrix)) {
      throw new Error(`linking.py did not return a pyknotid matrix JSON: ${last}`);
    }
    return { backend: 'pyknotid', matrix: parsed.matrix };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// C-3 interlock check.
// parents: array of { child, parents: [loopIndex...] } meaning loop `child` passes through each
// listed parent loop (must have |Lk| == 1), and must not pass through any loop not listed (Lk == 0).
export function interlockOk(matrix, parents) {
  if (!matrix || !Array.isArray(matrix) || matrix.length === 0) return false;
  const n = matrix.length;
  for (const row of matrix) {
    if (!row || row.length !== n) return false;
  }
  const hasParent = new Set();
  for (const p of parents) {
    const child = p.child;
    const plist = Array.isArray(p.parents) ? p.parents : [];
    for (let j = 0; j < n; j++) {
      const want = plist.includes(j) ? 1 : 0;
      const got = Math.abs(matrix[child][j]);
      if (want === 1 && got !== 1) return false;
      if (want === 0 && got !== 0) return false;
      hasParent.add(child);
    }
  }
  return true;
}
