import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPointerEngine, createViewportGuard } from './motion-core.js';
import { initLevel2Cursor } from './level2-cursor.js';

/**
 * Level 2 Flagship Specialty Cafe Choreography
 * Combines Level 1 editorial physics with 4 Level 2 Flagship systems:
 *  - L2-H1: Multi-Layer 3D Depth Hero + Mouse Parallax + H1 Capsule Reveal
 *  - L2-S1: Pinned Horizontal Scroll Gallery (data-cursor="drag")
 *  - L2-S2: 3D Depth Stacking Cards Deck
 *  - L2-S3: Scroll-Scrubbed Dynamic Theme / Palette Morphing
 *  - Plus S2 Velocity Marquee, S3 4-Strip Reveal, S6 ±85px Parallax, & L2 Morphing Cursor
 */
export function mountCafeChoreography(rootEl, { lenis = null, enabled = true, skipPreloader = false } = {}) {
  const cleanups = [];
  const guardStates = [];

  if (!enabled) {
    gsap.set(
      '.site-header, .hero-meta-row, .hero-actions, .hero-roast-badge, .hero-title-line, .strip-layer, .stack-card, .h-gallery-card',
      { clearProps: 'all', autoAlpha: 1, opacity: 1 }
    );
    gsap.set('.hero-media-shell', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set(
      '.hero-media, .parallax-img, .parallax-col, .strip-layer img, .h-gallery-track, .h-gallery-img, [data-depth]',
      { clearProps: 'transform' }
    );
    gsap.set('.stack-card-dim', { opacity: 0 });
    gsap.set(document.documentElement, { '--theme-bg': '#ebe5da', '--theme-fg': '#1c1714' });
    const pillLoader = rootEl.querySelector('.pill-loader');
    if (pillLoader) pillLoader.style.display = 'none';
    return {
      getGuardStates: () => [],
      unmount: () => {},
    };
  }

  const ctx = gsap.context(() => {
    // 1. HERO H1 CAPSULE PRELOADER + L2-H1 DEPTH SEPARATION
    const heroShell = rootEl.querySelector('.hero-media-shell');
    const heroMedia = rootEl.querySelector('.hero-media');
    const pillFill = rootEl.querySelector('.pill-fill');
    const pillLoader = rootEl.querySelector('.pill-loader');
    const pillCounterEl = rootEl.querySelector('.pill-counter');
    const titleLines = rootEl.querySelectorAll('.hero-title-line');
    const hiddenReveals = rootEl.querySelectorAll('[data-animate-hidden]');

    if (skipPreloader) {
      if (pillLoader) pillLoader.style.display = 'none';
      gsap.set(heroShell, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
      gsap.set(heroMedia, { scale: 1 });
      gsap.set(titleLines, { yPercent: 0 });
      gsap.set(hiddenReveals, { autoAlpha: 1, y: 0 });
    } else {
      if (pillLoader) pillLoader.style.display = 'grid';
      const counter = { val: 0 };
      const heroTl = gsap.timeline({
        defaults: { ease: 'cinematic' },
        onStart: () => gsap.set([heroShell, heroMedia], { willChange: 'transform, clip-path' }),
        onComplete: () => {
          gsap.set([heroShell, heroMedia], { willChange: 'auto' });
          if (pillLoader) pillLoader.style.display = 'none';
        },
      });

      heroTl
        .fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 1.15, ease: 'power2.inOut' },
          0
        )
        .to(
          counter,
          {
            val: 100,
            duration: 1.15,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (pillCounterEl) {
                pillCounterEl.textContent = `${String(Math.round(counter.val)).padStart(2, '0')}%`;
              }
            },
          },
          0
        )
        .to('.pill-track', { scale: 0.92, autoAlpha: 0, duration: 0.25 }, 1.1)
        .fromTo(
          heroShell,
          { clipPath: 'inset(40% 36% 40% 36% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1, ease: 'cinematic' },
          1.2
        )
        .fromTo(
          heroMedia,
          { scale: 1.22 },
          { scale: 1.0, duration: 1.25, ease: 'editorial' },
          1.2
        )
        .fromTo(
          titleLines,
          { yPercent: 115 },
          {
            yPercent: 0,
            stagger: 0.09,
            duration: 0.9,
            ease: 'editorial',
            onStart: () => gsap.set(titleLines, { willChange: 'transform' }),
            onComplete: () => gsap.set(titleLines, { willChange: 'auto' }),
          },
          1.6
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
          1.7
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

    // 2. S2 TILTED VELOCITY-REACTIVE MARQUEE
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

    // 3. L2-S1 PINNED HORIZONTAL SCROLL GALLERY (data-cursor="drag")
    const hGallerySection = rootEl.querySelector('.h-gallery-section');
    const hTrack = rootEl.querySelector('.h-gallery-track');
    const hCards = gsap.utils.toArray('.h-gallery-card');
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
          end: () => `+=${Math.max(800, hTrack.scrollWidth - window.innerWidth)}`,
          pin: true,
          scrub: 1.0,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const skew = gsap.utils.clamp(-4, 4, self.getVelocity() / 350);
            for (let i = 0; i < cardSkewSetters.length; i++) {
              cardSkewSetters[i](skew);
            }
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

    // 4. S3 4-STRIP DIAGONAL CLIP-PATH IMAGE REVEAL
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

    // 5. L2-S2 3D DEPTH STACKING CARDS DECK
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
          { scale: 0.91, rotateX: 4, transformOrigin: 'center top', force3D: true, ease: 'none' },
          0
        );
        if (dimEl) {
          stackTl.to(dimEl, { opacity: 0.28, ease: 'none' }, 0);
        }
      });
    }

    // 6. S6 MULTI-DEPTH EDITORIAL PARALLAX (±85px + 1.16 -> 1.0 counter-zoom)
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

    // 7. L2-S3 SCROLL-SCRUBBED DYNAMIC THEME / PALETTE MORPHING
    gsap.utils.toArray('[data-bg][data-fg]').forEach((section) => {
      const applyTheme = () => {
        document.documentElement.style.setProperty('--theme-bg', section.dataset.bg);
        document.documentElement.style.setProperty('--theme-fg', section.dataset.fg);
      };

      ScrollTrigger.create({
        trigger: section,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: applyTheme,
        onEnterBack: applyTheme,
      });
    });

    // 8. DESKTOP POINTER ENGINE: L2-H1 Mouse Depth Planes + Magnetic (±14px) + 3D Tilt (±8deg)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      // L2-H1 Multi-Layer Mouse Parallax (bg ±18px, type ±30px, card ±8px)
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
            setBgX(nx * -36); // ±18px
            setBgY(ny * -36);
          }
          if (setTypeX && setTypeY) {
            setTypeX(nx * 60); // ±30px
            setTypeY(ny * 60);
          }
          if (setCardX && setCardY) {
            setCardX(nx * 16); // ±8px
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

  // Mandatory Level 2 Scroll-Aware Morphing Cursor
  const unmountCursor = initLevel2Cursor(lenis);
  cleanups.push(unmountCursor);

  return {
    getGuardStates: () => guardStates.map((g) => ({ ...g })),
    unmount: () => {
      cleanups.forEach((dispose) => dispose());
      ctx.revert();
      ScrollTrigger.refresh();
    },
  };
}
