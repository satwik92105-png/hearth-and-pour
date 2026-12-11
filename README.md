# Hearth & Pour

Level 2 flagship WebGL + motion-graphics website for **Hearth & Pour**, a small-batch specialty coffee roastery and pour-over bar, engineered from first principles with Three.js, Lenis, and GSAP ScrollTrigger.

[**View the live project**](https://satwik92105-png.github.io/hearth-and-pour/) · [**View the source**](https://github.com/satwik92105-png/hearth-and-pour)

![Hearth & Pour hero preview](assets/preview.png)

## What it does

- **Ambient Espresso/Crema WebGL Shader & Cloth Image Planes ([webgl-stage.js](file:///C:/Users/HP/.gemini/antigravity/scratch/hearth-and-pour/src/motion/webgl-stage.js)):** Renders a full-viewport DPR-capped (`≤1.5`) GLSL liquid grain shader alongside DOM-synced `24×24` subdivided WebGL image planes with scroll-velocity cloth bending, RGB chromatic aberration, and liquid hover ripples.
- **4-Layer Physics & Spotlight Cursor ([level2-cursor.js](file:///C:/Users/HP/.gemini/antigravity/scratch/hearth-and-pour/src/motion/level2-cursor.js)):** Combines a velocity-rotated squash/stretch vector core, a radial SVG scroll progress ring (`138.23` circumference) with directional/pill morphs (`SCROLL ↓`, `SCROLL ↑`, `← DRAG →`, `EXPLORE`, `VIEW`, `TASTE`), a `--mx`/`--my` radial spotlight, and a damped hover-preview image portal (`[data-cursor-img]`).
- **3D Split-Character Typography & Cinema Transitions ([text-splitter.js](file:///C:/Users/HP/.gemini/antigravity/scratch/hearth-and-pour/src/motion/text-splitter.js), [cafe-choreography.js](file:///C:/Users/HP/.gemini/antigravity/scratch/hearth-and-pour/src/motion/cafe-choreography.js)):** Dual-shutter aperture hero wipe (`00% → 100%`), `rotateX(-75deg → 0deg)` 3D split characters, scroll-scrubbed variable `Fraunces` weight, pinned horizontal showcase (`01 / 04` → `04 / 04` progress bar), 3D perspective stacking deck, and dynamic theme/shader color morphing.
- **Thermal Guards & User Control:** Off-screen `IntersectionObserver` culling, `document.hidden` WebGL pause, and an active-by-default **"Motion: ON / OFF"** navbar toggle.

## How it is made

Lenis (`lenis`) is driven strictly inside `gsap.ticker` with `lagSmoothing(0)` in [src/motion/motion-core.js](file:///C:/Users/HP/.gemini/antigravity/scratch/hearth-and-pour/src/motion/motion-core.js). Three.js (`three`) renders the unified ambient shader and DOM-synced image planes inside a single orthographic scene using cached document coordinates updated only on `ResizeObserver` and `ScrollTrigger.refresh`.

Vite builds the site with `base: './'` into `docs/` so every asset resolves cleanly locally and under `/hearth-and-pour/` on GitHub Pages.

## Run locally

Requires Node.js 20+ and npm:

```bash
npm install
npm run dev
```

Or build and preview the static bundle served from `docs/`:

```bash
npm run build
npm run preview
```

Then visit `http://127.0.0.1:4173/`.

### Runtime dependencies & network notes

- **Bundled dependencies:** `three`, `gsap`, and `lenis`, bundled into `docs/assets/` by Vite.
- **External network dependency:** Loads `Fraunces` (variable weight `300..700`) and `Instrument Sans` from Google Fonts with `Georgia` and system sans-serif fallbacks.

## Project structure

```text
hearth-and-pour/
├── assets/
│   ├── preview.png
│   └── proof-*.png
├── docs/                  # Vite production output (GitHub Pages source)
├── public/
│   └── images/            # Local editorial coffee photographs
├── src/
│   ├── main.js
│   ├── motion/
│   │   ├── cafe-choreography.js
│   │   ├── level2-cursor.js
│   │   ├── motion-core.js
│   │   ├── text-splitter.js
│   │   └── webgl-stage.js
│   └── styles/
│       └── main.css
├── index.html
├── package.json
└── vite.config.js
```

## Design and attribution

Original fictional specialty cafe concept and implementation built with [Three.js](https://threejs.org/), [GSAP](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/), and [Vite](https://vite.dev/). Editorial photographs in `public/images/` were generated specifically for this project. No license file is included; this repository is published for public viewing without explicit reuse terms.
