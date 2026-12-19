import * as THREE from 'three';
import { YARN, createYarnMaterial } from './parts/yarn-material.js';
import { buildBody } from './parts/body.js';
import { buildFlap } from './parts/flap.js';
import { buildStripe } from './parts/stripe.js';
import { buildClasp } from './parts/clasp.js';
import { buildChain } from './parts/chain.js';
import { buildTassel } from './parts/tassel.js';
import { setupLighting } from './parts/lighting.js';

const canvas = document.getElementById('canvas');
const headline = document.getElementById('headline');
const beatDots = document.querySelectorAll('.beat-dot');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.001, 10);
camera.position.set(0, 0.1, 0.6);

const gold = new THREE.MeshPhysicalMaterial({
  color: 0xD4A64A,
  metalness: 1,
  roughness: 0.28,
  clearcoat: 0.3,
  clearcoatRoughness: 0.2
});

const yarnCache = new Map();
const yarn = (color = 'beige', kind = 'sc') => {
  const key = color + ':' + kind;
  if (!yarnCache.has(key)) {
    yarnCache.set(key, createYarnMaterial(THREE, { color, kind }));
  }
  return yarnCache.get(key);
};

const bag = new THREE.Group();
bag.name = 'bag';

let flapGroup, bobblesMesh, stripeGroup, claspGroup, chainGroup, tasselGroup;

try {
  const bodyGroup = buildBody(THREE, { yarn });
  bodyGroup.name = 'body';
  bag.add(bodyGroup);

  flapGroup = buildFlap(THREE, { yarn });
  bag.add(flapGroup);
  bobblesMesh = flapGroup.getObjectByName('bobbles');

  stripeGroup = buildStripe(THREE, { yarn });
  bag.add(stripeGroup);

  claspGroup = buildClasp(THREE, { gold });
  bag.add(claspGroup);

  chainGroup = buildChain(THREE, { gold });
  bag.add(chainGroup);

  tasselGroup = buildTassel(THREE, { yarn, gold });
  bag.add(tasselGroup);

  scene.add(bag);
} catch (e) {
  console.error('Failed to build bag:', e);
}

let lightingDispose = () => {};
const hdrUrl = new URLSearchParams(window.location.search).get('hdr') || null;
setupLighting(THREE, renderer, scene, { hdrUrl }).then(({ dispose }) => {
  lightingDispose = dispose;
}).catch(() => {});

const beatConfigs = [
  { name: 'fibre', headline: 'Glossy cord.', cameraPos: new THREE.Vector3(0, 0.02, 0.065), target: new THREE.Vector3(0, 0.02, 0.035), duration: 700 },
  { name: 'bobbles', headline: 'Bobbles.', cameraPos: new THREE.Vector3(0, 0.02, 0.2), target: new THREE.Vector3(0, 0.02, 0.035), duration: 700 },
  { name: 'clasp', headline: 'Gold clasp.', cameraPos: new THREE.Vector3(0, -0.012, 0.12), target: new THREE.Vector3(0, -0.012, 0.045), duration: 700 },
  { name: 'hero', headline: 'Crossbody.', cameraPos: new THREE.Vector3(0.4, 0.15, 0.4), target: new THREE.Vector3(0, 0, 0), duration: 700 }
];

let currentBeat = 0;
let isTransitioning = false;
let firstFrame = true;
let frameTimes = [];
let lastTime = performance.now();
let lowFpsStart = 0;
let pixelRatioDropped = false;

function updateHeadline(text) {
  headline.textContent = text;
  beatDots.forEach((dot, i) => dot.classList.toggle('active', i === currentBeat));
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateCamera(toPos, toTarget, duration) {
  return new Promise(resolve => {
    const fromPos = camera.position.clone();
    const fromTarget = new THREE.Vector3().copy(camera.getWorldDirection(new THREE.Vector3())).multiplyScalar(0.1).add(camera.position);
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(t);
      camera.position.lerpVectors(fromPos, toPos, eased);
      const target = new THREE.Vector3().lerpVectors(fromTarget, toTarget, eased);
      camera.lookAt(target);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

async function goBeat(index) {
  if (isTransitioning || index < 0 || index >= beatConfigs.length) return;
  isTransitioning = true;
  currentBeat = index;
  updateHeadline(beatConfigs[index].headline);
  await animateCamera(beatConfigs[index].cameraPos, beatConfigs[index].target, beatConfigs[index].duration);
  isTransitioning = false;
}

window.__story = {
  beats: ['fibre', 'bobbles', 'clasp', 'hero'],
  go: goBeat
};

window.__fps = () => {
  if (frameTimes.length === 0) return 0;
  const sum = frameTimes.reduce((a, b) => a + b, 0);
  return Math.round(1000 / (sum / frameTimes.length));
};

let heroOrbitAngle = 0;
function render() {
  const now = performance.now();
  const dt = now - lastTime;
  lastTime = now;
  frameTimes.push(dt);
  if (frameTimes.length > 120) frameTimes.shift();

  if (currentBeat === 3) {
    heroOrbitAngle += 0.0003 * dt;
    const r = 0.6;
    camera.position.x = Math.sin(heroOrbitAngle) * r;
    camera.position.z = Math.cos(heroOrbitAngle) * r;
    camera.position.y = 0.15;
    camera.lookAt(0, 0, 0);
  }

  if (bobblesMesh && currentBeat === 1) {
    const time = now * 0.001;
    const count = bobblesMesh.count;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      bobblesMesh.getMatrixAt(i, dummy.matrix);
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
      const row = Math.floor(i / 10);
      const delay = row * 0.12;
      const s = Math.min(1, Math.max(0, (time - delay) * 5));
      dummy.scale.setScalar(easeInOutCubic(s));
      dummy.updateMatrix();
      bobblesMesh.setMatrixAt(i, dummy.matrix);
    }
    bobblesMesh.instanceMatrix.needsUpdate = true;
  }

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
    goBeat(0);
  }

  const fps = window.__fps();
  if (!pixelRatioDropped && fps > 0 && fps < 50) {
    if (lowFpsStart === 0) lowFpsStart = now;
    else if (now - lowFpsStart > 2000) {
      renderer.setPixelRatio(1);
      pixelRatioDropped = true;
    }
  } else if (fps >= 50) {
    lowFpsStart = 0;
  }

  requestAnimationFrame(render);
}

requestAnimationFrame(render);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTap = 0;
window.addEventListener('click', (e) => {
  const now = performance.now();
  if (now - lastTap < 300) return;
  lastTap = now;
  if (currentBeat < beatConfigs.length - 1) goBeat(currentBeat + 1);
});

window.addEventListener('wheel', (e) => {
  if (e.deltaY > 0 && currentBeat < beatConfigs.length - 1) goBeat(currentBeat + 1);
  else if (e.deltaY < 0 && currentBeat > 0) goBeat(currentBeat - 1);
}, { passive: true });
