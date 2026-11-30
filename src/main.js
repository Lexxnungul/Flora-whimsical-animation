import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createMarbleTextures,
  createAiryMarbleMaterial,
  createHonedMarbleMaterial,
} from './marbleMaterial.js';
import { createFlowerSculpture } from './flowerSculpture.js';
import { createGalleryEnvironment } from './galleryScene.js';
import { createAmbientAudio } from './ambientAudio.js';

const container = document.getElementById('canvas-container');

// 1. Renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// 2. Scene & Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
const DEFAULT_CAM_POS = new THREE.Vector3(0.4, 4.35, 7.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 3.15, 0);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.045;
controls.enablePan = false;
controls.minDistance = 3.2;
controls.maxDistance = 13.5;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.56;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.42;

// 3. Procedural Marble Materials & Gallery
const marbleTextures = createMarbleTextures(512, 'carrara');
const blackMarbleTextures = createMarbleTextures(512, 'nero');
const petalMaterial = createAiryMarbleMaterial(marbleTextures);
const stemMaterial = createHonedMarbleMaterial(marbleTextures, '#f5f3ee', 0.12);
const plinthMaterial = createHonedMarbleMaterial(blackMarbleTextures, '#ffffff', 0.0);

const gallery = createGalleryEnvironment(scene, renderer, plinthMaterial);
const flower = createFlowerSculpture({ petalMaterial, stemMaterial });
scene.add(flower.root);

const audio = createAmbientAudio();

// 4. Pointer Breeze & Click-to-Pulse
const pointer = new THREE.Vector2(0, 0);
const smoothPointer = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
let pointerDownPos = { x: 0, y: 0 };

window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // Ignore orbit drags

  const clickNdc = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(clickNdc, camera);
  const hits = raycaster.intersectObject(flower.bloomHead, true);
  if (hits.length > 0) {
    flower.triggerPulse();
    audio.triggerBloomChord();
  }
});

// 5. UI Controls
const modeButtons = document.querySelectorAll('.mode-btn');
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    modeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    flower.setMode(btn.dataset.mode);
  });
});

const airinessSlider = document.getElementById('airiness-slider');
airinessSlider.addEventListener('input', (e) => {
  flower.setAiriness(parseFloat(e.target.value));
});

let currentTheme = 'skylight';
const btnLighting = document.getElementById('btn-lighting');
const lightingLabel = document.getElementById('lighting-label');
btnLighting.addEventListener('click', () => {
  currentTheme = currentTheme === 'skylight' ? 'nocturne' : 'skylight';
  document.body.dataset.theme = currentTheme;
  lightingLabel.textContent = currentTheme === 'skylight' ? 'Skylight' : 'Nocturne';
  gallery.setTheme(currentTheme);
});

const btnAudio = document.getElementById('btn-audio');
btnAudio.addEventListener('click', () => {
  const playing = audio.toggle();
  btnAudio.setAttribute('aria-pressed', String(playing));
});

const btnResetCam = document.getElementById('btn-reset-cam');
let resettingCam = false;
btnResetCam.addEventListener('click', () => {
  resettingCam = true;
});

const btnInfo = document.getElementById('btn-info');
const curatorialNote = document.getElementById('curatorial-note');
btnInfo.addEventListener('click', () => {
  const isHidden = curatorialNote.hasAttribute('hidden');
  if (isHidden) {
    curatorialNote.removeAttribute('hidden');
    btnInfo.setAttribute('aria-expanded', 'true');
  } else {
    curatorialNote.setAttribute('hidden', '');
    btnInfo.setAttribute('aria-expanded', 'false');
  }
});

// Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 6. Animation Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  smoothPointer.lerp(pointer, 0.08);

  if (resettingCam) {
    camera.position.lerp(DEFAULT_CAM_POS, 0.08);
    controls.target.lerp(DEFAULT_TARGET, 0.08);
    if (camera.position.distanceTo(DEFAULT_CAM_POS) < 0.03) {
      resettingCam = false;
    }
  }

  controls.update();
  flower.update(elapsed, dt, smoothPointer);
  gallery.update(elapsed, dt, smoothPointer);

  renderer.render(scene, camera);
}

animate();
