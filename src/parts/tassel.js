export function buildTassel(THREE, { yarn, gold }) {
  const group = new THREE.Group();
  group.name = 'tassel';

  // Gold bell cap (LatheGeometry)
  const capPoints = [
    new THREE.Vector2(0.0005, 0),
    new THREE.Vector2(0.005, 0),
    new THREE.Vector2(0.0055, 0.002),
    new THREE.Vector2(0.006, 0.006),
    new THREE.Vector2(0.0055, 0.01),
    new THREE.Vector2(0.004, 0.012),
    new THREE.Vector2(0, 0.012)
  ];
  const capGeom = new THREE.LatheGeometry(capPoints, 32);
  capGeom.translate(0, -0.006, 0);
  const cap = new THREE.Mesh(capGeom, gold);
  cap.name = 'cap';
  group.add(cap);

  // Tiny gold loop on top of cap
  const loopGeom = new THREE.TorusGeometry(0.0025, 0.0006, 8, 16);
  loopGeom.rotateX(Math.PI / 2);
  loopGeom.translate(0, 0.012, 0);
  const loop = new THREE.Mesh(loopGeom, gold);
  loop.name = 'loop';
  group.add(loop);

  // Beige wrapped collar (short cylinder)
  const collarGeom = new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16);
  collarGeom.translate(0, -0.008, 0);
  const collarMat = yarn('beige', 'cord');
  const collar = new THREE.Mesh(collarGeom, collarMat);
  collar.name = 'collar';
  group.add(collar);

  // Strands: InstancedMesh with thin cylinders
  const strandCount = 80;
  const strandLength = 0.055;
  const strandRadius = 0.0007;

  const strandGeom = new THREE.CylinderGeometry(strandRadius, strandRadius, strandLength, 6, 1, true);
  strandGeom.translate(0, -strandLength / 2, 0);

  const strandMesh = new THREE.InstancedMesh(strandGeom, collarMat, strandCount);
  strandMesh.name = 'strands';
  strandMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  strandMesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const baseY = -0.01;

  // Deterministic pseudo-random using simple hash
  function hash(n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = n + (n << 3);
    n = n ^ (n >>> 4);
    n = n * 0x27d4eb2d;
    n = n ^ (n >>> 15);
    return n >>> 0;
  }
  function randFloat(n, min, max) {
    const h = hash(n) / 0xffffffff;
    return min + h * (max - min);
  }

  for (let i = 0; i < strandCount; i++) {
    const angle = (i / strandCount) * Math.PI * 2;
    const fanAngle = randFloat(i * 100, 0, 0.15);
    const tiltX = Math.sin(angle) * fanAngle;
    const tiltZ = Math.cos(angle) * fanAngle;

    const posJitter = 0.0015;
    const x = randFloat(i * 1000, -posJitter, posJitter);
    const z = randFloat(i * 2000, -posJitter, posJitter);

    const len = strandLength * randFloat(i * 3000, 0.92, 1.0);

    dummy.position.set(x, baseY, z);
    dummy.rotation.set(tiltX, 0, tiltZ);
    dummy.scale.set(1, len / strandLength, 1);
    dummy.updateMatrix();
    strandMesh.setMatrixAt(i, dummy.matrix);
  }

  strandMesh.instanceMatrix.needsUpdate = true;
  group.add(strandMesh);

  // Position at left ring attachment point
  group.position.set(-0.112, 0.048, 0);

  return group;
}
