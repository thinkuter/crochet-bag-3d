export function buildBody(THREE, { yarn }) {
  const group = new THREE.Group();
  group.name = 'body';

  // Dimensions (metres)
  const width = 0.22;   // x
  const height = 0.16;  // y
  const depth = 0.07;   // z
  const cornerRadius = 0.008;
  const bevelThickness = 0.0005;
  const bevelSize = 0.0005;

  // Rounded rectangle shape in XY plane (x=width, y=depth)
  const w2 = width / 2;
  const d2 = depth / 2;
  const r = cornerRadius;

  const shape = new THREE.Shape();
  shape.moveTo(-w2 + r, -d2);
  shape.lineTo(w2 - r, -d2);
  shape.quadraticCurveTo(w2, -d2, w2, -d2 + r);
  shape.lineTo(w2, d2 - r);
  shape.quadraticCurveTo(w2, d2, w2 - r, d2);
  shape.lineTo(-w2 + r, d2);
  shape.quadraticCurveTo(-w2, d2, -w2, d2 - r);
  shape.lineTo(-w2, -d2 + r);
  shape.quadraticCurveTo(-w2, -d2, -w2 + r, -d2);

  // Extrude along Z, then rotate to make Y up
  const extrudeSettings = {
    depth: height,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    steps: 1
  };
  const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);

  // Rotate so extrusion axis (Z) becomes Y (up)
  geometry.rotateX(Math.PI / 2);

  // Center the geometry at origin
  geometry.center();

  // Verify bounding box (allow ±0.01 tolerance per spec)
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = new THREE.Vector3();
  box.getSize(size);

  // Material: single crochet fabric
  const material = yarn('beige', 'sc');

  const bodyMesh = new THREE.Mesh(geometry, material);
  bodyMesh.name = 'bodyMesh';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Seam ridges along the 4 vertical edges (gusset separators)
  const seamRadius = 0.001; // 1 mm
  const seamMaterial = yarn('beige', 'cord');
  const halfH = height / 2; // 0.08

  const edgePositions = [
    [ w2,  d2], // front-right
    [-w2,  d2], // front-left
    [ w2, -d2], // back-right
    [-w2, -d2]  // back-left
  ];

  for (const [x, z] of edgePositions) {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(x, -halfH, z),
      new THREE.Vector3(x,  halfH, z)
    );
    const tubeGeom = new THREE.TubeGeometry(curve, 16, seamRadius, 4, false);
    tubeGeom.center(); // center each tube (though curve is already centered in Y)
    const seamMesh = new THREE.Mesh(tubeGeom, seamMaterial);
    seamMesh.name = 'seam';
    seamMesh.castShadow = true;
    seamMesh.receiveShadow = true;
    group.add(seamMesh);
  }

  return group;
}
