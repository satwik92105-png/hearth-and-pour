import gsap from 'gsap';
import { createViewportGuard } from './motion-core.js';
import { initLevel2Cursor } from './level2-cursor.js';
import { restoreSplitText, splitText3D, splitWords3D } from './text-splitter.js';

const CHAPTERS = [
  { id: 1, title: 'EXTRACTION', hexBase: '#0A0908', hexCrest: '#2B1D13', hexRim: '#C5A880', rimRgb: '197, 168, 128' },
  { id: 2, title: 'THE STORY', hexBase: '#0D0B09', hexCrest: '#342215', hexRim: '#D9C3B0', rimRgb: '217, 195, 176' },
  { id: 3, title: 'CHRONICLE', hexBase: '#120E0B', hexCrest: '#3D2818', hexRim: '#E2C49A', rimRgb: '226, 196, 154' },
  { id: 4, title: 'ATELIER MENU', hexBase: '#0B0908', hexCrest: '#281B12', hexRim: '#C5A880', rimRgb: '197, 168, 128' },
  { id: 5, title: 'TASTING ROOM', hexBase: '#070605', hexCrest: '#312014', hexRim: '#D9C3B0', rimRgb: '217, 195, 176' },
];

function splitWordsOnly(el) {
  if (!el || el.dataset.wordsDone === '1') {
    return el ? [...el.querySelectorAll('.story-word')] : [];
  }
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', text);
  el.dataset.originalWords = text;
  el.dataset.wordsDone = '1';
  el.innerHTML = '';

  const words = text.split(' ');
  const nodes = [];
  words.forEach((word, idx) => {
    const span = document.createElement('span');
    span.className = 'story-word';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = word;
    el.appendChild(span);
    nodes.push(span);
    if (idx < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return nodes;
}

export function mountAtelierChoreography(rootEl, { lenis = null, enabled = true, skipPreloader = false } = {}) {
  const cleanups = [];
  const splitEls = [...rootEl.querySelectorAll('[data-split-3d]')];
  const storyCopyEl = rootEl.querySelector('[data-story-copy]');

  if (!enabled) {
    splitEls.forEach(restoreSplitText);
    if (storyCopyEl?.dataset.wordsDone === '1') {
      storyCopyEl.textContent = storyCopyEl.dataset.originalWords || storyCopyEl.textContent;
      delete storyCopyEl.dataset.wordsDone;
    }
    const preloader = rootEl.querySelector('.liquid-preloader');
    if (preloader) preloader.style.display = 'none';
    const canvas = document.getElementById('l2-webgl-canvas');
    if (canvas) canvas.style.display = 'none';

    gsap.set('.hud-chrome, [data-animate-hidden]', { autoAlpha: 1, opacity: 1, clearProps: 'transform' });
    gsap.set('.hero-curtain-shell', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set('.sticky-stage', { opacity: 1, clearProps: 'transform' });
    gsap.set('.h-gallery-track, .h-card, .story-glass-card, .parallax-col, .ledger-card', {
      clearProps: 'transform',
      opacity: 1,
    });
    return {
      getStats: () => ({ enabled: false, activeChapter: 1, progress: 0, pinSpacers: 0, webgl: null }),
      getJumpTarget: (chNum) => {
        const el = rootEl.querySelector(`[data-chapter="${chNum}"]`);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      },
      unmount: () => {},
    };
  }

  const canvas = document.getElementById('l2-webgl-canvas');
  if (canvas) canvas.style.display = 'block';

  // Split 3D headings & Story words once
  const heroChars = [];
  rootEl.querySelectorAll('.hero-title [data-split-3d]').forEach((el) => {
    heroChars.push(...splitText3D(el));
  });
  const sectionSplits = [];
  rootEl.querySelectorAll('.editorial-h2[data-split-3d]').forEach((el) => {
    sectionSplits.push({ el, chars: splitWords3D(el) });
  });
  const storyWords = splitWordsOnly(storyCopyEl);

  const horizontalState = { currentX: 0, maxTravelX: 0 };
  const parallaxState = { ys: [0, 0] };
  let webgl = null;
  let unmounted = false;

  let lastDocProgress = 0;

  // Code-split Three.js Level 3 Cinematic 3D Background + Silk Media Stage
  import('./webgl-stage.js').then(({ initWebGLStage }) => {
    if (unmounted) return;
    webgl = initWebGLStage({
      canvas,
      lenis,
      getHorizontalState: () => horizontalState,
      getParallaxY: (idx) => parallaxState.ys[idx] || 0,
      getDocProgress: () => lastDocProgress,
    });
    if (webgl && skipPreloader) {
      webgl.setHeroUniforms({ zoom: 1.0, clipInset: [0, 0, 0, 0], radiusPx: 0 });
    }
  });

  // Elements
  const preloaderEl = rootEl.querySelector('.liquid-preloader');
  const goldFillEl = rootEl.querySelector('.preloader-gold-fill');
  const counterEl = rootEl.querySelector('.preloader-counter');
  const curtainEl = rootEl.querySelector('[data-hero-curtain]');
  const heroMedia = rootEl.querySelector('.hero-media');
  const hiddenEls = rootEl.querySelectorAll('[data-animate-hidden]');

  const heroRunway = rootEl.querySelector('.chapter-runway--hero');
  const storyRunway = rootEl.querySelector('.chapter-runway--story');
  const chronicleRunway = rootEl.querySelector('.chapter-runway--chronicle');
  const menuSection = rootEl.querySelector('.menu-atelier-section');
  const visitRunway = rootEl.querySelector('.chapter-runway--visit');

  const heroStage = rootEl.querySelector('[data-chapter-stage="1"]');
  const storyStage = rootEl.querySelector('[data-chapter-stage="2"]');
  const chronicleStage = rootEl.querySelector('[data-chapter-stage="3"]');
  const visitStage = rootEl.querySelector('[data-chapter-stage="5"]');

  const storyCards = [...rootEl.querySelectorAll('[data-story-card]')];
  const hTrack = document.getElementById('h-gallery-track');
  const hViewport = rootEl.querySelector('.h-gallery-viewport');
  const hCards = [...rootEl.querySelectorAll('.h-card')];
  const chronicleStepEl = document.getElementById('chronicle-step-count');
  const chronicleBarEl = document.getElementById('chronicle-bar-fill');

  const parallaxCols = [...rootEl.querySelectorAll('[data-parallax-col]')];

  const hudDigitRail = document.getElementById('hud-digit-rail');
  const hudChapterName = document.getElementById('hud-chapter-name');
  const hudProgressFill = document.getElementById('hud-progress-fill');
  const hudPercent = document.getElementById('hud-percent');
  const hudNavLinks = [...rootEl.querySelectorAll('[data-jump-chapter]')];

  // Cached layout geometry (zero getBoundingClientRect inside gsap.ticker!)
  const metrics = {
    vh: window.innerHeight,
    maxDocScroll: 1,
    heroTop: 0,
    heroH: 0,
    storyTop: 0,
    storyH: 0,
    chronicleTop: 0,
    chronicleH: 0,
    menuTop: 0,
    menuH: 0,
    visitTop: 0,
    visitH: 0,
  };

  const measureLayout = () => {
    const sy = window.scrollY;
    metrics.vh = Math.max(1, window.innerHeight);
    metrics.maxDocScroll = Math.max(1, document.documentElement.scrollHeight - metrics.vh);

    const readBox = (el) => {
      if (!el) return { top: 0, height: metrics.vh };
      const r = el.getBoundingClientRect();
      return { top: r.top + sy, height: r.height };
    };

    const hB = readBox(heroRunway);
    const sB = readBox(storyRunway);
    const cB = readBox(chronicleRunway);
    const mB = readBox(menuSection);
    const vB = readBox(visitRunway);

    metrics.heroTop = hB.top;
    metrics.heroH = hB.height;
    metrics.storyTop = sB.top;
    metrics.storyH = sB.height;
    metrics.chronicleTop = cB.top;
    metrics.chronicleH = cB.height;
    metrics.menuTop = mB.top;
    metrics.menuH = mB.height;
    metrics.visitTop = vB.top;
    metrics.visitH = vB.height;

    if (hTrack && hViewport) {
      const vpW = hViewport.clientWidth;
      const trackW = hTrack.scrollWidth;
      horizontalState.maxTravelX = Math.max(0, trackW - vpW + 64);
    }

    webgl?.measure?.();
  };

  measureLayout();
  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measureLayout, 60);
  };
  window.addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    ro.disconnect();
  });

  // Initialize Level 2 Refined Precision Cursor
  cleanups.push(initLevel2Cursor(lenis));

  const ctx = gsap.context(() => {
    // 1. HERO PRELOADER & LIQUID CURTAIN REVEAL (H1)
    if (skipPreloader) {
      if (preloaderEl) preloaderEl.style.display = 'none';
      gsap.set(curtainEl, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
      gsap.set(heroMedia, { scale: 1 });
      gsap.set(heroChars, { rotateX: 0, yPercent: 0, opacity: 1 });
      gsap.set(hiddenEls, { autoAlpha: 1, y: 0 });
    } else {
      if (preloaderEl) preloaderEl.style.display = 'grid';
      const bootState = { counter: 0, zoom: 1.25, insetY: 0.36, insetX: 0.34, radius: 999 };
      const counterObj = { val: 0 };

      const heroTl = gsap.timeline({
        defaults: { ease: 'cinematic' },
        onComplete: () => {
          if (preloaderEl) preloaderEl.style.display = 'none';
        },
      });

      heroTl
        .fromTo(
          goldFillEl,
          { scaleX: 0 },
          { scaleX: 1, transformOrigin: 'left center', duration: 1.05, ease: 'power2.inOut' },
          0
        )
        .to(
          counterObj,
          {
            val: 100,
            duration: 1.05,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (counterEl) {
                counterEl.textContent = String(Math.round(counterObj.val)).padStart(2, '0');
              }
            },
          },
          0
        )
        .to('.preloader-pill', { scale: 0.92, autoAlpha: 0, duration: 0.24 }, 1.0)
        .to(preloaderEl, { autoAlpha: 0, duration: 0.35, ease: 'power2.out' }, 1.08)
        .fromTo(
          curtainEl,
          { clipPath: 'inset(36% 34% 36% 34% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.15 },
          1.08
        )
        .fromTo(heroMedia, { scale: 1.25 }, { scale: 1.0, duration: 1.3, ease: 'editorial' }, 1.08)
        .to(
          bootState,
          {
            zoom: 1.0,
            insetY: 0,
            insetX: 0,
            radius: 0,
            duration: 1.15,
            ease: 'cinematic',
            onUpdate: () => {
              webgl?.setHeroUniforms({
                zoom: bootState.zoom,
                clipInset: [bootState.insetY, bootState.insetX, bootState.insetY, bootState.insetX],
                radiusPx: bootState.radius,
              });
            },
          },
          1.08
        )
        .fromTo(
          heroChars,
          { rotateX: -72, yPercent: 115, opacity: 0 },
          { rotateX: 0, yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.018, ease: 'editorial' },
          1.38
        )
        .fromTo(
          hiddenEls,
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.08, ease: 'editorial' },
          1.62
        );
    }

    // Reveal editorial headings once upon entering viewport (lightweight word masks)
    sectionSplits.forEach(({ el, chars }) => {
      gsap.set(chars, { rotateX: -35, yPercent: 75, opacity: 0 });
      const stopGuard = createViewportGuard(el, {
        onEnter: () => {
          gsap.to(chars, {
            rotateX: 0,
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.045,
            ease: 'editorial',
            overwrite: 'auto',
          });
        },
        onLeave: () => {},
      });
      cleanups.push(stopGuard);
    });

    // Subtle magnetic CTAs & clamped 3D tilt on tasting ledger cards (desktop only)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      rootEl.querySelectorAll('[data-magnetic]').forEach((btn) => {
        const label = btn.querySelector('.magnetic-label') || btn;
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
        const lxTo = gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3.out' });
        const lyTo = gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3.out' });
        let rect = null;

        const enter = () => {
          rect = btn.getBoundingClientRect();
        };
        const move = (e) => {
          if (!rect) return;
          const dx = e.clientX - (rect.left + rect.width / 2);
          const dy = e.clientY - (rect.top + rect.height / 2);
          xTo(gsap.utils.clamp(-10, 10, dx * 0.24));
          yTo(gsap.utils.clamp(-10, 10, dy * 0.24));
          lxTo(gsap.utils.clamp(-5, 5, dx * 0.1));
          lyTo(gsap.utils.clamp(-5, 5, dy * 0.1));
        };
        const leave = () => {
          rect = null;
          gsap.to([btn, label], { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
        };

        btn.addEventListener('mouseenter', enter);
        btn.addEventListener('pointermove', move, { passive: true });
        btn.addEventListener('mouseleave', leave);
      });

      rootEl.querySelectorAll('[data-tilt-card]').forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rXTo = gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' });
        const rYTo = gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' });
        let rect = null;

        const enter = () => {
          rect = card.getBoundingClientRect();
        };
        const move = (e) => {
          if (!rect || !rect.width || !rect.height) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          rYTo(gsap.utils.clamp(-6, 6, nx * 12));
          rXTo(gsap.utils.clamp(-6, 6, -ny * 12));
        };
        const leave = () => {
          rect = null;
          gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.65, ease: 'power3.out', overwrite: 'auto' });
        };

        card.addEventListener('mouseenter', enter);
        card.addEventListener('pointermove', move, { passive: true });
        card.addEventListener('mouseleave', leave);
      });
    });
  }, rootEl);

  cleanups.push(() => ctx.revert());

  // 2. UNIFIED TICKER LOOP (Pure arithmetic from cached runway metrics — zero pin spacers)
  let activeChapter = 1;
  let lastPercent = -1;
  let smoothVel = 0;
  let lastScroll = lenis ? lenis.scroll : window.scrollY;
  let smoothHorizontalX = 0;
  let smoothStoryZoom = 1.04;
  const wordOpacities = new Float32Array(storyWords.length).fill(-1);
  let lastHeroA = -1;
  let lastStoryA = -1;
  let lastChronA = -1;

  const updateHUD = (nextChapter, docProgress) => {
    const clampedPct = Math.round(gsap.utils.clamp(0, 1, docProgress) * 100);
    if (clampedPct !== lastPercent) {
      lastPercent = clampedPct;
      if (hudPercent) hudPercent.textContent = `${String(clampedPct).padStart(2, '0')}%`;
      if (hudProgressFill) hudProgressFill.style.transform = `scaleX(${gsap.utils.clamp(0, 1, docProgress)})`;
    }

    if (nextChapter !== activeChapter) {
      activeChapter = nextChapter;
      const meta = CHAPTERS[activeChapter - 1] || CHAPTERS[0];
      if (hudChapterName) hudChapterName.textContent = meta.title;
      if (hudDigitRail) {
        gsap.to(hudDigitRail, { yPercent: -(activeChapter - 1) * 20, duration: 0.45, ease: 'editorial', overwrite: 'auto' });
      }
      hudNavLinks.forEach((lnk) => {
        lnk.classList.toggle('is-active', Number(lnk.dataset.jumpChapter) === activeChapter);
      });
      webgl?.setThemeColors(meta.hexBase, meta.hexCrest, meta.hexRim);
      document.documentElement.style.setProperty('--rim-rgb', meta.rimRgb);
    }
  };

  const tick = () => {
    const sy = lenis ? lenis.scroll : window.scrollY;
    const rawDelta = sy - lastScroll;
    lastScroll = sy;
    const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : rawDelta;
    smoothVel += (gsap.utils.clamp(-16, 16, sourceVel) - smoothVel) * 0.12;

    const vh = metrics.vh;
    const docProgress = gsap.utils.clamp(0, 1, sy / metrics.maxDocScroll);
    lastDocProgress = docProgress;

    // Chapter 01 Hero depth transition (clean dissolve into 3D Fresnel terrain before Chapter 02 rises)
    const heroMaxTravel = Math.max(1, metrics.heroH - vh);
    const heroExitP = gsap.utils.clamp(0, 1, (sy - heroMaxTravel * 0.25) / Math.max(1, vh * 0.34));
    const heroAlpha = 1 - heroExitP;
    if (heroStage && Math.abs(heroAlpha - lastHeroA) > 0.002) {
      lastHeroA = heroAlpha;
      heroStage.style.opacity = String(heroAlpha.toFixed(3));
      heroStage.style.pointerEvents = heroAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha(heroRunway, heroAlpha);

    // Chapter 02 Story: rises cleanly from 3D terrain
    const storyRel = sy - metrics.storyTop;
    const storyTravel = Math.max(1, metrics.storyH - vh);
    const storyFadeIn = gsap.utils.clamp(0, 1, (storyRel + vh * 0.22) / (vh * 0.34));
    const storyFadeOut = gsap.utils.clamp(0, 1, (sy - (metrics.storyTop + storyTravel * 0.62)) / (vh * 0.34));
    const storyAlpha = storyFadeIn * (1 - storyFadeOut);

    if (storyStage && Math.abs(storyAlpha - lastStoryA) > 0.002) {
      lastStoryA = storyAlpha;
      storyStage.style.opacity = String(storyAlpha.toFixed(3));
      storyStage.style.pointerEvents = storyAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha(storyRunway, storyAlpha);

    const storyP = gsap.utils.clamp(0, 1, storyRel / Math.max(1, storyTravel * 0.68));
    const targetZoom = 1.04 + storyP * 0.14;
    smoothStoryZoom += (targetZoom - smoothStoryZoom) * 0.12;
    webgl?.setStoryUniforms({ zoom: smoothStoryZoom, panY: (storyP - 0.5) * 0.045 });

    // Variable word highlight (0.14 -> 1.0, dirty-checked)
    const wordTotal = storyWords.length;
    if (wordTotal > 0 && storyAlpha > 0.01) {
      const litSpan = 0.08 + storyP * 0.72;
      for (let i = 0; i < wordTotal; i++) {
        const wStart = (i / wordTotal) * 0.72;
        const wP = gsap.utils.clamp(0, 1, (litSpan - wStart) / 0.12);
        const op = Number((0.14 + wP * 0.86).toFixed(3));
        if (Math.abs(op - wordOpacities[i]) > 0.002) {
          wordOpacities[i] = op;
          storyWords[i].style.opacity = String(op);
        }
      }
    }

    // Staggered glass cards inside Story
    if (storyAlpha > 0.01) {
      storyCards.forEach((card, i) => {
        const start = i * 0.16;
        const cP = gsap.utils.clamp(0, 1, (storyP - start) / 0.36);
        const yOffset = (1 - cP) * (46 + i * 16);
        card.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0)`;
        card.style.opacity = String((0.15 + cP * 0.85).toFixed(3));
      });
    }

    // Chapter 03 Chronicle Horizontal Gallery (Zero pin spacers!)
    const chronRel = sy - metrics.chronicleTop;
    const chronTravel = Math.max(1, metrics.chronicleH - vh);
    const chronFadeIn = gsap.utils.clamp(0, 1, (chronRel + vh * 0.32) / (vh * 0.36));
    const chronAlpha = chronFadeIn;

    if (chronicleStage && Math.abs(chronAlpha - lastChronA) > 0.002) {
      lastChronA = chronAlpha;
      chronicleStage.style.opacity = String(chronAlpha.toFixed(3));
      chronicleStage.style.pointerEvents = chronAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha(chronicleRunway, chronAlpha);

    const hP = gsap.utils.clamp(0, 1, (chronRel - vh * 0.05) / Math.max(1, chronTravel * 0.86));
    const targetHX = -horizontalState.maxTravelX * hP;
    smoothHorizontalX += (targetHX - smoothHorizontalX) * 0.14;
    horizontalState.currentX = smoothHorizontalX;

    if (hTrack) {
      hTrack.style.transform = `translate3d(${smoothHorizontalX.toFixed(2)}px, 0, 0)`;
    }

    const skewDeg = gsap.utils.clamp(-4.5, 4.5, smoothVel * 0.32);
    hCards.forEach((card, idx) => {
      card.style.transform = `skewX(${skewDeg.toFixed(2)}deg)`;
      const cardShift = (hP - idx / Math.max(1, hCards.length - 1)) * 0.08;
      webgl?.setHorizontalCardPan(idx, gsap.utils.clamp(-0.08, 0.08, cardShift));
    });

    if (chronicleBarEl) {
      chronicleBarEl.style.transform = `scaleX(${hP.toFixed(4)})`;
    }
    if (chronicleStepEl) {
      const moveIdx = Math.min(4, Math.max(1, Math.floor(hP * 3.99) + 1));
      chronicleStepEl.textContent = `${String(moveIdx).padStart(2, '0')} — 04`;
    }

    // Chapter 04 Atelier Parallax Plates
    const menuCenter = metrics.menuTop + metrics.menuH * 0.45;
    const menuViewProgress = gsap.utils.clamp(-1, 1, (sy + vh * 0.5 - menuCenter) / Math.max(1, vh));
    parallaxCols.forEach((col, idx) => {
      const amp = Number(col.dataset.parallaxCol || 0);
      const yShift = menuViewProgress * amp;
      parallaxState.ys[idx] = yShift;
      col.style.transform = `translate3d(0, ${yShift.toFixed(2)}px, 0)`;
      webgl?.setParallaxPan(idx, menuViewProgress * 0.045 * (idx === 0 ? -1 : 1));
    });

    // Determine Active Chapter 1..5 cleanly
    let nextChapter = 1;
    if (sy >= metrics.visitTop - vh * 0.35) nextChapter = 5;
    else if (sy >= metrics.menuTop - vh * 0.45) nextChapter = 4;
    else if (sy >= metrics.chronicleTop - vh * 0.15) nextChapter = 3;
    else if (sy >= metrics.storyTop - vh * 0.15) nextChapter = 2;

    updateHUD(nextChapter, docProgress);
  };

  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  return {
    getStats: () => ({
      enabled: true,
      activeChapter,
      progress: Number((lastPercent / 100).toFixed(2)),
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      hudChapter: hudChapterName?.textContent || '',
      hudPercent: hudPercent?.textContent || '',
      horizontalX: Number(smoothHorizontalX.toFixed(2)),
      storyFirstWordOpacity: storyWords[0] ? Number(storyWords[0].style.opacity || 0.14) : null,
      storyLastWordOpacity: storyWords.length
        ? Number(storyWords[storyWords.length - 1].style.opacity || 0.14)
        : null,
      parallaxLeftY: Number((parallaxState.ys[0] || 0).toFixed(2)),
      parallaxRightY: Number((parallaxState.ys[1] || 0).toFixed(2)),
      webgl: webgl ? webgl.getStats() : null,
    }),
    getJumpTarget: (chNum) => {
      const vh = metrics.vh;
      if (chNum === 1) return 0;
      if (chNum === 2) return metrics.storyTop + Math.max(0, (metrics.storyH - vh) * 0.55);
      if (chNum === 3) return metrics.chronicleTop + Math.max(0, (metrics.chronicleH - vh) * 0.45);
      if (chNum === 4) return metrics.menuTop - 20;
      return metrics.visitTop + Math.max(0, (metrics.visitH - vh) * 0.6);
    },
    refresh: measureLayout,
    unmount: () => {
      unmounted = true;
      webgl?.destroy();
      webgl = null;
      cleanups.forEach((fn) => fn());
    },
  };
}
