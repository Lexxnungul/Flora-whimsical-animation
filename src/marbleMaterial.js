import * as THREE from 'three';

// Deterministic pseudo-random & 2D value noise for procedural Carrara marble veining
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

/**
 * Generates high-resolution procedural marble textures:
 * - 'carrara': luminous white Carrara/Calacatta marble
 * - 'nero': deep charcoal-black Nero Marquina marble with crisp white & gold veins
 */
export function createMarbleTextures(size = 512, variant = 'carrara') {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d');
  const colorImg = colorCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d');
  const bumpImg = bumpCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 4.0;
      const v = (y / size) * 4.0;

      // Domain warping for organic mineral flow
      const warpX = fbm(u + 1.3, v + 4.7, 4);
      const warpY = fbm(u + 5.2, v + 1.9, 4);

      const n = fbm(u + warpX * 1.9, v + warpY * 1.9, 5);
      const veinRaw = Math.abs(Math.sin((u * 0.9 + v * 0.45 + n * 3.4) * Math.PI));
      const primaryVein = Math.pow(1.0 - veinRaw, 9.0);

      const secondaryRaw = Math.abs(Math.sin((u * 1.6 - v * 1.1 + n * 2.5) * Math.PI));
      const secondaryVein = Math.pow(1.0 - secondaryRaw, 14.0) * 0.55;

      const grain = hash2(x * 0.7, y * 0.7) * 0.025;
      const cloud = fbm(u * 1.8, v * 1.8, 3) * 0.06;

      let r;
      let g;
      let b;

      if (variant === 'nero') {
        // Deep Nero Marquina black marble with crisp alabaster & warm gold veins
        const base = 18 + cloud * 45 + grain * 24;
        r = base + primaryVein * 195 + secondaryVein * 145;
        g = base + primaryVein * 190 + secondaryVein * 128;
        b = base + 2 + primaryVein * 182 + secondaryVein * 96;
      } else {
        // Base luminous warm-white alabaster/Carrara
        r = 250 - cloud * 38 - primaryVein * 48 - secondaryVein * 28 - grain * 18;
        g = 249 - cloud * 40 - primaryVein * 50 - secondaryVein * 32 - grain * 18;
        b = 247 - cloud * 34 - primaryVein * 46 - secondaryVein * 38 - grain * 16;

        // Subtle warm champagne mineral tint in delicate secondary veins
        r += secondaryVein * 14;
        g += secondaryVein * 6;
      }

      const idx = (y * size + x) * 4;
      colorImg.data[idx] = Math.max(0, Math.min(255, r));
      colorImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      colorImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      colorImg.data[idx + 3] = 255;

      // Roughness: polished stone with slightly softer mineral veins
      const roughVal = Math.floor(42 + primaryVein * 55 + cloud * 35 + grain * 40);
      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;

      // Bump: ultra-subtle crystalline relief
      const bumpVal = Math.floor(128 + (n - 0.5) * 28 - primaryVein * 20);
      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Creates the primary airy, translucent Carrara marble MeshPhysicalMaterial
 * for the flower petals and kinetic elements.
 */
export function createAiryMarbleMaterial(textures) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fcfbf8'),
    map: textures.map,
    roughnessMap: textures.roughnessMap,
    bumpMap: textures.bumpMap,
    bumpScale: 0.004,
    roughness: 0.2,
    metalness: 0.0,
    transmission: 0.36,
    thickness: 0.42,
    ior: 1.48,
    attenuationColor: new THREE.Color('#f6ece0'),
    attenuationDistance: 1.35,
    clearcoat: 0.32,
    clearcoatRoughness: 0.22,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#fffaf2'),
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
  });
}

/**
 * Creates a slightly denser, satin-honed marble material for the stem and plinth.
 */
export function createHonedMarbleMaterial(textures, tint = '#f4f2ee', transmission = 0.12) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    map: textures.map,
    roughnessMap: textures.roughnessMap,
    bumpMap: textures.bumpMap,
    bumpScale: 0.006,
    roughness: 0.34,
    metalness: 0.0,
    transmission,
    thickness: 0.8,
    ior: 1.48,
    clearcoat: 0.18,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.95,
  });
}
