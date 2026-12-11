# Hearth & Pour

Level 2 flagship animated website for **Hearth & Pour**, a small-batch specialty coffee roastery and pour-over bar, engineered from first principles with a unified Lenis + GSAP ScrollTrigger frame loop and zero-CLS layout locking.

[**View the live project**](https://satwik92105-png.github.io/hearth-and-pour/) · [**View the source**](https://github.com/satwik92105-png/hearth-and-pour)

![Hearth & Pour hero preview](assets/preview.png)

## What it does

- **Capsule Preloader & Multi-Layer 3D Depth Hero (`L2-H1`):** Opens with a centered `00% → 100%` capsule fill that expands via `clip-path: inset(...)` to full-bleed photography (`1.22` → `1.0`), separating background media, headline type, and the Lot 04 calibration card across independent mouse and scroll depth planes.
- **Scroll-Aware Morphing Cursor (`level2-cursor.js`):** Desktop fine-pointer HUD featuring a radial SVG scroll progress ring (`r="22"`, `138.23` circumference), velocity stretch, directional `"SCROLL ↓"` / `"SCROLL ↑"` / `"TOP ↑"` badges, `180ms` idle settle, and context-aware `[data-cursor]` pills (`← DRAG →`, `VIEW`, `EXPLORE`, `TASTE`).
- **Pinned Horizontal Gallery (`L2-S1`) & 3D Stacking Deck (`L2-S2`):** Scroll-scrubbed horizontal roastery chronicle (`skewX` + counter-parallax images) and sequential 3D stacking ritual cards that scale (`1.0 → 0.91`), tilt (`rotateX: 4deg`), and dim as the next card rises.
- **Dynamic Palette Morphing (`L2-S3`) & Editorial Scroll:** Sections shift background and foreground tokens as you scroll, paired with a `-2deg` velocity-reactive marquee, 4-strip diagonal clip-path reveal, `±85px` multi-depth parallax menu, category filters, accessible tasting dialog, and an active-by-default **"Motion: ON / OFF"** navbar toggle.

## How it is made

Lenis (`lenis`) is driven directly from `gsap.ticker` with `gsap.ticker.lagSmoothing(0)` and `lenis.on('scroll', ScrollTrigger.update)` inside [src/motion/motion-core.js](src/motion/motion-core.js). Level 2 cursor state and flagship scroll timelines live in [src/motion/level2-cursor.js](src/motion/level2-cursor.js) and [src/motion/cafe-choreography.js](src/motion/cafe-choreography.js), wrapped in `gsap.context()` and `gsap.matchMedia()`.

Vite builds the site with `base: './'` into `docs/` so every asset resolves identically locally and under `/hearth-and-pour/` on GitHub Pages.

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

- **Bundled dependencies:** `gsap` (`^3.13.0`) and `lenis` (`^1.3.0`), bundled into `docs/assets/` by Vite.
- **External network dependency:** Loads `Fraunces` and `Instrument Sans` from Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`) with `Georgia` and system sans-serif fallbacks.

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
│   │   └── motion-core.js
│   └── styles/
│       └── main.css
├── index.html
├── package.json
└── vite.config.js
```

## Design and attribution

Original fictional specialty cafe concept and implementation built with [GSAP](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/), and [Vite](https://vite.dev/). Editorial photographs in `public/images/` were generated specifically for this project. No license file is included; this repository is published for public viewing without explicit reuse terms.
