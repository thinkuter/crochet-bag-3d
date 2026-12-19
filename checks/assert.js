// Contract checks for each part (written by the planner/checker).
import { yarnStub } from './stubs/yarn-stub.js';
const R = (THREE, o) => { const b = new THREE.Box3().setFromObject(o); const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return { b, s, c }; };
const inR = (v, lo, hi) => v >= lo && v <= hi;
const f3 = (v) => [v.x, v.y, v.z].map(n => +n.toFixed(4)).join(',');
function find(o, name) { let r = null; o.traverse(x => { if (!r && x.name === name) r = x; }); return r; }
function meshes(o) { const a = []; o.traverse(x => { if (x.isMesh) a.push(x); }); return a; }
export async function runAssert(part, THREE, mod, { scene, renderer, msgs }) {
  const T = (ok, m) => msgs.push((ok ? 'ok ' : 'FAIL ') + m);
  const yarn = (c = 'beige', k = 'sc') => yarnStub(THREE, c, k);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xD4A64A, metalness: 1, roughness: 0.28 });
  const need = (fn) => { T(typeof mod[fn] === 'function', 'export ' + fn); if (typeof mod[fn] !== 'function') throw new Error('missing export ' + fn); };
  if (part === 'yarn') {
    need('createYarnMaterial'); T(mod.YARN && /^#cfbc9c$/i.test(mod.YARN.beige) && /^#161616$/i.test(mod.YARN.black), 'YARN colours');
    const g = new THREE.Group(); let x = -0.06;
    for (const color of ['beige', 'black']) for (const kind of ['sc', 'bobble', 'cord']) {
      const m = mod.createYarnMaterial(THREE, { color, kind });
      T(m && m.isMeshPhysicalMaterial, `${color}/${kind} is MeshPhysicalMaterial`);
      T(!!m.normalMap, `${color}/${kind} has normalMap`); T((m.sheen || 0) > 0, `${color}/${kind} sheen > 0`);
      const want = new THREE.Color(color === 'beige' ? '#CFBC9C' : '#161616');
      T(Math.abs(m.color.r - want.r) + Math.abs(m.color.g - want.g) + Math.abs(m.color.b - want.b) < 0.25, `${color}/${kind} colour close to ${color}`);
      const me = new THREE.Mesh(new THREE.TorusKnotGeometry(0.012, 0.004, 64, 12), m); me.position.set(x, color === 'beige' ? 0.02 : -0.02, 0); x += 0.04; if (x > 0.07) x = -0.06; g.add(me);
    }
    return g;
  }
  if (part === 'flap') {
    need('buildFlap'); const g = mod.buildFlap(THREE, { yarn }); T(g.name === 'flap', 'name flap');
    const bo = find(g, 'bobbles'); T(bo && bo.isInstancedMesh, 'bobbles InstancedMesh'); if (bo) T(inR(bo.count, 50, 120), 'bobble count 50-120: ' + bo.count);
    const { b } = R(THREE, g); T(b.min.x >= -0.125 && b.max.x <= 0.125, 'x within +-0.125: ' + f3(b.min) + ' / ' + f3(b.max));
    T(inR(b.max.y, 0.075, 0.1), 'top y 0.075-0.1: ' + b.max.y.toFixed(4)); T(inR(b.min.y, -0.025, 0.005), 'front edge y -0.025..0.005: ' + b.min.y.toFixed(4)); T(inR(b.max.z, 0.03, 0.065), 'front z 0.03-0.065: ' + b.max.z.toFixed(4));
    return g;
  }
  if (part === 'stripe') {
    need('buildStripe'); const g = mod.buildStripe(THREE, { yarn }); T(g.name === 'stripe', 'name stripe'); T(!!find(g, 'cordEdge'), 'cordEdge child');
    const { s, c, b } = R(THREE, g); T(inR(s.x, 0.205, 0.245), 'x span 0.205-0.245: ' + s.x.toFixed(4)); T(s.y <= 0.035, 'y span <= 0.035: ' + s.y.toFixed(4));
    T(inR(c.y, -0.02, 0.015), 'centre y -0.02..0.015: ' + c.y.toFixed(4)); T(inR(b.max.z, 0.032, 0.065), 'front z 0.032-0.065: ' + b.max.z.toFixed(4));
    T(meshes(g).some(m => (m.material.color ? m.material.color.r + m.material.color.g + m.material.color.b : 3) < 0.45), 'has a black mesh');
    return g;
  }
  if (part === 'body') {
    need('buildBody'); const g = mod.buildBody(THREE, { yarn }); T(g.name === 'body', 'name body'); T(meshes(g).length >= 1, 'has meshes');
    const { s, c } = R(THREE, g); T(inR(s.x, 0.205, 0.24), 'x span: ' + s.x.toFixed(4)); T(inR(s.y, 0.145, 0.18), 'y span: ' + s.y.toFixed(4)); T(inR(s.z, 0.06, 0.09), 'z span: ' + s.z.toFixed(4));
    T(c.length() < 0.02, 'centred at origin: ' + f3(c));
    return g;
  }
  if (part === 'clasp') {
    need('buildClasp'); const g = mod.buildClasp(THREE, { gold }); T(g.name === 'clasp', 'name clasp');
    const { s, c, b } = R(THREE, g); T(inR(s.x, 0.015, 0.04), 'x span 0.015-0.04: ' + s.x.toFixed(4)); T(Math.abs(c.x) < 0.006, 'centred x: ' + c.x.toFixed(4));
    T(inR(c.y, -0.035, 0.012), 'centre y: ' + c.y.toFixed(4)); T(inR(b.max.z, 0.035, 0.07), 'front z: ' + b.max.z.toFixed(4)); T(meshes(g).some(m => m.material === gold), 'uses gold material');
    return g;
  }
  if (part === 'chain') {
    need('buildChain'); const g = mod.buildChain(THREE, { gold }); T(g.name === 'chain', 'name chain');
    const L = find(g, 'ringL'), Rr = find(g, 'ringR'); T(!!L && !!Rr, 'ringL and ringR');
    if (L && Rr) { const pl = new THREE.Vector3(), pr = new THREE.Vector3(); g.updateMatrixWorld(true); R(THREE, L).c && pl.copy(R(THREE, L).c); pr.copy(R(THREE, Rr).c);
      T(inR(pl.x, -0.125, -0.1) && inR(pr.x, 0.1, 0.125), 'rings at x -+0.112: ' + pl.x.toFixed(3) + ' ' + pr.x.toFixed(3)); T(inR(pl.y, 0.05, 0.09) && inR(pr.y, 0.05, 0.09), 'rings y ~0.07'); }
    const li = find(g, 'links'); T(li && li.isInstancedMesh, 'links InstancedMesh'); if (li) T(li.count >= 60, 'links >= 60: ' + li.count);
    const { b } = R(THREE, g); T(inR(b.max.y, 0.33, 0.62), 'chain top y 0.33-0.62: ' + b.max.y.toFixed(3));
    T(meshes(g).every(m => m.material === gold), 'all gold');
    return g;
  }
  if (part === 'tassel') {
    need('buildTassel'); const g = mod.buildTassel(THREE, { yarn, gold }); T(g.name === 'tassel', 'name tassel');
    const st = find(g, 'strands'); T(st && st.isInstancedMesh, 'strands InstancedMesh'); if (st) T(st.count >= 40, 'strands >= 40: ' + st.count);
    const { b, c, s } = R(THREE, g); T(inR(c.x, -0.13, -0.095), 'hangs at left ring x: ' + c.x.toFixed(4)); T(inR(b.max.y, 0.04, 0.085), 'top y: ' + b.max.y.toFixed(4)); T(inR(s.y, 0.05, 0.1), 'length 0.05-0.1: ' + s.y.toFixed(4));
    T(meshes(g).some(m => m.material === gold), 'gold cap');
    return g;
  }
  if (part === 'lighting') {
    need('setupLighting'); const h = await mod.setupLighting(THREE, renderer, scene, { hdrUrl: null });
    T(h && typeof h.dispose === 'function', 'returns dispose'); T(!!scene.environment, 'scene.environment set'); T(renderer.toneMapping !== THREE.NoToneMapping, 'tone mapping on');
    T(!scene.background || (scene.background.isColor && scene.background.getHex() === 0), 'background black');
    let lights = 0; scene.traverse(o => { if (o.isLight) lights++; }); T(lights >= 3, 'key + rim lights added');
    return new THREE.Mesh(new THREE.SphereGeometry(0.05, 48, 24), new THREE.MeshPhysicalMaterial({ color: 0xD4A64A, metalness: 1, roughness: 0.2 }));
  }
  T(false, 'unknown part ' + part);
}
