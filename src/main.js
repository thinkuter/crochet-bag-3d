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

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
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
const hdrUrl = new URLSearchParams(window.location.search).get('hdr');
setupLighting(THREE, renderer, scene, { hdrUrl: hdrUrl || null }).then(({ dispose }) => {
  lightingDispose = dispose;
}).catch(err => {
  console.error('Lighting setup failed:', err);
});

const beats = [
  { id: 'fibre', headline: 'Glossy cord.', camera: { position: new THREE.Vector3(0, -0.008, 0.065), target: new THREE.Vector3(0, -0.008, 0.035) } },
  { id: 'bobbles', headline: 'Bobbles.', camera: { position: new THREE.Vector3(0, 0.02, 0.2), target: new THREE.Vector3(0, 0.02, 0.035) } },
  { id: 'clasp', headline: 'Gold clasp.', camera: { position: new THREE.Vector3(0, -0.012, 0.12), target: new THREE.Vector3(0, -0.012, 0.045) } },
  { id: 'hero', headline: 'Crossbody.', camera: { position: new THREE.Vector3(0.4, 0.15, 0.4), target: new THREE.Vector3(0, 0.02, 0) } }
];

let currentBeat = 0;
let animating = false;
let firstFrame = true;
let frameTimes = [];
let lastTime = performance.now();
let lowFpsStart = 0;
let pixelRatioDropped = false;

function updateBeatUI(index) {
  headline.textContent = beats[index].headline;
  beatDots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function tweenCamera(toPos, toTarget, duration = 700) {
  return new Promise(resolve => {
    const fromPos = camera.position.clone();
    const fromTarget = new THREE.Vector3();
    camera.getWorldDirection(fromTarget);
    fromTarget.multiplyScalar(0.1).add(camera.position);
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(t);
      camera.position.lerpVectors(fromPos, toPos, eased);
      const target = new THREE.Vector3().lerpVectors(fromTarget, toTarget, eased);
      camera.lookAt(target);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        camera.position.copy(toPos);
        camera.lookAt(toTarget);
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

async function goBeat(index) {
  if (animating || index < 0 || index >= beats.length) return;
  animating = true;
  currentBeat = index;
  updateBeatUI(index);
  const beat = beats[index];
  await tweenCamera(beat.camera.position, beat.camera.target);
  animating = false;
}

window.__story = {
  beats: beats.map(b => b.id),
  go: goBeat
};

window.__fps = () => {
  if (frameTimes.length === 0) return 0;
  const sum = frameTimes.reduce((a, b) => a + b, 0);
  return Math.round(1000 / (sum / frameTimes.length));
};

let rafId = 0;
function animate(time) {
  rafId = requestAnimationFrame(animate);
  const dt = time - lastTime;
  lastTime = time;
  frameTimes.push(dt);
  if (frameTimes.length > 120) frameTimes.shift();

  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
  }

  const fps = window.__fps();
  if (fps < 50 && !pixelRatioDropped) {
    lowFpsStart = lowFpsStart || time;
    if (time - lowFpsStart > 2000) {
      renderer.setPixelRatio(1);
      pixelRatioDropped = true;
    }
  } else if (fps >= 50) {
    lowFpsStart = 0;
  }

  if (currentBeat === 1 && bobblesMesh) {
    const t = (time * 0.001) % 4;
    const row = Math.floor(t / 0.6);
    const progress = (t % 0.6) / 0.6;
    const count = bobblesMesh.count;
    const rows = 6;
    const perRow = Math.ceil(count / rows);
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / perRow);
      const local = i % perRow;
      let scale = 0;
      if (r < row) scale = 1;
      else if (r === row) scale = progress;
      const matrix = new THREE.Matrix4();
      bobblesMesh.getMatrixAt(i, matrix);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      matrix.decompose(pos, quat, scl);
      scl.setScalar(scale);
      matrix.compose(pos, quat, scl);
      bobblesMesh.setMatrixAt(i, matrix);
    }
    bobblesMesh.instanceMatrix.needsUpdate = true;
  }

  if (currentBeat === 3) {
    const t = time * 0.00015;
    const radius = 0.6;
    camera.position.x = Math.sin(t) * radius;
    camera.position.z = Math.cos(t) * radius;
    camera.position.y = 0.15 + Math.sin(t * 0.7) * 0.05;
    camera.lookAt(0, 0.02, 0);
  }

  renderer.render(scene, camera);
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

let touchStartY = 0;
function onTouchStart(e) { touchStartY = e.touches[0].clientY; }
function onTouchEnd(e) {
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (dy < -30 && currentBeat < beats.length - 1) goBeat(currentBeat + 1);
  else if (dy > 30 && currentBeat > 0) goBeat(currentBeat - 1);
}
window.addEventListener('touchstart', onTouchStart, { passive: true });
window.addEventListener('touchend', onTouchEnd, { passive: true });

let wheelAccum = 0;
function onWheel(e) {
  wheelAccum += e.deltaY;
  if (Math.abs(wheelAccum) > 50) {
    if (wheelAccum > 0 && currentBeat < beats.length - 1) goBeat(currentBeat + 1);
    else if (wheelAccum < 0 && currentBeat > 0) goBeat(currentBeat - 1);
    wheelAccum = 0;
  }
}
window.addEventListener('wheel', onWheel, { passive: true });

goBeat(0);
animate(performance.now());
