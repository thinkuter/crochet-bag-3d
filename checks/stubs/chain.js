export function buildChain(THREE, { gold }) { const g = new THREE.Group(); g.name = 'chain';
  for (const [n, x] of [['ringL', -0.112], ['ringR', 0.112]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0018, 8, 24), gold); r.name = n; r.position.set(x, 0.07, 0); g.add(r); }
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.112, 0.07, 0), new THREE.Vector3(0, 0.83, 0), new THREE.Vector3(0.112, 0.07, 0));
  const l = new THREE.InstancedMesh(new THREE.TorusGeometry(0.004, 0.0012, 6, 12), gold, 80); l.name = 'links'; const m = new THREE.Matrix4();
  for (let i = 0; i < 80; i++) { const p = curve.getPoint(i / 79); m.makeTranslation(p.x, p.y, p.z); l.setMatrixAt(i, m); } g.add(l); return g; }
