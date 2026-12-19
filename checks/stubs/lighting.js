import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export async function setupLighting(THREE, renderer, scene) { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const k = new THREE.DirectionalLight(0xffffff, 2); k.position.set(1, 2, 2); const r = new THREE.DirectionalLight(0xffffff, 1); r.position.set(-2, 1, -2); scene.add(k, r); return { dispose() { pm.dispose(); } }; }
