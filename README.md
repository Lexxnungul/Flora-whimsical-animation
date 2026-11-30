# Flora Aeternum

An interactive 3D kinetic marble flower web experience styled as a MoMA surrealist gallery exhibit, built with Three.js and Vite.

## Features

- **Procedural 3D Marble**: Custom canvas-generated Carrara white marble (with subsurface-like transmission and sheen for airy, translucent petals) contrasted against a black Nero Marquina marble plinth.
- **Surrealist Kinetic Sculpture**: Three concentric tiers of parametric 3D petals, Fibonacci-arranged stamen filaments with pearl tips, counter-rotating orbital rings, and floating dewdrops.
- **Choreography Modes**: Switch between **Breathe**, **Levitate** (zero-gravity spiral), **Unfurl**, and **Bud**.
- **Interactive Controls**:
  - Move the cursor to stir the air around the petals and dust motes.
  - Click or tap the bloom to trigger an outward levitation ripple.
  - Drag to orbit; adjust **Airiness** (translucency & float), toggle **Skylight / Nocturne** gallery lighting, or enable the generative **Sound** chime.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Project Structure

- `index.html` — Exhibition placard, curatorial note, and floating choreography dock
- `src/main.js` — Three.js renderer, camera/orbit controls, raycasting, and UI wiring
- `src/flowerSculpture.js` — Parametric 3D petal geometry, stem, stamens, orbital rings, and animation modes
- `src/marbleMaterial.js` — Procedural Carrara and Nero Marquina marble textures and `MeshPhysicalMaterial` presets
- `src/galleryScene.js` — Museum plinth, Skylight/Nocturne lighting, and floating dust motes
- `src/ambientAudio.js` — Optional Web Audio API harmonic chime soundscape
- `src/style.css` — Glassmorphic museum UI styling
