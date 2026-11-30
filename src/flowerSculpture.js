import * as THREE from 'three';

/**
 * Creates a closed, double-sided 3D sculpted petal BufferGeometry with real tapered
 * thickness so translucent marble catches light along its thin edges.
 */
function createSculptedPetalGeometry({
  length = 2.0,
  maxWidth = 1.0,
  cupDepth = 0.34,
  tipCurl = 0.28,
  ruffleAmp = 0.05,
  baseThickness = 0.042,
  edgeThickness = 0.007,
  uSegs = 22,
  vSegs = 30,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const halfVerts = cols * rows;

  const positions = new Float32Array(halfVerts * 2 * 3);
  const uvs = new Float32Array(halfVerts * 2 * 2);
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base, 1 = tip

    // Organic petal width profile: narrow neck, lush mid-belly, graceful pointed tip
    const widthProfile =
      Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI), 0.85) * (0.2 + 0.8 * Math.sin(v * Math.PI * 0.88 + 0.15));
    const halfW = maxWidth * 0.5 * widthProfile;

    // Longitudinal S-curve spine
    const spineY = v * length;
    const spineZ =
      Math.sin(v * Math.PI * 0.85) * 0.22 -
      Math.pow(Math.max(0, v - 0.58) / 0.42, 2.0) * tipCurl;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1; // -1 to +1
      const absU = Math.abs(u);

      const x = u * halfW;

      // Transverse cupping + delicate surrealist rim ruffle
      const cup = (1 - u * u) * cupDepth * Math.sin(v * Math.PI);
      const ruffle =
        Math.sin(u * Math.PI * 2.5 + v * 3.0) *
        ruffleAmp *
        Math.pow(absU, 1.5) *
        Math.sin(v * Math.PI);

      const y = spineY;
      const zCenter = spineZ - cup + ruffle;

      // Tapered thickness: thicker along central spine & base, wafer-thin at rim/tip
      const edgeFade = Math.pow(1 - absU * absU, 0.6);
      const lengthFade = 1 - Math.pow(v, 1.3) * 0.78;
      const halfThick = 0.5 * (edgeThickness + (baseThickness - edgeThickness) * edgeFade * lengthFade);

      const idxFront = iv * cols + iu;
      const idxBack = halfVerts + idxFront;

      positions[idxFront * 3] = x;
      positions[idxFront * 3 + 1] = y;
      positions[idxFront * 3 + 2] = zCenter + halfThick;

      positions[idxBack * 3] = x;
      positions[idxBack * 3 + 1] = y;
      positions[idxBack * 3 + 2] = zCenter - halfThick;

      const uvU = iu / uSegs;
      const uvV = v;
      uvs[idxFront * 2] = uvU;
      uvs[idxFront * 2 + 1] = uvV;
      uvs[idxBack * 2] = uvU;
      uvs[idxBack * 2 + 1] = uvV;
    }
  }

  // Front & back faces
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;

      indices.push(a, b, d, a, d, c);

      const ba = halfVerts + a;
      const bb = halfVerts + b;
      const bc = halfVerts + c;
      const bd = halfVerts + d;

      indices.push(ba, bd, bb, ba, bc, bd);
    }
  }

  // Stitch left & right edges so the petal is a watertight solid
  for (let iv = 0; iv < vSegs; iv++) {
    // Left edge (iu = 0)
    const lf0 = iv * cols;
    const lf1 = (iv + 1) * cols;
    const lb0 = halfVerts + lf0;
    const lb1 = halfVerts + lf1;
    indices.push(lf0, lf1, lb1, lf0, lb1, lb0);

    // Right edge (iu = uSegs)
    const rf0 = iv * cols + uSegs;
    const rf1 = (iv + 1) * cols + uSegs;
    const rb0 = halfVerts + rf0;
    const rb1 = halfVerts + rf1;
    indices.push(rf0, rb1, rf1, rf0, rb0, rb1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the complete MoMA Surrealist Kinetic Marble Flower sculpture.
 */
export function createFlowerSculpture({ petalMaterial, stemMaterial }) {
  const root = new THREE.Group();

  // Subtle brushed champagne-gold accent material for surrealist mobile rings & filaments
  const brassMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d8c39e'),
    roughness: 0.28,
    metalness: 0.85,
    clearcoat: 0.4,
    envMapIntensity: 1.3,
  });

  // Luminous alabaster pearl material for stamen tips & floating motes
  const pearlMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fffdf9'),
    roughness: 0.14,
    metalness: 0.0,
    transmission: 0.45,
    thickness: 0.3,
    ior: 1.5,
    emissive: new THREE.Color('#fff4e0'),
    emissiveIntensity: 0.14,
  });

  // 1. Sinuous Surrealist Stem rising from the plinth
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, 0.9, 0.12),
    new THREE.Vector3(0.22, 1.85, -0.1),
    new THREE.Vector3(-0.06, 2.75, 0.06),
    new THREE.Vector3(0, 3.35, 0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 64, 0.062, 16, false);
  const stemMesh = new THREE.Mesh(stemGeo, stemMaterial);
  stemMesh.castShadow = true;
  stemMesh.receiveShadow = true;
  root.add(stemMesh);

  // Delicate surrealist calyx collar
  const calyxGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.055, 0),
      new THREE.Vector2(0.11, 0.08),
      new THREE.Vector2(0.19, 0.22),
      new THREE.Vector2(0.13, 0.28),
      new THREE.Vector2(0.0, 0.22),
    ],
    32
  );
  const calyxMesh = new THREE.Mesh(calyxGeo, stemMaterial);
  calyxMesh.position.set(0, 3.22, 0);
  calyxMesh.castShadow = true;
  root.add(calyxMesh);

  // 2. Bloom Head Group (sways & responds to cursor breeze)
  const bloomHead = new THREE.Group();
  bloomHead.position.set(0, 3.45, 0);
  // Tilt slightly toward the viewer like a curious museum specimen
  bloomHead.rotation.x = 0.22;
  root.add(bloomHead);

  // Sculpted Alabaster Receptacle Core
  const coreGeo = new THREE.SphereGeometry(0.24, 32, 24);
  coreGeo.scale(1, 0.72, 1);
  const coreMesh = new THREE.Mesh(coreGeo, pearlMaterial);
  coreMesh.castShadow = true;
  bloomHead.add(coreMesh);

  // Kinetic Stamen Filaments & Floating Pearl Tips
  const stamens = [];
  const stamenCount = 18;
  const filamentGeo = new THREE.CylinderGeometry(0.005, 0.009, 0.55, 8);
  filamentGeo.translate(0, 0.275, 0);
  const tipGeo = new THREE.SphereGeometry(0.032, 16, 16);

  for (let i = 0; i < stamenCount; i++) {
    const goldenAngle = i * 2.39996323; // Fibonacci phyllotaxis
    const radius = 0.05 + Math.sqrt(i / stamenCount) * 0.16;
    const pivot = new THREE.Group();
    pivot.position.set(
      Math.cos(goldenAngle) * radius,
      0.08,
      Math.sin(goldenAngle) * radius
    );
    const tilt = 0.15 + (i / stamenCount) * 0.55;
    pivot.rotation.y = -goldenAngle;
    pivot.rotation.z = -tilt;

    const filament = new THREE.Mesh(filamentGeo, brassMaterial);
    const tip = new THREE.Mesh(tipGeo, pearlMaterial);
    tip.position.y = 0.57;
    pivot.add(filament, tip);
    bloomHead.add(pivot);

    stamens.push({
      pivot,
      tip,
      baseTilt: tilt,
      phase: i * 0.65,
      angle: goldenAngle,
    });
  }

  // 3. Multi-Tiered Sculpted Marble Petals
  const tiers = [
    {
      name: 'inner',
      count: 5,
      radius: 0.16,
      yOffset: 0.04,
      baseTilt: 0.36, // radians from vertical
      geo: createSculptedPetalGeometry({
        length: 1.45,
        maxWidth: 0.76,
        cupDepth: 0.32,
        tipCurl: 0.18,
        ruffleAmp: 0.035,
      }),
      phaseOffset: 0,
    },
    {
      name: 'middle',
      count: 8,
      radius: 0.22,
      yOffset: 0.0,
      baseTilt: 0.76,
      geo: createSculptedPetalGeometry({
        length: 1.85,
        maxWidth: 1.02,
        cupDepth: 0.36,
        tipCurl: 0.28,
        ruffleAmp: 0.055,
      }),
      phaseOffset: 1.1,
    },
    {
      name: 'outer',
      count: 11,
      radius: 0.28,
      yOffset: -0.05,
      baseTilt: 1.14,
      geo: createSculptedPetalGeometry({
        length: 2.15,
        maxWidth: 1.18,
        cupDepth: 0.32,
        tipCurl: 0.38,
        ruffleAmp: 0.075,
      }),
      phaseOffset: 2.3,
    },
  ];

  const petals = [];

  tiers.forEach((tier, tierIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + tierIdx * 0.37;

      const anchor = new THREE.Group();
      anchor.rotation.y = angle;
      anchor.position.y = tier.yOffset;

      const mover = new THREE.Group();
      mover.position.set(0, 0, tier.radius);

      const mesh = new THREE.Mesh(tier.geo, petalMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Rotate so petal's concave inner face cups toward the center
      mesh.rotation.y = Math.PI;
      mover.add(mesh);
      anchor.add(mover);
      bloomHead.add(anchor);

      petals.push({
        tier: tier.name,
        tierIdx,
        index: i,
        angle,
        anchor,
        mover,
        mesh,
        baseTilt: tier.baseTilt,
        phase: tier.phaseOffset + i * 0.58,
        levitateSeed: (i * 1.618 + tierIdx * 0.73) % 1,
        currentTilt: tier.baseTilt,
        currentLift: 0,
        currentRadial: 0,
        currentTwist: 0,
      });
    }
  });

  // 4. Surrealist Kinetic Orbital Rings (Calder / Arp museum mobile)
  const ring1Geo = new THREE.TorusGeometry(1.95, 0.009, 12, 120);
  const ring1 = new THREE.Mesh(ring1Geo, brassMaterial);
  ring1.rotation.x = Math.PI * 0.38;
  ring1.rotation.y = 0.3;
  bloomHead.add(ring1);

  const ring2Geo = new THREE.TorusGeometry(2.45, 0.011, 12, 120);
  const ring2 = new THREE.Mesh(ring2Geo, petalMaterial);
  ring2.rotation.x = -Math.PI * 0.32;
  ring2.rotation.z = 0.5;
  bloomHead.add(ring2);

  // Orbiting marble counterweight pearls on the rings
  const orbGeo = new THREE.SphereGeometry(0.065, 20, 20);
  const orb1 = new THREE.Mesh(orbGeo, petalMaterial);
  orb1.position.set(1.95, 0, 0);
  ring1.add(orb1);

  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 18), brassMaterial);
  orb2.position.set(-2.45, 0, 0);
  ring2.add(orb2);

  // 5. Floating Surrealist Marble Dewdrops around the stem
  const dewdrops = [];
  for (let i = 0; i < 7; i++) {
    const r = 0.03 + (i % 3) * 0.018;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 16), pearlMaterial);
    bloomHead.add(drop);
    dewdrops.push({
      mesh: drop,
      orbitRadius: 0.7 + (i % 4) * 0.45,
      baseY: -1.6 + i * 0.42,
      speed: 0.25 + (i % 3) * 0.11,
      phase: i * 1.35,
    });
  }

  // Choreography state
  let mode = 'breathe';
  let airiness = 0.78;
  let pulseEnergy = 0;

  function setMode(newMode) {
    mode = newMode;
  }

  function setAiriness(val) {
    airiness = val;
    petalMaterial.transmission = 0.12 + val * 0.42;
    petalMaterial.thickness = 0.22 + val * 0.35;
  }

  function triggerPulse() {
    pulseEnergy = 1.0;
  }

  // Initialize airiness
  setAiriness(airiness);

  function update(time, dt, pointer) {
    // Decay click pulse smoothly
    pulseEnergy = Math.max(0, pulseEnergy - dt * 0.65);
    const pulseWave = Math.sin(pulseEnergy * Math.PI);

    // Gentle surrealist sway of the entire bloom head + cursor breeze influence
    const breezeX = pointer.x * 0.16;
    const breezeY = pointer.y * 0.12;
    bloomHead.rotation.z = THREE.MathUtils.lerp(
      bloomHead.rotation.z,
      Math.sin(time * 0.55) * 0.045 - breezeX,
      0.06
    );
    bloomHead.rotation.x = THREE.MathUtils.lerp(
      bloomHead.rotation.x,
      0.22 + Math.cos(time * 0.42) * 0.035 + breezeY,
      0.06
    );
    bloomHead.position.y = 3.45 + Math.sin(time * 0.9) * 0.04 * airiness + pulseWave * 0.14;

    // Update each petal according to choreography mode + cursor wind + pulse
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const wave = Math.sin(time * (0.75 + airiness * 0.35) + p.phase);
      const secondaryWave = Math.cos(time * 0.45 + p.angle * 2.0);

      // Cursor directional influence on this petal
      const petalDirX = Math.sin(p.angle);
      const cursorPush = Math.max(0, petalDirX * pointer.x + Math.cos(p.angle) * pointer.y);

      let targetTilt = p.baseTilt;
      let targetLift = 0;
      let targetRadial = 0;
      let targetTwist = 0;

      if (mode === 'breathe') {
        targetTilt = p.baseTilt + wave * (0.14 + airiness * 0.08) + cursorPush * 0.18;
        targetLift = Math.sin(time * 0.9 + p.phase) * 0.035 * airiness;
        targetRadial = (wave * 0.5 + 0.5) * 0.06 * airiness;
        targetTwist = secondaryWave * 0.07;
      } else if (mode === 'levitate') {
        targetTilt = p.baseTilt + 0.25 + wave * 0.24 + cursorPush * 0.22;
        targetLift =
          (0.35 + p.tierIdx * 0.24 + Math.sin(time * 0.7 + p.phase) * 0.28) *
          (0.6 + airiness * 0.6);
        targetRadial =
          (0.45 + p.tierIdx * 0.28 + Math.cos(time * 0.55 + p.phase) * 0.18) *
          (0.6 + airiness * 0.55);
        targetTwist = Math.sin(time * 0.4 + p.levitateSeed * 6.28) * 0.42;
      } else if (mode === 'unfurl') {
        targetTilt = p.baseTilt + 0.42 + p.tierIdx * 0.12 + wave * 0.06 + cursorPush * 0.15;
        targetLift = Math.sin(time * 0.8 + p.phase) * 0.025 * airiness;
        targetRadial = 0.08;
        targetTwist = secondaryWave * 0.04;
      } else if (mode === 'bud') {
        targetTilt = p.baseTilt * 0.36 + wave * 0.03 + cursorPush * 0.06;
        targetLift = 0.06 * p.tierIdx;
        targetRadial = -0.04;
        targetTwist = 0.08;
      }

      // Add click pulse wave
      const tierDelay = Math.max(0, pulseEnergy - p.tierIdx * 0.12);
      const tierPulse = Math.sin(Math.min(1, tierDelay * 1.25) * Math.PI);
      targetTilt += tierPulse * 0.35;
      targetLift += tierPulse * (0.28 + p.tierIdx * 0.12);
      targetRadial += tierPulse * 0.32;

      const lerpFactor = Math.min(1, dt * 3.2);
      p.currentTilt = THREE.MathUtils.lerp(p.currentTilt, targetTilt, lerpFactor);
      p.currentLift = THREE.MathUtils.lerp(p.currentLift, targetLift, lerpFactor);
      p.currentRadial = THREE.MathUtils.lerp(p.currentRadial, targetRadial, lerpFactor);
      p.currentTwist = THREE.MathUtils.lerp(p.currentTwist, targetTwist, lerpFactor);

      p.mover.rotation.x = p.currentTilt;
      p.mover.rotation.z = p.currentTwist;
      p.mover.position.y = p.currentLift;
      p.mover.position.z =
        (p.tierIdx === 0 ? 0.16 : p.tierIdx === 1 ? 0.22 : 0.28) + p.currentRadial;
    }

    // Stamen kinetic shimmer
    for (let i = 0; i < stamens.length; i++) {
      const s = stamens[i];
      s.pivot.rotation.z =
        -(s.baseTilt + Math.sin(time * 1.3 + s.phase) * 0.08 * airiness + pulseWave * 0.15);
      s.tip.position.y = 0.57 + Math.sin(time * 1.8 + s.phase) * 0.035;
    }

    // Surrealist orbital rings precession
    ring1.rotation.z = time * 0.16;
    ring1.rotation.x = Math.PI * 0.38 + Math.sin(time * 0.35) * 0.12;
    ring2.rotation.y = -time * 0.12;
    ring2.rotation.x = -Math.PI * 0.32 + Math.cos(time * 0.28) * 0.1;

    // Floating dewdrops
    for (let i = 0; i < dewdrops.length; i++) {
      const d = dewdrops[i];
      const a = time * d.speed + d.phase;
      d.mesh.position.set(
        Math.cos(a) * d.orbitRadius,
        d.baseY + Math.sin(time * 0.8 + d.phase) * 0.22,
        Math.sin(a) * d.orbitRadius
      );
    }
  }

  return {
    root,
    bloomHead,
    setMode,
    setAiriness,
    triggerPulse,
    update,
  };
}
