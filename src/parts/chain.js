export function buildChain(THREE, { gold }) {
  const group = new THREE.Group();
  group.name = 'chain';

  // Ring geometry: TorusGeometry radius 0.0095, tube 0.0018
  const ringGeo = new THREE.TorusGeometry(0.0095, 0.0018, 16, 32);
  ringGeo.rotateY(Math.PI / 2); // plane facing x

  const ringL = new THREE.Mesh(ringGeo, gold);
  ringL.name = 'ringL';
  ringL.position.set(-0.112, 0.07, 0);
  group.add(ringL);

  const ringR = new THREE.Mesh(ringGeo, gold);
  ringR.name = 'ringR';
  ringR.position.set(0.112, 0.07, 0);
  group.add(ringR);

  // Curb link geometry: flattened oval torus, tube ~0.0011, twisted ~30 degrees
  // Create with radius=1, tube=0.15 so after scaling tube ~0.0011
  const linkGeo = new THREE.TorusGeometry(1, 0.15, 8, 16);
  // Scale to oval: major radius 0.007 x 0.0045, tube scales to ~0.0011
  linkGeo.scale(0.007, 0.0045, 0.007);
  // Twist each link ~30 degrees around its local tangent (z-axis of torus)
  linkGeo.rotateZ(Math.PI / 6); // 30 degrees

  // Curve: CatmullRomCurve3 from ringL up to (0, 0.45, 0) down to ringR
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.112, 0.07, 0),
    new THREE.Vector3(-0.112, 0.2, 0.02),
    new THREE.Vector3(0, 0.45, 0.03),
    new THREE.Vector3(0.112, 0.2, 0.02),
    new THREE.Vector3(0.112, 0.07, 0)
  ], false, 'centripetal', 0.5);

  const linkCount = 80;
  const instancedMesh = new THREE.InstancedMesh(linkGeo, gold, linkCount);
  instancedMesh.name = 'links';
  instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();

  // Compute Frenet frames for consistent orientation
  const frames = curve.computeFrenetFrames(linkCount, true);

  for (let i = 0; i < linkCount; i++) {
    const t = i / (linkCount - 1);
    curve.getPointAt(t, position);

    // Use Frenet frame: tangent, normal, binormal
    tangent.copy(frames.tangents[i]);
    normal.copy(frames.normals[i]);
    binormal.copy(frames.binormals[i]);

    // Build matrix: position + orientation
    // Torus lies in XY plane, normal is +Z. We want curve tangent to align with -Z of torus.
    // So basis: x = binormal, y = normal, z = -tangent
    matrix.makeBasis(binormal, normal, tangent.clone().negate());
    matrix.setPosition(position);

    // Alternating small twist: every other link gets a tiny extra rotation around tangent
    if (i % 2 === 1) {
      const twist = new THREE.Matrix4().makeRotationZ(0.08); // ~4.5 degrees
      matrix.premultiply(twist);
    }

    instancedMesh.setMatrixAt(i, matrix);
  }

  instancedMesh.instanceMatrix.needsUpdate = true;
  instancedMesh.computeBoundingBox();
  instancedMesh.computeBoundingSphere();

  group.add(instancedMesh);

  return group;
}
