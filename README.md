# Hearth & Pour

Animated website for **Hearth & Pour**, a small-batch specialty coffee roastery and pour-over bar, engineered from first principles with a unified Lenis + GSAP ScrollTrigger frame loop and zero-CLS layout locking.

[**View the live project**](https://satwik92105-png.github.io/hearth-and-pour/) · [**View the source**](https://github.com/satwik92105-png/hearth-and-pour)

![Hearth & Pour hero preview](assets/preview.png)

## What it does

- **Capsule Fill-to-Fullscreen Hero Reveal:** Opens with a centered roasted pill preloader (`0%` → `100%` scaleX fill with `mix-blend-mode: difference` label) that expands via `clip-path: inset(...)` to full-bleed photography while counter-scaling the hero image (`1.18` → `1.0`) and unmasking headline lines.
- **Diagonal Strip Scroll Reveal & Multi-Depth Parallax:** Splits single-origin roast photography into four angled `clip-path: polygon(...)` layers staggered on scroll, followed by an asymmetric two-column editorial grid with pre-scaled (`1.14`) parallax frames.
- **Interactive Brew Bar & Desktop Pointer Polish:** Includes category filter chips (`All offerings`, `Filter`, `Espresso`, `Bakery`), an accessible tasting-counter reservation dialog (`Escape` and backdrop-dismissible), and desktop-only (`hover: hover` + `pointer: fine`) damped magnetic buttons and clamped (`±6deg`) 3D menu card tilt.
- **Off-Screen Pausing & Reduced Motion Support:** Desktop pointer controllers track viewport visibility with `IntersectionObserver` (`rootMargin: '100px 0px'`), and `prefers-reduced-motion: reduce` disables Lenis/GSAP timelines while immediately revealing all content.

## How it is made

Lenis (`lenis`) is driven directly from `gsap.ticker` with `gsap.ticker.lagSmoothing(0)` and `lenis.on('scroll', ScrollTrigger.update)` inside [src/motion/motion-core.js](src/motion/motion-core.js) so smooth scroll state and scroll-linked transforms compute in the same animation frame. Three `CustomEase` curves (`cinematic`, `editorial`, and `snapBack`) shape transitions across the page.

Choreography is isolated inside `gsap.context()` and `gsap.matchMedia()` in [src/motion/cafe-choreography.js](src/motion/cafe-choreography.js). Media frames lock their aspect ratios (`3 / 4`) in [src/styles/main.css](src/styles/main.css) before images load, and `pointermove` handlers read cached `getBoundingClientRect()` bounds captured on `mouseenter` rather than querying layout inside frame loops.

Vite builds the site with `base: './'` into `docs/` so every asset reference resolves cleanly both locally and under the `/hearth-and-pour/` GitHub Pages subpath.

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
│   └── preview.png
├── docs/                  # Vite production output (GitHub Pages source)
├── public/
│   └── images/            # Local editorial coffee photographs
├── src/
│   ├── main.js
│   ├── motion/
│   │   ├── cafe-choreography.js
│   │   └── motion-core.js
│   └── styles/
│       └── main.css
├── index.html
├── package.json
└── vite.config.js
```

## Design and attribution

Original fictional specialty cafe concept and implementation built with [GSAP](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/), and [Vite](https://vite.dev/). Editorial photographs in `public/images/` were generated specifically for this project. No license file is included; this repository is published for public viewing without explicit reuse terms.
