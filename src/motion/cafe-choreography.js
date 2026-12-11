import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createViewportGuard } from './motion-core.js';

/**
 * Specialty Cafe Choreography (Niche: Coffee Shop / Restaurant / Hospitality)
 * Pacing: Warm, organic, sensory (1.0s - 1.25s, editorial & cinematic eases)
 * Primitives:
 *  - Hero: H1 Capsule Fill-to-Fullscreen Reveal
 *  - Scroll: S3 Diagonal Strip Reveal + S6 Multi-Depth Editorial Parallax
 *  - Mouse: Desktop-only Gentle Magnetic Buttons + Clamped 3D Tilt (max ±6deg)
 */
export function mountCafeChoreography(rootEl, { reducedMotion }) {
  if (reducedMotion) {
    return () => {};
  }

  const guards = [];
  const guardStates = [];

  const ctx = gsap.context(() => {
    // 1. HERO PRIMITIVE H1: Capsule / Pill Fill-to-Fullscreen Reveal
    const heroShell = rootEl.querySelector('.hero-media-shell');
    const heroMedia = rootEl.querySelector('.hero-media');
    const pillFill = rootEl.querySelector('.pill-fill');
    const pillLoader = rootEl.querySelector('.pill-loader');
    const titleLines = rootEl.querySelectorAll('.hero-title-line');
    const hiddenReveals = rootEl.querySelectorAll('[data-animate-hidden]');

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
      .to(pillFill, { scaleX: 1, transformOrigin: 'left center', duration: 0.95 })
      .to('.pill-label', { autoAlpha: 0, duration: 0.22 }, '-=0.15')
      .fromTo(
        heroShell,
        { clipPath: 'inset(44% 38% 44% 38% round 999px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.2 },
        '-=0.1'
      )
      .fromTo(
        heroMedia,
        { scale: 1.18 },
        { scale: 1.0, duration: 1.25, ease: 'editorial' },
        '<'
      )
      .from(
        titleLines,
        {
          yPercent: 112,
          stagger: 0.09,
          duration: 1.05,
          ease: 'editorial',
          onStart: () => gsap.set(titleLines, { willChange: 'transform' }),
          onComplete: () => gsap.set(titleLines, { willChange: 'auto' }),
        },
        '-=0.72'
      )
      .to(
        hiddenReveals,
        {
          autoAlpha: 1,
          y: 0,
          stagger: 0.08,
          duration: 0.9,
          ease: 'editorial',
        },
        '-=0.65'
      );

    // 2. SCROLL PRIMITIVE S3: Diagonal / Sliced Strip Image Reveal
    const stripFrame = rootEl.querySelector('[data-strip-reveal]');
    if (stripFrame) {
      const stripLayers = stripFrame.querySelectorAll('.strip-layer');
      const stripImgs = stripFrame.querySelectorAll('.strip-layer img');

      gsap.set(stripLayers, { yPercent: 18, autoAlpha: 0 });
      gsap.set(stripImgs, { scale: 1.12 });

      const stripTl = gsap.timeline({
        scrollTrigger: {
          trigger: stripFrame,
          start: 'top 80%',
          once: true,
        },
        onStart: () => gsap.set(stripLayers, { willChange: 'transform, opacity' }),
        onComplete: () => gsap.set(stripLayers, { willChange: 'auto' }),
      });

      stripTl
        .to(stripLayers, {
          yPercent: 0,
          autoAlpha: 1,
          duration: 1.05,
          stagger: 0.08,
          ease: 'cinematic',
        })
        .to(
          stripImgs,
          {
            scale: 1.0,
            duration: 1.2,
            stagger: 0.08,
            ease: 'editorial',
          },
          '<'
        );
    }

    // 3. SCROLL PRIMITIVE S6: Multi-Depth Editorial Grid Parallax
    const parallaxCols = rootEl.querySelectorAll('[data-parallax-col]');
    parallaxCols.forEach((col) => {
      const offset = Number(col.dataset.parallaxCol || 0);
      const img = col.querySelector('.parallax-img');

      if (img) {
        gsap.fromTo(
          img,
          { yPercent: -7 },
          {
            yPercent: 7,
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

    // 4. MOUSE POLISH (Desktop fine-pointer only via gsap.matchMedia)
    const mm = gsap.matchMedia();
    mm.add(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
      () => {
        // Gentle Magnetic Buttons (max ±12px, cached rect on mouseenter)
        const magneticBtns = rootEl.querySelectorAll('[data-magnetic]');
        magneticBtns.forEach((btn) => {
          let rect = null;
          let inViewport = true;
          const strength = 0.28;
          const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
          const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

          const entry = { kind: 'magnetic', label: btn.textContent.trim(), inViewport: true };
          guardStates.push(entry);

          guards.push(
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
            xTo(gsap.utils.clamp(-12, 12, dx));
            yTo(gsap.utils.clamp(-12, 12, dy));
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

          guards.push(() => {
            btn.removeEventListener('mouseenter', onEnter);
            btn.removeEventListener('pointermove', onMove);
            btn.removeEventListener('mouseleave', onLeave);
          });
        });

        // Subtle Clamped 3D Tilt on Menu Cards (max ±6deg, cached bounds on mouseenter)
        const tiltCards = rootEl.querySelectorAll('[data-tilt-card]');
        tiltCards.forEach((card) => {
          let rect = null;
          let inViewport = true;
          const rxTo = gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' });
          const ryTo = gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' });

          const cardEntry = { kind: 'tilt-card', label: card.querySelector('.menu-card-title')?.textContent.trim() || 'card', inViewport: true };
          guardStates.push(cardEntry);

          guards.push(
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
            ryTo(gsap.utils.clamp(-6, 6, nx * 12));
            rxTo(gsap.utils.clamp(-6, 6, -ny * 12));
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

          guards.push(() => {
            card.removeEventListener('mouseenter', onEnter);
            card.removeEventListener('pointermove', onMove);
            card.removeEventListener('mouseleave', onLeave);
          });
        });
      }
    );
  }, rootEl);

  return {
    getGuardStates: () => guardStates.map((g) => ({ ...g })),
    unmount: () => {
      guards.forEach((dispose) => dispose());
      ctx.revert();
      ScrollTrigger.refresh();
    },
  };
}
