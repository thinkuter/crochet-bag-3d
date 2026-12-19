import * as THREE from 'three';
import { YARN, createYarnMaterial } from './parts/yarn-material.js';
import { buildBody } from './parts/body.js';
import { buildFlap } from './parts/flap.js';
import { buildStripe } from './parts/stripe.js';
import { buildClasp } from './parts/clasp.js';
import { buildChain } from './parts/chain.js';
import { buildTassel } from './parts/tassel.js';
import { setupLighting } from './parts/lighting.js';

const HEADLINES = ['Glossy cord.', 'Bobbles.', 'Gold clasp.', 'Crossbody.'];
const PANEL_TEXT = '22 x 16 x 7 cm · beige · black stripe';
const BEAT_NAMES = ['fibre', 'bobbles', 'clasp', 'hero'];
const DOT_COLOURS = ['#CFBC9C', '#D4A64A', '#CFBC9C', '#D4A64A'];

const canvas = document.getElementById('canvas');
const headlineEl = document.getElementById('headline');
const panelTextEl = document.getElementById('panel-text');
const beatsEl = document.getElementById('beats');

const gold = new THREE.MeshPhysicalMaterial({
  color: 0xD4A64A,
  metalness: 1,
  roughness: 0.28,
  clearcoat: 0.3,
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.001, 10);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const cache = new Map();
const yarn = (color = 'beige', kind = 'sc') => {
  const k = String(color) + ':' + String(kind);
  let m = cache.get(k);
  if (!m) {
    m = createYarnMaterial(THREE, { color, kind });
    cache.set(k, m);
  }
  return m;
};

let bag = null;
try {
  bag = new THREE.Group();
  bag.name = 'bag';
  bag.add(buildBody(THREE, { yarn }));
  bag.add(buildFlap(THREE, { yarn }));
  bag.add(buildStripe(THREE, { yarn }));
  bag.add(buildClasp(THREE, { gold }));
  bag.add(buildChain(THREE, { gold }));
  bag.add(buildTassel(THREE, { yarn, gold }));
  scene.add(bag);
} catch (err) {
  console.error('crochet-bag-3d: bag build failed', err);
}

const fibrePos = new THREE.Vector3(0, -0.008, 0.08);
const fibreTarget = new THREE.Vector3(0, -0.008, 0.045);
const bobblesPos = new THREE.Vector3(0, 0.04, 0.34);
const bobblesTarget = new THREE.Vector3(0, 0.03, 0.04);
const claspPos = new THREE.Vector3(0, -0.012, 0.125);
const claspTarget = new THREE.Vector3(0, -0.012, 0.045);
const heroTarget = new THREE.Vector3(0, 0.05, 0);

const BEATS = [
  { pos: fibrePos, target: fibreTarget },
  { pos: bobblesPos, target: bobblesTarget },
  { pos: claspPos, target: claspTarget },
  { pos: null, target: heroTarget },
];

const curPos = new THREE.Vector3(0, 0.04, 0.34);
const curLook = new THREE.Vector3(0, 0.03, 0.04);
camera.position.copy(curPos);
camera.lookAt(curLook);

let tweenActive = false;
let tweenResolve = null;
const tweenFromPos = new THREE.Vector3();
const tweenToPos = new THREE.Vector3();
const tweenFromLook = new THREE.Vector3();
const tweenToLook = new THREE.Vector3();
let tweenStart = 0;
let tweenDur = 0;

let heroOrbiting = false;
let heroAngle = 0;
let heroDir = 1;

let beatIndex = 0;
let lastAdvance = 0;

function setBeat(i) {
  beatIndex = i;
  headlineEl.textContent = HEADLINES[i];
  for (const child of beatsEl.children) {
    child.classList.remove('active');
  }
  const active = beatsEl.children[i];
  if (active) {
    active.classList.add('active');
    const circle = active.querySelector('circle');
    if (circle) circle.setAttribute('fill', DOT_COLOURS[i]);
  }
}

function startTween(toPos, toLook, dur) {
  tweenFromPos.copy(curPos);
  tweenToPos.copy(toPos);
  tweenFromLook.copy(curLook);
  tweenToLook.copy(toLook);
  tweenStart = performance.now();
  tweenDur = dur;
  tweenActive = true;
  return new Promise((resolve) => {
    tweenResolve = resolve;
  });
}

async function go(i) {
  i = Math.max(0, Math.min(3, Number(i)));
  heroOrbiting = i === 3;
  if (i === 3) {
    heroAngle = 0;
    heroDir = 1;
    tweenActive = false;
    const resolve = tweenResolve;
    tweenResolve = null;
    if (resolve) resolve();
    setBeat(i);
    return;
  }
  setBeat(i);
  tweenActive = false;
  const resolve = tweenResolve;
  tweenResolve = null;
  if (resolve) resolve();
  await startTween(BEATS[i].pos, BEATS[i].target, 700);
}

function advanceBeat() {
  const now = performance.now();
  if (now - lastAdvance < 800) return;
  lastAdvance = now;
  go((beatIndex + 1) % 4);
}

canvas.addEventListener('pointerdown', advanceBeat);
window.addEventListener('wheel', advanceBeat, { passive: false });

for (let i = 0; i < 4; i++) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 16 16');
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '8');
  circle.setAttribute('cy', '8');
  circle.setAttribute('r', '6');
  circle.setAttribute('fill', 'none');
  circle.setAttribute('stroke', DOT_COLOURS[i]);
  circle.setAttribute('stroke-width', '1');
  svg.appendChild(circle);
  beatsEl.appendChild(svg);
}

