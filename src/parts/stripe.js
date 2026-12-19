export function buildStripe(THREE, { yarn }) {
  const group = new THREE.Group();
  group.name = 'stripe';

  // Black band: full flap width, height 0.012, centred at y=-0.001, z ~0.040
  const width = 0.224;
  const height = 0.012;
  const depth = 0.003; // slight thickness
  const yCenter = -0.001;
  const zFront = 0.040;

  // Rounded rectangle shape for the band
  const radius = 0.002; // slightly rounded corners
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  const extrudeSettings = {
    depth: depth,
    bevelEnabled: false,
  };

  const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geometry.translate(0, yCenter, zFront - depth / 2);

  const material = yarn('black', 'sc');
  const band = new THREE.Mesh(geometry, material);
  band.name = 'band';
  group.add(band);

  // Corded edge: twisted rope along bottom edge of flap (y ~ -0.008, z ~0.040)
  // Path from x=-0.112 to +0.112, wrapping slightly around side corners
  const cordRadius = 0.003;
  const numTubes = 3; // 2-3 helically twisted tubes

  // Create a path along the bottom edge with slight corner wrap
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.112, -0.008, 0.040),
    new THREE.Vector3(-0.110, -0.008, 0.040),
    new THREE.Vector3(0, -0.008, 0.040),
    new THREE.Vector3(0.110, -0.008, 0.040),
    new THREE.Vector3(0.112, -0.008, 0.040),
  ]);

  const cordMaterial = yarn('black', 'cord');
  const cordGroup = new THREE.Group();
  cordGroup.name = 'cordEdge';

  // Create 3 helically twisted tubes around the central path
  const tubeSegments = 120;
  const radialSegments = 8;

  for (let i = 0; i < numTubes; i++) {
    const phase = (i / numTubes) * Math.PI * 2;
    const helixRadius = cordRadius * 0.6; // tubes wind around each other

    // Custom geometry for helical tube
    const helixGeometry = new THREE.BufferGeometry();
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let s = 0; s <= tubeSegments; s++) {
      const t = s / tubeSegments;
      const center = path.getPoint(t);
      const tangent = path.getTangent(t);
      const normal = new THREE.Vector3(0, 1, 0).cross(tangent).normalize();
      const binormal = tangent.clone().cross(normal).normalize();

      for (let r = 0; r <= radialSegments; r++) {
        const theta = (r / radialSegments) * Math.PI * 2 + phase + t * Math.PI * 4; // 2 full twists
        const nx = Math.cos(theta);
        const ny = Math.sin(theta);
        const offset = normal.clone().multiplyScalar(nx * helixRadius).add(binormal.clone().multiplyScalar(ny * helixRadius));
        const vertex = center.clone().add(offset);
        positions.push(vertex.x, vertex.y, vertex.z);
        // Normalize the offset vector for the normal
        const n = offset.clone().normalize();
        normals.push(n.x, n.y, n.z);
        uvs.push(t, r / radialSegments);
      }
    }

    // Build indices
    for (let s = 0; s < tubeSegments; s++) {
      for (let r = 0; r < radialSegments; r++) {
        const a = s * (radialSegments + 1) + r;
        const b = s * (radialSegments + 1) + r + 1;
        const c = (s + 1) * (radialSegments + 1) + r;
        const d = (s + 1) * (radialSegments + 1) + r + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    helixGeometry.setIndex(indices);
    helixGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    helixGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    helixGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

    const tube = new THREE.Mesh(helixGeometry, cordMaterial);
    tube.name = `cordTube${i}`;
    cordGroup.add(tube);
  }

  group.add(cordGroup);

  return group;
}
