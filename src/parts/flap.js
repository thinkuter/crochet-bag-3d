export function buildFlap(THREE, { yarn }) {
  const group = new THREE.Group();
  group.name = 'flap';

  // Flap shell: sweep a rounded rectangle profile along a path
  // Path: back-top (y=0.08, z=-0.035) -> rounded corner (radius ~0.01) -> front edge (y=-0.008, z=0.038)
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, -0.035),   // back top edge
    new THREE.Vector3(0, 0.082, -0.025),  // start of curve
    new THREE.Vector3(0, 0.086, -0.01),   // top of curve
    new THREE.Vector3(0, 0.086, 0.01),    // over top
    new THREE.Vector3(0, 0.082, 0.025),   // curve down
    new THREE.Vector3(0, 0.07, 0.035),    // upper front
    new THREE.Vector3(0, 0.03, 0.038),    // mid front
    new THREE.Vector3(0, -0.008, 0.038)   // front edge
  ]);

  // Rounded rectangle profile (width 0.224, thickness 0.004, corner radius 0.003)
  const profileWidth = 0.224;
  const profileThickness = 0.004;
  const cornerRadius = 0.003;
  const profile = new THREE.Shape();
  const hw = profileWidth / 2;
  const ht = profileThickness / 2;
  // Rounded rect centered at origin, in XY plane (will be swept along path)
  profile.moveTo(-hw + cornerRadius, -ht);
  profile.lineTo(hw - cornerRadius, -ht);
  profile.quadraticCurveTo(hw, -ht, hw, -ht + cornerRadius);
  profile.lineTo(hw, ht - cornerRadius);
  profile.quadraticCurveTo(hw, ht, hw - cornerRadius, ht);
  profile.lineTo(-hw + cornerRadius, ht);
  profile.quadraticCurveTo(-hw, ht, -hw, ht - cornerRadius);
  profile.lineTo(-hw, -ht + cornerRadius);
  profile.quadraticCurveTo(-hw, -ht, -hw + cornerRadius, -ht);

  // Manual sweep: sample path, create quads between profile rings
  const segments = 48;
  const profilePoints = profile.getPoints(16); // 16 points per profile edge
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const up = new THREE.Vector3(0, 1, 0);
  const tangents = [];
  const normalsPath = [];
  const binormals = [];

  // Compute Frenet frames along path
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const tangent = path.getTangent(t).clone().normalize();
    tangents.push(tangent);
  }
  // Parallel transport frame
  let normal = new THREE.Vector3(0, 0, 1).cross(tangents[0]).normalize();
  if (normal.lengthSq() < 0.001) normal.set(1, 0, 0);
  for (let i = 0; i <= segments; i++) {
    normalsPath.push(normal.clone());
    const binormal = new THREE.Vector3().crossVectors(tangents[i], normal).normalize();
    binormals.push(binormal);
    if (i < segments) {
      const nextTangent = tangents[i + 1];
      const nextNormal = normal.clone();
      const angle = Math.acos(Math.max(-1, Math.min(1, tangents[i].dot(nextTangent))));
      if (angle > 0.001) {
        const axis = new THREE.Vector3().crossVectors(tangents[i], nextTangent).normalize();
        nextNormal.applyAxisAngle(axis, angle);
      }
      normal.copy(nextNormal);
    }
  }

  // Build vertices
  const profileVerts = [];
  for (const pt of profilePoints) {
    profileVerts.push(new THREE.Vector3(pt.x, pt.y, 0)); // profile in XY
  }
  const profileCount = profileVerts.length;

  for (let i = 0; i <= segments; i++) {
    const center = path.getPoint(i / segments);
    const n = normalsPath[i];
    const b = binormals[i];
    for (let j = 0; j < profileCount; j++) {
      const pv = profileVerts[j];
      const vertex = center.clone().addScaledVector(n, pv.x).addScaledVector(b, pv.y);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / (profileCount - 1), i / segments);
    }
  }

  // Indices for quads
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < profileCount - 1; j++) {
      const a = i * profileCount + j;
      const b = i * profileCount + j + 1;
      const c = (i + 1) * profileCount + j;
      const d = (i + 1) * profileCount + j + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const flapGeometry = new THREE.BufferGeometry();
  flapGeometry.setIndex(indices);
  flapGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  flapGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  flapGeometry.computeVertexNormals();

  const flapMaterial = yarn('beige', 'bobble');
  const flapMesh = new THREE.Mesh(flapGeometry, flapMaterial);
  flapMesh.name = 'flapShell';
  group.add(flapMesh);

  // Bobbles: InstancedMesh on front face
  // Front face spans roughly y in [0.07, 0.005], x in [-0.11, 0.11], z ~ 0.04
  const bobbleRadius = 0.0055;
  const bobbleDepth = 0.0038; // squashed 0.7 depth
  const bobbleGeo = new THREE.SphereGeometry(bobbleRadius, 12, 8);
  // Squash Z
  const posAttr = bobbleGeo.getAttribute('position');
  for (let i = 0; i < posAttr.count; i++) {
    const z = posAttr.getZ(i);
    posAttr.setZ(i, z * (bobbleDepth / bobbleRadius));
  }
  bobbleGeo.computeVertexNormals();

  // Layout: 6 rows, y from 0.07 down to 0.005, pitch ~0.013
  // Columns: ~13-15 per row, pitch ~0.014, staggered
  const rows = 6;
  const rowPitch = 0.013;
  const colPitch = 0.014;
  const yStart = 0.07;
  const xCenter = 0;
  const zFront = 0.042; // on flap front surface

  const instances = [];
  // Deterministic pseudo-random for jitter
  function seededRandom(seed) {
    let x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }

  for (let r = 0; r < rows; r++) {
    const y = yStart - r * rowPitch;
    const cols = 14 - (r % 2); // alternate 14, 13
    const xOffset = (r % 2) * (colPitch / 2); // stagger
    const xStart = xCenter - ((cols - 1) * colPitch) / 2 - xOffset;
    for (let c = 0; c < cols; c++) {
      const x = xStart + c * colPitch;
      const seed = r * 100 + c;
      const rotX = (seededRandom(seed * 1.3) - 0.5) * 0.15;
      const rotY = (seededRandom(seed * 2.7) - 0.5) * 0.15;
      const rotZ = (seededRandom(seed * 4.1) - 0.5) * 0.15;
      const scale = 0.95 + seededRandom(seed * 5.3) * 0.1;
      instances.push({ x, y, z: zFront, rotX, rotY, rotZ, scale });
    }
  }

  const bobbleMesh = new THREE.InstancedMesh(bobbleGeo, flapMaterial, instances.length);
  bobbleMesh.name = 'bobbles';
  bobbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bobbleMesh.instanceColor = null;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    dummy.position.set(inst.x, inst.y, inst.z);
    dummy.rotation.set(inst.rotX, inst.rotY, inst.rotZ);
    dummy.scale.setScalar(inst.scale);
    dummy.updateMatrix();
    bobbleMesh.setMatrixAt(i, dummy.matrix);
  }
  bobbleMesh.instanceMatrix.needsUpdate = true;

  group.add(bobbleMesh);
  group.userData.rows = rows;

  return group;
}
