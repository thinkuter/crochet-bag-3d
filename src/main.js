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
const headlineEl = document.getElementById('headline');
const panelTextEl = document.getElementById('panelText');
const beatDots = document.querySelectorAll('.beat-dot');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.001, 10);
camera.position.set(0, 0.1, 0.6);

const goldMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xD4A64A,
  metalness: 1,
  roughness: 0.28,
  clearcoat: 0.3,
  clearcoatRoughness: 0.2
});

const yarn = {
  beige: (kind = 'sc') => createYarnMaterial(THREE, { color: 'beige', kind }),
  black: (kind = 'sc') => createYarnMaterial(THREE, { color: 'black', kind })
};

const bodyGroup = buildBody(THREE, { yarn });
bodyGroup.name = 'body';
scene.add(bodyGroup);

const flapGroup = buildFlap(THREE, { yarn });
flapGroup.name = 'flap';
scene.add(flapGroup);

const stripeGroup = buildStripe(THREE, { yarn });
stripeGroup.name = 'stripe';
scene.add(stripeGroup);

const claspGroup = buildClasp(THREE, { gold: goldMaterial });
claspGroup.name = 'clasp';
scene.add(claspGroup);

const chainGroup = buildChain(THREE, { gold: goldMaterial });
chainGroup.name = 'chain';
scene.add(chainGroup);

const tasselGroup = buildTassel(THREE, { yarn, gold: goldMaterial });
tasselGroup.name = 'tassel';
scene.add(tasselGroup);

let lightingDispose = null;
const hdrUrl = new URLSearchParams(window.location.search).get('hdr') || null;
setupLighting(THREE, renderer, scene, { hdrUrl }).then(dispose => {
  lightingDispose = dispose;
}).catch(() => {
  setupLighting(THREE, renderer, scene, { hdrUrl: null }).then(dispose => {
    lightingDispose = dispose;
  });
});

const beatHeadlines = [
  'Glossy cord.',
  'Bobbles.',
  'Gold clasp.',
  'Crossbody.'
];

const beatCameraTargets = [
  { position: new THREE.Vector3(0, -0.008, 0.065), target: new THREE.Vector3(0, -0.008, 0.035) },
  { position: new THREE.Vector3(0, 0.02, 0.2), target: new THREE.Vector3(0, 0.02, 0.035) },
  { position: new THREE.Vector3(0, -0.012, 0.12), target: new THREE.Vector3(0, -0.012, 0.045) },
  { position: new THREE.Vector3(0.42, 0.15, 0.42), target: new THREE.Vector3(0, 0.02, 0) }
];

let currentBeat = 0;
let isTransitioning = false;
let animationFrameId = null;
let lastFrameTime = 0;
let frameTimes = [];
let fpsValue = 60;
let lowFpsStart = 0;
let pixelRatioDropped = false;

function updateHeadline(beatIndex) {
  headlineEl.textContent = beatHeadlines[beatIndex];
  beatDots.forEach((dot, i) => {
    dot.classList.toggle('active', i === beatIndex);
  });
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateCamera(toPos, toTarget, duration = 700) {
  return new Promise(resolve => {
    const fromPos = camera.position.clone();
    const fromTarget = new THREE.Vector3();
    camera.getWorldDirection(fromTarget);
    fromTarget.multiplyScalar(0.1).add(camera.position);
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutCubic(t);
      camera.position.lerpVectors(fromPos, toPos, eased);
      const currentTarget = new THREE.Vector3().lerpVectors(fromTarget, toTarget, eased);
      camera.lookAt(currentTarget);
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
  if (isTransitioning || index < 0 || index >= beatCameraTargets.length) return;
  isTransitioning = true;
  currentBeat = index;
  updateHeadline(index);
  const { position, target } = beatCameraTargets[index];
  await animateCamera(position, target, 700);
  isTransitioning = false;
}

window.__story = {
  beats: ['fibre', 'bobbles', 'clasp', 'hero'],
  async go(i) {
    await goBeat(i);
  }
};

window.__fps = () => fpsValue;

let firstFrame = true;
function renderLoop(now) {
  animationFrameId = requestAnimationFrame(renderLoop);

  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
  }

  const dt = now - lastFrameTime;
  lastFrameTime = now;
  if (dt > 0 && dt < 1000) {
    frameTimes.push(dt);
    while (frameTimes.length > 120) frameTimes.shift();
    if (frameTimes.length >= 60) {
      const sum = frameTimes.reduce((a, b) => a + b, 0);
      fpsValue = Math.round(1000 / (sum / frameTimes.length));
      if (fpsValue < 50 && !pixelRatioDropped) {
        lowFpsStart = lowFpsStart || now;
        if (now - lowFpsStart > 2000) {
          renderer.setPixelRatio(1);
          pixelRatioDropped = true;
        }
      } else if (fpsValue >= 50) {
        lowFpsStart = 0;
      }
    }
  }

  renderer.render(scene, camera);
}

function onResize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

function onPointerDown() {
  if (!isTransitioning && currentBeat < beatCameraTargets.length - 1) {
    goBeat(currentBeat + 1);
  }
}
window.addEventListener('pointerdown', onPointerDown, { passive: true });

let lastScrollY = window.scrollY;
window.addEventListener('scroll', () => {
  const dy = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  if (Math.abs(dy) > 5 && !isTransitioning && currentBeat < beatCameraTargets.length - 1) {
    goBeat(currentBeat + 1);
  }
}, { passive: true });

goBeat(0);
renderLoop(performance.now());

window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(animationFrameId);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('pointerdown', onPointerDown);
  window.removeEventListener('scroll', onPointerDown);
  if (lightingDispose) lightingDispose();
  renderer.dispose();
  goldMaterial.dispose();
  scene.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  });
});
