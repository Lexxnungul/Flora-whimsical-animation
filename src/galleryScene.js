import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Sets up the MoMA Surrealist Gallery environment:
 * - Museum plinth / travertine pedestal
 * - Soft architectural gallery floor & atmospheric fog
 * - Skylight (airy daylight) and Nocturne (dramatic spotlight) themes
 * - Floating sunlit marble dust motes
 */
export function createGalleryEnvironment(scene, renderer, plinthMaterial) {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  // Soft gallery fog & background
  const skylightBg = new THREE.Color('#efede8');
  const nocturneBg = new THREE.Color('#0c0d12');
  scene.background = skylightBg.clone();
  scene.fog = new THREE.FogExp2('#efede8', 0.032);

  // Museum Plinth (minimalist architectural pedestal)
  const plinthGroup = new THREE.Group();
  const plinthTopGeo = new THREE.CylinderGeometry(1.18, 1.2, 0.18, 64);
  const plinthTop = new THREE.Mesh(plinthTopGeo, plinthMaterial);
  plinthTop.position.y = -0.09;
  plinthTop.receiveShadow = true;
  plinthTop.castShadow = true;

  const plinthBodyGeo = new THREE.CylinderGeometry(1.12, 1.16, 2.4, 64);
  const plinthBody = new THREE.Mesh(plinthBodyGeo, plinthMaterial);
  plinthBody.position.y = -1.38;
  plinthBody.receiveShadow = true;
  plinthBody.castShadow = true;

  // Subtle brass shadow-gap trim
  const trimGeo = new THREE.TorusGeometry(1.15, 0.008, 12, 72);
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#cbb48c',
    roughness: 0.3,
    metalness: 0.85,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = -0.185;

  plinthGroup.add(plinthTop, plinthBody, trim);
  scene.add(plinthGroup);

  // Gallery Floor (subtle matte terrazzo/plaster plane catching soft shadows)
  const floorGeo = new THREE.CircleGeometry(28, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e3dc'),
    roughness: 0.85,
    metalness: 0.02,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.58;
  floor.receiveShadow = true;
  scene.add(floor);

  // Gallery Lighting
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#d8d2c7', 1.15);
  scene.add(hemiLight);

  // Main MoMA Skylight / Key SpotLight
  const keyLight = new THREE.SpotLight('#fffaf0', 48, 30, Math.PI * 0.24, 0.65, 1.4);
  keyLight.position.set(3.8, 9.2, 4.6);
  keyLight.target.position.set(0, 3.2, 0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0003;
  scene.add(keyLight, keyLight.target);

  // Cool sky fill light
  const fillLight = new THREE.DirectionalLight('#dce8f7', 0.95);
  fillLight.position.set(-5.0, 4.5, 2.5);
  scene.add(fillLight);

  // Rim light to illuminate translucent marble edges
  const rimLight = new THREE.SpotLight('#fff3e0', 36, 22, Math.PI * 0.28, 0.75, 1.3);
  rimLight.position.set(-2.5, 6.2, -5.2);
  rimLight.target.position.set(0, 3.4, 0);
  scene.add(rimLight, rimLight.target);

  // Airy Floating Dust Motes in the skylight beam
  const moteCount = 140;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const r = 0.8 + Math.random() * 5.2;
    const theta = Math.random() * Math.PI * 2;
    motePositions[i * 3] = Math.cos(theta) * r;
    motePositions[i * 3 + 1] = 0.4 + Math.random() * 6.2;
    motePositions[i * 3 + 2] = Math.sin(theta) * r;
    moteSeeds[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: new THREE.Color('#fff9ee'),
    size: 0.032,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  let targetTheme = 'skylight';
  let themeMix = 0; // 0 = skylight, 1 = nocturne

  function setTheme(theme) {
    targetTheme = theme;
  }

  function update(time, dt, pointer) {
    const targetMix = targetTheme === 'nocturne' ? 1 : 0;
    themeMix = THREE.MathUtils.lerp(themeMix, targetMix, Math.min(1, dt * 3.5));

    scene.background.copy(skylightBg).lerp(nocturneBg, themeMix);
    scene.fog.color.copy(scene.background);

    floorMat.color.set('#e6e3dc').lerp(new THREE.Color('#12141b'), themeMix);
    hemiLight.intensity = THREE.MathUtils.lerp(1.15, 0.32, themeMix);
    fillLight.intensity = THREE.MathUtils.lerp(0.95, 0.35, themeMix);
    keyLight.intensity = THREE.MathUtils.lerp(48, 72, themeMix);
    rimLight.intensity = THREE.MathUtils.lerp(36, 54, themeMix);
    moteMat.opacity = THREE.MathUtils.lerp(0.45, 0.72, themeMix);

    // Gentle drift of sunlit dust motes + subtle pointer swirl
    const pos = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      const idx = i * 3;
      const seed = moteSeeds[i];
      pos[idx] += Math.sin(time * 0.3 + seed) * 0.0018 + pointer.x * 0.0015;
      pos[idx + 1] += 0.0022 + Math.cos(time * 0.4 + seed) * 0.001;
      pos[idx + 2] += Math.cos(time * 0.28 + seed) * 0.0018 + pointer.y * 0.0015;

      if (pos[idx + 1] > 6.8) pos[idx + 1] = 0.4;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  return {
    setTheme,
    update,
  };
}
