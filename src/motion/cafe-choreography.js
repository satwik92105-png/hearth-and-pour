import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPointerEngine, createViewportGuard } from './motion-core.js';

/**
 * Specialty Cafe Choreography (Niche: Coffee Shop / Restaurant / Hospitality)
 * Active-by-default motion with explicit Navbar toggle override.
 */
export function mountCafeChoreography(rootEl, { lenis = null, enabled = true, skipPreloader = false } = {}) {
  const cleanups = [];
  const guardStates = [];

  if (!enabled) {
    // Clean static resting state when user toggles Motion: OFF
    gsap.set(
      '.site-header, .hero-meta-row, .hero-actions, .hero-title-line, .strip-layer, .story-word, .story-card',
      { clearProps: 'all', autoAlpha: 1, opacity: 1 }
    );
    gsap.set('.hero-media-shell', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set('.hero-media, .parallax-img, .parallax-col, .story-bg-media, .strip-layer img', { clearProps: 'transform' });
    const pillLoader = rootEl.querySelector('.pill-loader');
    if (pillLoader) pillLoader.style.display = 'none';
    return {
      getGuardStates: () => [],
      unmount: () => {},
    };
  }

  const ctx = gsap.context(() => {
    // 1. HERO PRELOADER -> FULL-BLEED EXPANSION (2.4s total)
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
        onStart: () => {
          gsap.set([heroShell, heroMedia], { willChange: 'transform, clip-path' });
        },
        onComplete: () => {
          gsap.set([heroShell, heroMedia], { willChange: 'auto' });
          if (pillLoader) pillLoader.style.display = 'none';
        },
      });

      heroTl
        .fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 1.2, ease: 'power2.inOut' },
          0
        )
        .to(
          counter,
          {
            val: 100,
            duration: 1.2,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (pillCounterEl) {
                pillCounterEl.textContent = `${String(Math.round(counter.val)).padStart(2, '0')}%`;
              }
            },
          },
          0
        )
        .to('.pill-track', { scale: 0.92, autoAlpha: 0, duration: 0.25 }, 1.15)
        .fromTo(
          heroShell,
          { clipPath: 'inset(40% 36% 40% 36% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1, ease: 'cinematic' },
          1.25
        )
        .fromTo(
          heroMedia,
          { scale: 1.22 },
          { scale: 1.0, duration: 1.25, ease: 'editorial' },
          1.25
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
          1.65
        )
        .to(
          hiddenReveals,
          {
            autoAlpha: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.75,
            ease: 'editorial',
          },
          1.75
        );
    }

    // 2. TILTED VELOCITY-REACTIVE MARQUEE (Primitive S2)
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
        const sourceVel = lenis ? lenis.velocity : nativeDelta;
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

    // 3. PINNED SCRUBBED ROAST STORY (Primitive S1)
    const storySection = rootEl.querySelector('.story-section');
    if (storySection) {
      const storyWords = storySection.querySelectorAll('.story-word');
      const storyBg = storySection.querySelector('.story-bg-media');
      const storyCards = storySection.querySelectorAll('.story-card');

      gsap.set(storyWords, { opacity: 0.15 });
      gsap.set(storyBg, { scale: 1.0 });
      gsap.set(storyCards, { yPercent: 45, autoAlpha: 0 });

      const storyTl = gsap.timeline({
        scrollTrigger: {
          trigger: storySection,
          start: 'top top',
          end: '+=180%',
          pin: true,
          scrub: 1.0,
          anticipatePin: 1,
        },
      });

      storyTl
        .to(storyWords, { opacity: 1, stagger: 0.04, ease: 'none' }, 0)
        .to(storyBg, { scale: 1.12, ease: 'none', force3D: true }, 0)
        .to(
          storyCards,
          { yPercent: 0, autoAlpha: 1, stagger: 0.22, duration: 0.55, ease: 'editorial' },
          0.25
        );
    }

    // 4. BOLD SCROLL REVEAL S3: 4-Strip Diagonal Clip-Path Reveal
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

    // 5. BOLD PARALLAX MENU (Primitive S6: ±85px depth + 1.16 -> 1.0 counter-zoom)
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

    // 6. VISIBLE DESKTOP MOUSE POLISH (Cursor Ring + Magnetic ±14px + 3D Tilt ±8deg)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      // Damped Lerp Custom Cursor Ring (ease: 0.14)
      const cursorEl = rootEl.querySelector('.cursor-ring');
      const cursorLabel = rootEl.querySelector('.cursor-ring-label');
      if (cursorEl) {
        const pointer = createPointerEngine();
        const setX = gsap.quickSetter(cursorEl, 'x', 'px');
        const setY = gsap.quickSetter(cursorEl, 'y', 'px');

        const tickCursor = () => {
          pointer.step(0.14);
          setX(pointer.state.cx);
          setY(pointer.state.cy);
          if (pointer.state.active && !cursorEl.classList.contains('is-visible')) {
            cursorEl.classList.add('is-visible');
          }
        };
        gsap.ticker.add(tickCursor);

        const viewTargets = rootEl.querySelectorAll('[data-cursor="view"]');
        viewTargets.forEach((target) => {
          const enterView = () => {
            cursorEl.classList.add('is-view');
            if (cursorLabel) cursorLabel.textContent = 'VIEW';
          };
          const leaveView = () => {
            cursorEl.classList.remove('is-view');
            if (cursorLabel) cursorLabel.textContent = '';
          };
          target.addEventListener('mouseenter', enterView);
          target.addEventListener('mouseleave', leaveView);
          cleanups.push(() => {
            target.removeEventListener('mouseenter', enterView);
            target.removeEventListener('mouseleave', leaveView);
          });
        });

        cleanups.push(() => {
          gsap.ticker.remove(tickCursor);
          pointer.destroy();
          cursorEl.classList.remove('is-visible', 'is-view');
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

  return {
    getGuardStates: () => guardStates.map((g) => ({ ...g })),
    unmount: () => {
      cleanups.forEach((dispose) => dispose());
      ctx.revert();
      ScrollTrigger.refresh();
    },
  };
}
