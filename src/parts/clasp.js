export function buildClasp(THREE, { gold }) {
  const group = new THREE.Group();
  group.name = 'clasp';

  // Overall center y ~ -0.012
  const centerY = -0.012;

  // Back plate: rounded rect 0.024 x 0.016, thickness 0.002, at z ~ 0.037
  const plateW = 0.024;
  const plateH = 0.016;
  const plateThick = 0.002;
  const plateZ = 0.037;
  const bevelRadius = 0.0015;

  const plateShape = new THREE.Shape();
  const r = bevelRadius;
  const hw = plateW / 2;
  const hh = plateH / 2;
  plateShape.moveTo(-hw + r, -hh);
  plateShape.lineTo(hw - r, -hh);
  plateShape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  plateShape.lineTo(hw, hh - r);
  plateShape.quadraticCurveTo(hw, hh, hw - r, hh);
  plateShape.lineTo(-hw + r, hh);
  plateShape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  plateShape.lineTo(-hw, -hh + r);
  plateShape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const extrudeSettings = {
    depth: plateThick,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0004,
    bevelOffset: 0,
    bevelSegments: 4
  };

  const plateGeom = new THREE.ExtrudeGeometry(plateShape, extrudeSettings);
  plateGeom.translate(0, 0, -plateThick / 2);
  const backPlate = new THREE.Mesh(plateGeom, gold);
  backPlate.position.set(0, centerY, plateZ);
  backPlate.name = 'backPlate';
  group.add(backPlate);

  // 4 tiny screw heads at plate corners
  const screwRad = 0.001;
  const screwH = 0.0008;
  const screwGeom = new THREE.CylinderGeometry(screwRad, screwRad, screwH, 12);
  const screwOffsetX = hw - 0.003;
  const screwOffsetY = hh - 0.003;
  const screwPositions = [
    [-screwOffsetX, -screwOffsetY],
    [screwOffsetX, -screwOffsetY],
    [-screwOffsetX, screwOffsetY],
    [screwOffsetX, screwOffsetY]
  ];
  screwPositions.forEach(([sx, sy]) => {
    const screw = new THREE.Mesh(screwGeom, gold);
    screw.position.set(sx, centerY + sy, plateZ + plateThick / 2 + screwH / 2);
    screw.name = 'screw';
    group.add(screw);
  });

  // Raised oval button/tongue: 0.010 x 0.007, height 0.004, centered on back plate
  const btnW = 0.010;
  const btnH = 0.007;
  const btnHeight = 0.004;
  const btnShape = new THREE.Shape();
  const btnR = btnH / 2;
  const btnHW = btnW / 2;
  btnShape.moveTo(-btnHW + btnR, -btnR);
  btnShape.lineTo(btnHW - btnR, -btnR);
  btnShape.quadraticCurveTo(btnHW, -btnR, btnHW, 0);
  btnShape.quadraticCurveTo(btnHW, btnR, btnHW - btnR, btnR);
  btnShape.lineTo(-btnHW + btnR, btnR);
  btnShape.quadraticCurveTo(-btnHW, btnR, -btnHW, 0);
  btnShape.quadraticCurveTo(-btnHW, -btnR, -btnHW + btnR, -btnR);

  const btnExtrude = {
    depth: btnHeight,
    bevelEnabled: true,
    bevelThickness: 0.0006,
    bevelSize: 0.0005,
    bevelOffset: 0,
    bevelSegments: 6
  };
  const btnGeom = new THREE.ExtrudeGeometry(btnShape, btnExtrude);
  btnGeom.translate(0, 0, -btnHeight / 2);
  const button = new THREE.Mesh(btnGeom, gold);
  button.position.set(0, centerY, plateZ + plateThick / 2 + btnHeight / 2);
  button.name = 'button';
  group.add(button);

  // Flap-side upper plate: 0.022 x 0.008, with rectangular slot ring above at y ~ -0.004
  const upperW = 0.022;
  const upperH = 0.008;
  const upperThick = 0.002;
  const upperZ = plateZ + plateThick + 0.001; // slightly in front of back plate
  const upperShape = new THREE.Shape();
  const uR = 0.001;
  const uHW = upperW / 2;
  const uHH = upperH / 2;
  upperShape.moveTo(-uHW + uR, -uHH);
  upperShape.lineTo(uHW - uR, -uHH);
  upperShape.quadraticCurveTo(uHW, -uHH, uHW, -uHH + uR);
  upperShape.lineTo(uHW, uHH - uR);
  upperShape.quadraticCurveTo(uHW, uHH, uHW - uR, uHH);
  upperShape.lineTo(-uHW + uR, uHH);
  upperShape.quadraticCurveTo(-uHW, uHH, -uHW, uHH - uR);
  upperShape.lineTo(-uHW, -uHH + uR);
  upperShape.quadraticCurveTo(-uHW, -uHH, -uHW + uR, -uHH);

  const upperExtrude = {
    depth: upperThick,
    bevelEnabled: true,
    bevelThickness: 0.0004,
    bevelSize: 0.0003,
    bevelOffset: 0,
    bevelSegments: 4
  };
  const upperGeom = new THREE.ExtrudeGeometry(upperShape, upperExtrude);
  upperGeom.translate(0, 0, -upperThick / 2);
  const upperPlate = new THREE.Mesh(upperGeom, gold);
  upperPlate.position.set(0, centerY, upperZ);
  upperPlate.name = 'upperPlate';
  group.add(upperPlate);

  // Rectangular slot ring above upper plate at y ~ -0.004 (relative to centerY)
  const slotY = centerY - 0.004;
  const ringW = 0.018;
  const ringH = 0.006;
  const ringThick = 0.0015;
  const ringZ = upperZ + upperThick / 2 + ringThick / 2 + 0.0005;

  // Outer shape
  const outerShape = new THREE.Shape();
  const oR = 0.001;
  const oHW = ringW / 2;
  const oHH = ringH / 2;
  outerShape.moveTo(-oHW + oR, -oHH);
  outerShape.lineTo(oHW - oR, -oHH);
  outerShape.quadraticCurveTo(oHW, -oHH, oHW, -oHH + oR);
  outerShape.lineTo(oHW, oHH - oR);
  outerShape.quadraticCurveTo(oHW, oHH, oHW - oR, oHH);
  outerShape.lineTo(-oHW + oR, oHH);
  outerShape.quadraticCurveTo(-oHW, oHH, -oHW, oHH - oR);
  outerShape.lineTo(-oHW, -oHH + oR);
  outerShape.quadraticCurveTo(-oHW, -oHH, -oHW + oR, -oHH);

  // Inner hole (slot)
  const slotW = 0.012;
  const slotH = 0.003;
  const sHW = slotW / 2;
  const sHH = slotH / 2;
  const holePath = new THREE.Path();
  holePath.moveTo(-sHW, -sHH);
  holePath.lineTo(sHW, -sHH);
  holePath.lineTo(sHW, sHH);
  holePath.lineTo(-sHW, sHH);
  holePath.closePath();
  outerShape.holes.push(holePath);

  const ringExtrude = {
    depth: ringThick,
    bevelEnabled: true,
    bevelThickness: 0.0003,
    bevelSize: 0.0002,
    bevelOffset: 0,
    bevelSegments: 3
  };
  const ringGeom = new THREE.ExtrudeGeometry(outerShape, ringExtrude);
  ringGeom.translate(0, 0, -ringThick / 2);
  const slotRing = new THREE.Mesh(ringGeom, gold);
  slotRing.position.set(0, slotY, ringZ);
  slotRing.name = 'slotRing';
  group.add(slotRing);

  return group;
}
