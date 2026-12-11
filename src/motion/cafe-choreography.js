import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPointerEngine, createViewportGuard } from './motion-core.js';
import { initLevel2Cursor } from './level2-cursor.js';
import { initWebGLStage } from './webgl-stage.js';
import { restoreSplitText, splitText3D } from './text-splitter.js';

/**
 * Level 2 Flagship Engine: WebGL + Cinema Motion Graphics + 4-Layer Physics Cursor
 */
export function mountCafeChoreography(rootEl, { lenis = null, enabled = true, skipPreloader = false } = {}) {
  const cleanups = [];
  const guardStates = [];
  const splitElements = [...rootEl.querySelectorAll('[data-split-3d]')];

  if (!enabled) {
    splitElements.forEach(restoreSplitText);
    gsap.set(
      '.site-header, .hero-meta-row, .hero-actions, .hero-roast-badge, .strip-layer, .stack-card, .h-gallery-card',
      { clearProps: 'all', autoAlpha: 1, opacity: 1 }
    );
    gsap.set('.hero-media-shell', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set('.shutter-curtain', { display: 'none' });
    gsap.set('.hero-media, .h-gallery-img', { opacity: 1, clearProps: 'transform' });
    gsap.set('.parallax-img, .parallax-col, .strip-layer img, .h-gallery-track, [data-depth]', {
      clearProps: 'transform',
    });
    gsap.set('.stack-card-dim', { opacity: 0 });
    gsap.set(document.documentElement, { '--theme-bg': '#ebe5da', '--theme-fg': '#1c1714' });
    const pillLoader = rootEl.querySelector('.pill-loader');
    if (pillLoader) pillLoader.style.display = 'none';
    const canvas = document.getElementById('l2-webgl-canvas');
    if (canvas) canvas.style.display = 'none';
    return {
      getGuardStates: () => [],
      getWebGLStats: () => ({ hasContext: false, dpr: 1, planeCount: 0, visiblePlanes: 0 }),
      unmount: () => {},
    };
  }

  const canvas = document.getElementById('l2-webgl-canvas');
  if (canvas) canvas.style.display = 'block';

  // Track horizontal gallery position in cached memory for System B WebGL planes (zero getBoundingClientRect in ticker)
  const horizontalState = { currentX: 0, pinOffsetY: 0 };

  const webgl = initWebGLStage({
    canvas,
    lenis,
    getHorizontalState: () => horizontalState,
  });
  if (webgl) {
    cleanups.push(() => webgl.destroy());
  }

  // Split 3D headings before GSAP context runs
  const heroChars = [];
  rootEl.querySelectorAll('.hero-title [data-split-3d]').forEach((el) => {
    heroChars.push(...splitText3D(el));
  });

  const sectionSplits = [];
  rootEl.querySelectorAll('.section-title[data-split-3d]').forEach((el) => {
    sectionSplits.push({ el, chars: splitText3D(el) });
  });

  const ctx = gsap.context(() => {
    // 1. SYSTEM D: APERTURE / SHUTTER HERO WIPE + 3D SPLIT-CHAR ENTRANCE
    const heroShell = rootEl.querySelector('.hero-media-shell');
    const heroMedia = rootEl.querySelector('.hero-media');
    const pillFill = rootEl.querySelector('.pill-fill');
    const pillLoader = rootEl.querySelector('.pill-loader');
    const pillCounterEl = rootEl.querySelector('.pill-counter');
    const shutterTop = rootEl.querySelector('.shutter-curtain--top');
    const shutterBottom = rootEl.querySelector('.shutter-curtain--bottom');
    const hiddenReveals = rootEl.querySelectorAll('[data-animate-hidden]');

    if (skipPreloader) {
      if (pillLoader) pillLoader.style.display = 'none';
      if (shutterTop) shutterTop.style.display = 'none';
      if (shutterBottom) shutterBottom.style.display = 'none';
      gsap.set(heroShell, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
      gsap.set(heroMedia, { scale: 1 });
      gsap.set(heroChars, { rotateX: 0, yPercent: 0, z: 0, opacity: 1 });
      gsap.set(hiddenReveals, { autoAlpha: 1, y: 0 });
      webgl?.setHeroUniforms({ zoom: 1.0, aperture: 1.0 });
    } else {
      if (pillLoader) pillLoader.style.display = 'grid';
      if (shutterTop) shutterTop.style.display = 'block';
      if (shutterBottom) shutterBottom.style.display = 'block';

      const counter = { val: 0 };
      const webglHeroAnim = { zoom: 1.22, aperture: 0.0 };

      const heroTl = gsap.timeline({
        defaults: { ease: 'cinematic' },
        onStart: () => gsap.set([heroShell, heroMedia], { willChange: 'transform, clip-path' }),
        onComplete: () => {
          gsap.set([heroShell, heroMedia], { willChange: 'auto' });
          if (pillLoader) pillLoader.style.display = 'none';
          if (shutterTop) shutterTop.style.display = 'none';
          if (shutterBottom) shutterBottom.style.display = 'none';
        },
      });

      heroTl
        .fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 1.05, ease: 'power2.inOut' },
          0
        )
        .to(
          counter,
          {
            val: 100,
            duration: 1.05,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (pillCounterEl) {
                pillCounterEl.textContent = `${String(Math.round(counter.val)).padStart(2, '0')}%`;
              }
            },
          },
          0
        )
        .to('.pill-track', { scale: 0.9, autoAlpha: 0, duration: 0.22 }, 1.02)
        .fromTo(
          shutterTop,
          { clipPath: 'inset(0% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'cinematic' },
          1.12
        )
        .fromTo(
          shutterBottom,
          { clipPath: 'inset(0% 0% 0% 0%)' },
          { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.05, ease: 'cinematic' },
          1.12
        )
        .fromTo(
          heroShell,
          { clipPath: 'inset(38% 34% 38% 34% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.15, ease: 'cinematic' },
          1.12
        )
        .fromTo(
          heroMedia,
          { scale: 1.22 },
          { scale: 1.0, duration: 1.25, ease: 'editorial' },
          1.12
        )
        .to(
          webglHeroAnim,
          {
            zoom: 1.0,
            aperture: 1.0,
            duration: 1.15,
            ease: 'cinematic',
            onUpdate: () => webgl?.setHeroUniforms(webglHeroAnim),
          },
          1.12
        )
        .fromTo(
          heroChars,
          { rotateX: -75, yPercent: 120, z: -60, opacity: 0 },
          {
            rotateX: 0,
            yPercent: 0,
            z: 0,
            opacity: 1,
            transformOrigin: '50% 100% -20px',
            duration: 0.9,
            stagger: 0.024,
            ease: 'editorial',
          },
          1.45
        )
        .to(
          hiddenReveals,
          {
            autoAlpha: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.75,
            ease: 'editorial',
          },
          1.6
        );
    }

    // L2-H1: Scroll exit separation across 3 depth planes
    const heroSection = rootEl.querySelector('.l2-hero');
    if (heroSection) {
      gsap.timeline({
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.0,
        },
      })
        .to('[data-depth-scroll="bg"]', { yPercent: 12, scale: 1.06, ease: 'none', force3D: true }, 0)
        .to('[data-depth-scroll="type"]', { yPercent: -16, ease: 'none', force3D: true }, 0)
        .to('[data-depth-scroll="card"]', { yPercent: -28, ease: 'none', force3D: true }, 0);
    }

    // 2. SYSTEM C: 3D SPLIT-CHAR SECTION REVEALS & SCRUBBED VARIABLE WEIGHT
    sectionSplits.forEach(({ el, chars }) => {
      gsap.fromTo(
        chars,
        { rotateX: -75, yPercent: 120, z: -60, opacity: 0 },
        {
          rotateX: 0,
          yPercent: 0,
          z: 0,
          opacity: 1,
          transformOrigin: '50% 100% -20px',
          duration: 0.9,
          stagger: 0.02,
          ease: 'editorial',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        }
      );
    });

    rootEl.querySelectorAll('[data-variable-scroll]').forEach((el) => {
      gsap.fromTo(
        el,
        { fontVariationSettings: '"wght" 300', letterSpacing: '-0.03em' },
        {
          fontVariationSettings: '"wght" 540',
          letterSpacing: '-0.01em',
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.0,
          },
        }
      );
    });

    // 3. S2: TILTED VELOCITY-REACTIVE MARQUEE
    const marqueeContainer = rootEl.querySelector('[data-marquee]');
    const marqueeTrack = rootEl.querySelector('[data-marquee-track]');
    if (marqueeContainer && marqueeTrack) {
      let xPercent = 0;
      let smoothVel = 0;
      let marqueeActive = true;
      const baseSpeed = 0.045;

      const marqueeEntry = { kind: 'marquee', label: 'roastery-ribbon', inViewport: true };
      guardStates.push(marqueeEntry);

      cleanups.push(
        createViewportGuard(marqueeContainer, {
          onEnter: () => {
            marqueeActive = true;
            marqueeEntry.inViewport = true;
          },
          onLeave: () => {
            marqueeActive = false;
            marqueeEntry.inViewport = false;
          },
        })
      );

      let lastNativeY = window.scrollY;
      const tickMarquee = () => {
        if (!marqueeActive) return;
        const nativeDelta = window.scrollY - lastNativeY;
        lastNativeY = window.scrollY;
        const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta;
        const rawVel = gsap.utils.clamp(-14, 14, sourceVel);
        smoothVel += (rawVel - smoothVel) * 0.1;

        xPercent -= baseSpeed + Math.abs(smoothVel) * 0.028 + smoothVel * 0.014;
        if (xPercent <= -50) xPercent += 50;
        if (xPercent > 0) xPercent -= 50;

        gsap.set(marqueeTrack, {
          xPercent,
          skewX: gsap.utils.clamp(-6, 6, smoothVel * 0.45),
          force3D: true,
        });
      };

      gsap.ticker.add(tickMarquee);
      cleanups.push(() => gsap.ticker.remove(tickMarquee));
    }

    // 4. SYSTEM D: PINNED HORIZONTAL SHOWCASE + CHAPTER PROGRESS BAR + WEBGL SYNC
    const hGallerySection = rootEl.querySelector('.h-gallery-section');
    const hTrack = rootEl.querySelector('.h-gallery-track');
    const hCards = gsap.utils.toArray('.h-gallery-card');
    const hProgressFill = rootEl.querySelector('.h-gallery-progress-fill');
    const hChapterEl = rootEl.querySelector('.h-gallery-chapter');

    if (hGallerySection && hTrack && hCards.length > 1) {
      const cardSkewSetters = hCards.map((c) =>
        gsap.quickTo(c, 'skewX', { duration: 0.35, ease: 'power3.out' })
      );

      const hTween = gsap.to(hTrack, {
        xPercent: (-100 * (hCards.length - 1)) / hCards.length,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: hGallerySection,
          start: 'top top',
          end: () => `+=${Math.max(900, hTrack.scrollWidth - window.innerWidth)}`,
          pin: true,
          scrub: 1.0,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const skew = gsap.utils.clamp(-4, 4, self.getVelocity() / 350);
            for (let i = 0; i < cardSkewSetters.length; i++) {
              cardSkewSetters[i](skew);
            }

            // Sync horizontal track transform & pin delta to WebGL planes without DOM reads
            const trackW = hTrack.scrollWidth;
            const travel = (trackW * (hCards.length - 1)) / hCards.length;
            horizontalState.currentX = -self.progress * travel;
            horizontalState.pinOffsetY = window.scrollY - self.start;

            if (hProgressFill) {
              gsap.set(hProgressFill, { scaleX: self.progress, force3D: true });
            }
            if (hChapterEl) {
              const idx = Math.min(hCards.length, Math.floor(self.progress * hCards.length) + 1);
              hChapterEl.textContent = `${String(idx).padStart(2, '0')} / ${String(hCards.length).padStart(2, '0')}`;
            }
          },
          onLeave: () => {
            horizontalState.pinOffsetY = 0;
          },
          onEnterBack: () => {
            // Handled live in onUpdate
          },
          onLeaveBack: () => {
            horizontalState.currentX = 0;
            horizontalState.pinOffsetY = 0;
          },
        },
      });

      hCards.forEach((card) => {
        const img = card.querySelector('.h-gallery-img');
        if (!img) return;
        gsap.fromTo(
          img,
          { xPercent: -10, scale: 1.16 },
          {
            xPercent: 10,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: card,
              containerAnimation: hTween,
              start: 'left right',
              end: 'right left',
              scrub: true,
            },
          }
        );
      });
    }

    // 5. S3: 4-STRIP DIAGONAL CLIP-PATH IMAGE REVEAL
    const stripFrame = rootEl.querySelector('[data-strip-reveal]');
    if (stripFrame) {
      const stripLayers = stripFrame.querySelectorAll('.strip-layer');
      const stripImgs = stripFrame.querySelectorAll('.strip-layer img');

      gsap.set(stripLayers, { yPercent: 32, autoAlpha: 0 });
      gsap.set(stripImgs, { scale: 1.18 });

      const stripTl = gsap.timeline({
        scrollTrigger: {
          trigger: stripFrame,
          start: 'top 82%',
          once: true,
        },
        onStart: () => gsap.set(stripLayers, { willChange: 'transform, opacity' }),
        onComplete: () => gsap.set(stripLayers, { willChange: 'auto' }),
      });

      stripTl
        .to(stripLayers, {
          yPercent: 0,
          autoAlpha: 1,
          duration: 1.15,
          stagger: 0.1,
          ease: 'cinematic',
        })
        .to(
          stripImgs,
          {
            scale: 1.0,
            duration: 1.25,
            stagger: 0.1,
            ease: 'editorial',
          },
          '<'
        );
    }

    // 6. SYSTEM D: 3D PERSPECTIVE STACKING CARDS DECK (scale 0.90, rotateX 6deg)
    const deckCards = gsap.utils.toArray('.stack-card');
    if (deckCards.length > 1) {
      deckCards.forEach((card, i) => {
        const nextCard = deckCards[i + 1];
        if (!nextCard) return;

        ScrollTrigger.create({
          trigger: card,
          start: 'top top',
          endTrigger: deckCards[deckCards.length - 1],
          end: 'top top',
          pin: true,
          pinSpacing: false,
        });

        const dimEl = card.querySelector('.stack-card-dim');
        const stackTl = gsap.timeline({
          scrollTrigger: {
            trigger: nextCard,
            start: 'top bottom',
            end: 'top top',
            scrub: 1.0,
          },
        });

        stackTl.to(
          card,
          { scale: 0.9, rotateX: 6, transformOrigin: 'center top', force3D: true, ease: 'none' },
          0
        );
        if (dimEl) {
          stackTl.to(dimEl, { opacity: 0.36, ease: 'none' }, 0);
        }
      });
    }

    // 7. S6: MULTI-DEPTH EDITORIAL PARALLAX (±85px + 1.16 -> 1.0)
    const parallaxCols = rootEl.querySelectorAll('[data-parallax-col]');
    parallaxCols.forEach((col) => {
      const offset = Number(col.dataset.parallaxCol || 0);
      const img = col.querySelector('.parallax-img');

      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.16, yPercent: -8 },
          {
            scale: 1.0,
            yPercent: 8,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: col,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.0,
            },
          }
        );
      }

      if (offset !== 0) {
        gsap.fromTo(
          col,
          { y: -offset },
          {
            y: offset,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: '.editorial-parallax-grid',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.0,
            },
          }
        );
      }
    });

    // 8. SYSTEM A + L2-S3: DYNAMIC THEME & WEBGL SHADER COLOR MORPHING
    gsap.utils.toArray('[data-bg][data-fg]').forEach((section) => {
      const applyTheme = () => {
        document.documentElement.style.setProperty('--theme-bg', section.dataset.bg);
        document.documentElement.style.setProperty('--theme-fg', section.dataset.fg);
        if (webgl && section.dataset.shaderA && section.dataset.shaderB) {
          webgl.setThemeColors(section.dataset.shaderA, section.dataset.shaderB);
        }
      };

      ScrollTrigger.create({
        trigger: section,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: applyTheme,
        onEnterBack: applyTheme,
      });
    });

    // Sync WebGL plane document coordinates after ScrollTrigger calculates pins
    if (webgl) {
      const onRefresh = () => webgl.measure();
      ScrollTrigger.addEventListener('refresh', onRefresh);
      cleanups.push(() => ScrollTrigger.removeEventListener('refresh', onRefresh));
      ScrollTrigger.refresh();
    }

    // 9. DESKTOP POINTER ENGINE: L2-H1 Depth Planes + Magnetic (±14px) + 3D Card Tilt (±8deg)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      const bgPlane = rootEl.querySelector('[data-depth="bg"]');
      const typePlane = rootEl.querySelector('[data-depth="type"]');
      const cardPlane = rootEl.querySelector('[data-depth="card"]');

      if (heroSection && (bgPlane || typePlane || cardPlane)) {
        const pointer = createPointerEngine();
        let heroVisible = true;

        cleanups.push(
          createViewportGuard(heroSection, {
            onEnter: () => {
              heroVisible = true;
            },
            onLeave: () => {
              heroVisible = false;
            },
          })
        );

        const setBgX = bgPlane ? gsap.quickSetter(bgPlane, 'x', 'px') : null;
        const setBgY = bgPlane ? gsap.quickSetter(bgPlane, 'y', 'px') : null;
        const setTypeX = typePlane ? gsap.quickSetter(typePlane, 'x', 'px') : null;
        const setTypeY = typePlane ? gsap.quickSetter(typePlane, 'y', 'px') : null;
        const setCardX = cardPlane ? gsap.quickSetter(cardPlane, 'x', 'px') : null;
        const setCardY = cardPlane ? gsap.quickSetter(cardPlane, 'y', 'px') : null;

        const tickHeroDepth = () => {
          if (!heroVisible || !pointer.state.active) return;
          pointer.step(0.1);
          const nx = pointer.state.cx / Math.max(1, window.innerWidth) - 0.5;
          const ny = pointer.state.cy / Math.max(1, window.innerHeight) - 0.5;

          if (setBgX && setBgY) {
            setBgX(nx * -36);
            setBgY(ny * -36);
          }
          if (setTypeX && setTypeY) {
            setTypeX(nx * 60);
            setTypeY(ny * 60);
          }
          if (setCardX && setCardY) {
            setCardX(nx * 16);
            setCardY(ny * 16);
          }
        };

        gsap.ticker.add(tickHeroDepth);
        cleanups.push(() => {
          gsap.ticker.remove(tickHeroDepth);
          pointer.destroy();
        });
      }

      // Magnetic Buttons (±14px max displacement)
      const magneticBtns = rootEl.querySelectorAll('[data-magnetic]');
      magneticBtns.forEach((btn) => {
        let rect = null;
        let inViewport = true;
        const strength = 0.32;
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

        const entry = { kind: 'magnetic', label: btn.textContent.trim(), inViewport: true };
        guardStates.push(entry);

        cleanups.push(
          createViewportGuard(btn, {
            onEnter: () => {
              inViewport = true;
              entry.inViewport = true;
            },
            onLeave: () => {
              inViewport = false;
              entry.inViewport = false;
              xTo(0);
              yTo(0);
            },
          })
        );

        const onEnter = () => {
          rect = btn.getBoundingClientRect();
          gsap.set(btn, { willChange: 'transform' });
        };
        const onMove = (e) => {
          if (!rect || !inViewport) return;
          const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
          xTo(gsap.utils.clamp(-14, 14, dx));
          yTo(gsap.utils.clamp(-14, 14, dy));
        };
        const onLeave = () => {
          rect = null;
          gsap.to(btn, {
            x: 0,
            y: 0,
            duration: 0.75,
            ease: 'elastic.out(1, 0.45)',
            onComplete: () => gsap.set(btn, { willChange: 'auto' }),
          });
        };

        btn.addEventListener('mouseenter', onEnter);
        btn.addEventListener('pointermove', onMove, { passive: true });
        btn.addEventListener('mouseleave', onLeave);

        cleanups.push(() => {
          btn.removeEventListener('mouseenter', onEnter);
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('mouseleave', onLeave);
        });
      });

      // Clamped 3D Tilt on Menu Cards (±8deg)
      const tiltCards = rootEl.querySelectorAll('[data-tilt-card]');
      tiltCards.forEach((card) => {
        let rect = null;
        let inViewport = true;
        const rxTo = gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' });
        const ryTo = gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' });

        const cardEntry = {
          kind: 'tilt-card',
          label: card.querySelector('.menu-card-title')?.textContent.trim() || 'card',
          inViewport: true,
        };
        guardStates.push(cardEntry);

        cleanups.push(
          createViewportGuard(card, {
            onEnter: () => {
              inViewport = true;
              cardEntry.inViewport = true;
            },
            onLeave: () => {
              inViewport = false;
              cardEntry.inViewport = false;
              rxTo(0);
              ryTo(0);
            },
          })
        );

        const onEnter = () => {
          rect = card.getBoundingClientRect();
          gsap.set(card, { willChange: 'transform' });
        };
        const onMove = (e) => {
          if (!rect || !inViewport) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          ryTo(gsap.utils.clamp(-8, 8, nx * 16));
          rxTo(gsap.utils.clamp(-8, 8, -ny * 16));
        };
        const onLeave = () => {
          rect = null;
          gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            duration: 0.55,
            ease: 'editorial',
            onComplete: () => gsap.set(card, { willChange: 'auto' }),
          });
        };

        card.addEventListener('mouseenter', onEnter);
        card.addEventListener('pointermove', onMove, { passive: true });
        card.addEventListener('mouseleave', onLeave);

        cleanups.push(() => {
          card.removeEventListener('mouseenter', onEnter);
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('mouseleave', onLeave);
        });
      });
    });
  }, rootEl);

  const unmountCursor = initLevel2Cursor(lenis);
  cleanups.push(unmountCursor);

  return {
    getGuardStates: () => guardStates.map((g) => ({ ...g })),
    getWebGLStats: () =>
      webgl ? webgl.getStats() : { hasContext: false, dpr: 1, planeCount: 0, visiblePlanes: 0 },
    unmount: () => {
      cleanups.forEach((dispose) => dispose());
      ctx.revert();
      splitElements.forEach(restoreSplitText);
      ScrollTrigger.refresh();
    },
  };
}
