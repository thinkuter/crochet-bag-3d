export function buildBody(THREE, { yarn }) {
  const group = new THREE.Group();
  group.name = 'body';

  // Dimensions
  const W = 0.22;   // width (x)
  const H = 0.16;   // height (y)
  const D = 0.07;   // depth (z)
  const R = 0.008;  // corner radius
  const BEVEL = 0.002;

  // Rounded rectangle shape in XY plane (X=width, Y=depth)
  const shape = new THREE.Shape();
  const hw = W / 2, hd = D / 2;
  shape.moveTo(-hw + R, -hd);
  shape.lineTo(hw - R, -hd);
  shape.absarc(hw - R, -hd + R, R, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hd - R);
  shape.absarc(hw - R, hd - R, R, 0, Math.PI / 2, false);
  shape.lineTo(-hw + R, hd);
  shape.absarc(-hw + R, hd - R, R, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hd + R);
  shape.absarc(-hw + R, -hd + R, R, Math.PI, -Math.PI / 2, false);

  // Extrude along Z, then rotate to Y-up
  const extrudeSettings = {
    depth: H,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 2,
    steps: 1
  };
  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.rotateX(-Math.PI / 2); // Z -> Y

  // Center and scale to exact bbox
  geom.computeBoundingBox();
  const box = geom.boundingBox;
  const size = new THREE.Vector3();
  box.getSize(size);
  const center = new THREE.Vector3();
  box.getCenter(center);

  // Scale to exact dimensions
  const scaleX = W / size.x;
  const scaleY = H / size.y;
  const scaleZ = D / size.z;
  geom.scale(scaleX, scaleY, scaleZ);

  // Recompute bbox after scale
  geom.computeBoundingBox();
  box.getCenter(center);
  geom.translate(-center.x, -center.y, -center.z);

  // Remap UVs per face using final vertex positions
  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const uv = geom.attributes.uv;
  const uvArr = uv.array;
  const halfW = W / 2, halfH = H / 2, halfD = D / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    let u = 0, v = 0;
    if (nz > 0.7) { // front
      u = (x + halfW) / W;
      v = (y + halfH) / H;
    } else if (nz < -0.7) { // back
      u = (halfW - x) / W; // mirror so texture flows same direction
      v = (y + halfH) / H;
    } else if (nx > 0.7) { // right gusset
      u = (z + halfD) / D;
      v = (y + halfH) / H;
    } else if (nx < -0.7) { // left gusset
      u = (halfD - z) / D;
      v = (y + halfH) / H;
    } else if (ny < -0.7) { // bottom
      u = (x + halfW) / W;
      v = (z + halfD) / D;
    } else { // bevel faces - project to nearest axis
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      if (az >= ax && az >= ay) {
        u = (x + halfW) / W;
        v = (y + halfH) / H;
      } else if (ax >= ay) {
        u = (z + halfD) / D;
        v = (y + halfH) / H;
      } else {
        u = (x + halfW) / W;
        v = (z + halfD) / D;
      }
    }
    uvArr[i * 2] = Math.max(0, Math.min(1, u));
    uvArr[i * 2 + 1] = Math.max(0, Math.min(1, v));
  }
  uv.needsUpdate = true;

  // Main body mesh (5 faces: front, back, left, right, bottom)
  const mat = yarn('beige', 'sc');
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Gusset seams: 4 vertical tubes at corners
  const seamMat = yarn('beige', 'cord');
  const seamRadius = 0.001;
  const corners = [
    [-halfW, -halfD], // front-left
    [halfW, -halfD],  // front-right
    [-halfW, halfD],  // back-left
    [halfW, halfD]    // back-right
  ];
  for (const [cx, cz] of corners) {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(cx, -halfH, cz),
      new THREE.Vector3(cx, halfH, cz)
    );
    const tubeGeom = new THREE.TubeGeometry(curve, 16, seamRadius, 4, false);
    const tube = new THREE.Mesh(tubeGeom, seamMat);
    tube.castShadow = true;
    tube.receiveShadow = true;
    group.add(tube);
  }

  return group;
}
