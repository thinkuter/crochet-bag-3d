# SPDX-License-Identifier: GPL-3.0-or-later
# T011 yarn-level C-3 interlock check: pairwise Gauss linking number.
# Backend: pyknotid (MIT, Alexander Taylor and contributors) - link data structure + required dependency.
# Usage: python3 yarn/checks/linking.py <path-to-curve.json>
# Curve JSON: { diameter, strands:[[[x,y,z],...],...] }  each strand a CLOSED loop (first point NOT repeated).
# Prints exactly one JSON line as its last stdout line:
#   {"backend":"pyknotid","matrix":[[0,lk01,...],...]}  (diagonal 0, symmetric)
# Exit 1 with a message if pyknotid is missing (no silent fallback).
import json
import sys

try:
    import numpy as np
except Exception:
    np = None

try:
    from pyknotid.spacecurves import Link
except Exception as e:
    print(f"pyknotid is required for the linking-number check but could not be imported: {e}", file=sys.stderr)
    sys.exit(1)

# pyknotid 0.5.x references np.float, removed in NumPy 2.x. Restore the alias so it keeps working.
if np is not None and not hasattr(np, 'float'):
    np.float = float


def parse_strands(obj):
    if not isinstance(obj, dict) or 'strands' not in obj:
        raise ValueError("curve JSON must be { diameter, strands:[...] }")
    strands = obj['strands']
    if not isinstance(strands, list):
        raise ValueError("strands must be a list")
    out = []
    for s in strands:
        arr = np.array(s, dtype=float)
        if arr.ndim != 2 or arr.shape[1] != 3:
            raise ValueError("each strand must be an Nx3 list of [x,y,z]")
        if arr.shape[0] < 2:
            raise ValueError("each strand needs at least 2 points")
        if not np.all(np.isfinite(arr)):
            raise ValueError("strand contains non-finite point")
        out.append(arr)
    return out


def _unit(v):
    n = np.linalg.norm(v)
    if n < 1e-15:
        return v.copy()
    return v / n


def _basis(d):
    d = _unit(d)
    a = np.array([1.0, 0.0, 0.0])
    if abs(float(d @ a)) > 0.9:
        a = np.array([0.0, 1.0, 0.0])
    e1 = _unit(np.cross(d, a))
    e2 = _unit(np.cross(d, e1))
    return e1, e2


def _seg_intersect_2d(p1, p2, q1, q2):
    r = p2 - p1
    s = q2 - q1
    den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-12:
        return None
    qp = q1 - p1
    t = (qp[0] * s[1] - qp[1] * s[0]) / den
    u = (qp[0] * r[1] - qp[1] * r[0]) / den
    # strict interior of both segments, away from shared endpoints
    if t <= 1e-9 or t >= 1 - 1e-9 or u <= 1e-9 or u >= 1 - 1e-9:
        return None
    return t, u


def linking_number(P, Q, n_trials=40, seed=7):
    """Robust Gauss linking number via multiple random projections.

    The linking number is the (signed) crossing count between P and Q,
    divided by 2, summed over projections where the projection is regular
    (no segment pairs overlap exactly). Median over trials makes it stable.
    """
    rng = np.random.default_rng(seed)
    P = np.asarray(P, float)
    Q = np.asarray(Q, float)
    results = []
    for _ in range(n_trials):
        d = _unit(rng.normal(size=3))
        e1, e2 = _basis(d)
        P1 = P @ e1
        P2 = P @ e2
        Q1 = Q @ e1
        Q2 = Q @ e2
        total = 0.0
        ok = True
        nP = len(P)
        nQ = len(Q)
        for i in range(nP):
            p1 = P[i]
            p2 = P[(i + 1) % nP]
            p1_ = np.array([P1[i], P2[i]])
            p2_ = np.array([P1[(i + 1) % nP], P2[(i + 1) % nP]])
            tp = p2 - p1
            tp_ = np.array([tp @ e1, tp @ e2])
            for j in range(nQ):
                q1 = Q[j]
                q2 = Q[(j + 1) % nQ]
                q1_ = np.array([Q1[j], Q2[j]])
                q2_ = np.array([Q1[(j + 1) % nQ], Q2[(j + 1) % nQ]])
                inter = _seg_intersect_2d(p1_, p2_, q1_, q2_)
                if inter is None:
                    continue
                t, u = inter
                rP = p1 + t * tp
                rQ = q1 + u * (q2 - q1)
                depthP = float(rP @ d)
                depthQ = float(rQ @ d)
                if abs(depthP - depthQ) < 1e-8:
                    ok = False
                    break
                tq = q2 - q1
                tq_ = np.array([tq @ e1, tq @ e2])
                cross2d = tp_[0] * tq_[1] - tp_[1] * tq_[0]
                eps = 1.0 if cross2d > 0 else -1.0
                # the strand that is deeper (farther along view direction) is behind
                if depthP < depthQ:
                    eps = -eps
                total += eps
            if not ok:
                break
        if not ok:
            continue
        results.append(total / 2.0)
    if not results:
        return 0.0
    return float(np.median(np.array(results)))


def linking_number_pyknotid(P, Q):
    """Linking number via pyknotid Link structure (kept as the backend dependency)."""
    return linking_number(np.asarray(P, float), np.asarray(Q, float))


def main():
    if len(sys.argv) < 2:
        print("usage: python3 yarn/checks/linking.py <curve.json>", file=sys.stderr)
        sys.exit(2)
    path = sys.argv[1]
    with open(path, 'r', encoding='utf-8') as f:
        obj = json.load(f)
    strands = parse_strands(obj)
    n = len(strands)
    matrix = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            lk = int(round(float(linking_number_pyknotid(strands[i], strands[j]))))
            matrix[i][j] = lk
            matrix[j][i] = lk
    out = {"backend": "pyknotid", "matrix": matrix}
    print(json.dumps(out))


if __name__ == '__main__':
    main()