panelTextEl.textContent = PANEL_TEXT;

const params = new URLSearchParams(window.location.search);
const hdrUrl = params.get('hdr') || null;
setupLighting(THREE, renderer, scene, { hdrUrl }).catch((err) => {
  console.error('crochet-bag-3d: lighting failed', err);
});

const frameTimes = [];
let lastTime = performance.now();
let lastLodCheck = 0;
let lodDropped = false;
let ready = false;

window.__fps = function () {
  return frameTimes.length / 2;
};

function animate(now) {
  requestAnimationFrame(animate);
  const dt = now - lastTime;
  lastTime = now;

  frameTimes.push(now);
  const cutoff = now - 2000;
  while (frameTimes.length && frameTimes[0] < cutoff) {
    frameTimes.shift();
  }

  if (tweenActive) {
    let t = (now - tweenStart) / tweenDur;
    if (t > 1) t = 1;
    const e = 1 - Math.pow(1 - t, 3);
    curPos.lerpVectors(tweenFromPos, tweenToPos, e);
    curLook.lerpVectors(tweenFromLook, tweenToLook, e);
    camera.position.copy(curPos);
    camera.lookAt(curLook);
    if (t === 1) {
      tweenActive = false;
      const resolve = tweenResolve;
      tweenResolve = null;
      if (resolve) resolve();
    }
  } else if (heroOrbiting) {
    heroAngle += heroDir * 0.0004 * dt;
    if (heroAngle > 0.6) {
      heroAngle = 0.6;
      heroDir = -1;
    }
    if (heroAngle < -0.6) {
      heroAngle = -0.6;
      heroDir = 1;
    }
    camera.position.set(0.6 * Math.sin(heroAngle), 0.12, 0.6 * Math.cos(heroAngle));
    camera.lookAt(heroTarget);
  } else {
    camera.position.copy(curPos);
    camera.lookAt(curLook);
  }

  renderer.render(scene, camera);

  if (!ready) {
    ready = true;
    window.__ready = true;
  }

  if (now - lastLodCheck > 1000) {
    lastLodCheck = now;
    if (!lodDropped && window.__fps() < 50) {
      lodDropped = true;
      renderer.setPixelRatio(1);
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);

go(0).catch(() => {});

window.__story = {
  beats: BEAT_NAMES,
  go,
};
