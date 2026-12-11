# Hearth & Pour — Level 3 Dark Luxury Roastery Experience

Editorial specialty coffee roastery and tasting salon showcase engineered from first principles with **Lenis**, **GSAP**, and a **code-split Three.js Level 3 Cinematic 3D Background + Silk WebGL shader pipeline**.

## Highlights

- **Dark Luxury Aesthetic:** Deep obsidian and charcoal surfaces (`#0A0908`, `#0E0C0B`, `#14110F`) paired with brushed gold and cream accents (`#C5A880`, `#D9C3B0`, `#F5EFE6`), high-contrast `Fraunces` optical serif typography, and `DM Mono` telemetry.
- **Level 3 Cinematic 3D Background:** Sculptural `128×128` Fresnel silk/obsidian terrain with exponential depth fog, `900` GPU soft-bokeh atmospheric particles, and a scroll-driven `PerspectiveCamera` dolly with damped pointer parallax (DPR capped at `1.5`, paused off-screen and on tab blur).
- **5 Continuous Sticky Chapters (Zero JS Pin Roughness):** Pure CSS `position: sticky` runways drive the liquid-glass curtain preloader, word-by-word highlighted extraction story, horizontal skewed chronicle gallery, dual-parallax tasting ledger, and basalt salon finale with 3D depth chapter transitions and zero GSAP `.pin-spacer` jumps.
- **DOM-Synced Silk Media Planes & Refined Precision Cursor HUD:** `28×28` subdivided photography planes with velocity cloth flex and hover ripples, zero-lag precision dot, `0.14`-damped SVG scroll-progress ring, active-scroll directional chevron, glassmorphic interaction pills (`EXPLORE`, `DRAG`, `VIEW`, `TASTE`), rim-matched specular borders, and floating preview portal on tasting ledger rows.

## Development & Build

```bash
npm install
npm run dev
npm run build
```

Production assets compile into `./docs` for GitHub Pages deployment.
