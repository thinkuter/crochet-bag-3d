export function buildTassel(THREE, { yarn, gold }) { const g = new THREE.Group(); g.name = 'tassel'; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.01, 12), gold); cap.position.set(-0.112, 0.052, 0); g.add(cap);
  const s = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.06, 4), yarn('beige', 'cord'), 48); s.name = 'strands'; const m = new THREE.Matrix4();
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; m.makeTranslation(-0.112 + Math.cos(a) * 0.003, 0.017, Math.sin(a) * 0.003); s.setMatrixAt(i, m); } g.add(s); return g; }
