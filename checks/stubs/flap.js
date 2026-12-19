export function buildFlap(THREE, { yarn }) { const g = new THREE.Group(); g.name = 'flap'; const s = new THREE.Mesh(new THREE.BoxGeometry(0.224, 0.088, 0.004), yarn('beige', 'bobble')); s.position.set(0, 0.036, 0.037); g.add(s);
  const b = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 8, 6), yarn('beige', 'bobble'), 84); b.name = 'bobbles'; const m = new THREE.Matrix4(); let i = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 14; c++) { m.makeTranslation(-0.098 + c * 0.014 + (r % 2) * 0.007, 0.07 - r * 0.013, 0.041); b.setMatrixAt(i++, m); } g.add(b); return g; }
