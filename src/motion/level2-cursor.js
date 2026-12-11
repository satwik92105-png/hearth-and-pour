import gsap from 'gsap';

/**
 * Level 2 Scroll-Aware Morphing Cursor HUD
 * Desktop fine-pointer only via gsap.matchMedia().
 * Tracks Lenis scroll progress (radial SVG ring), velocity stretch,
 * scroll direction ("SCROLL ↓" / "SCROLL ↑" / "TOP ↑"), 180ms idle settle,
 * and context-aware [data-cursor] pills.
 */
export function initLevel2Cursor(lenis) {
  const mm = gsap.matchMedia();

  mm.add('(hover: hover) and (pointer: fine)', () => {
    const el = document.querySelector('.l2-cursor');
    const ring = document.querySelector('.l2-ring-progress');
    const label = document.querySelector('.l2-cursor-label');
    if (!el || !ring || !label) return;

    document.body.classList.add('l2-cursor-active');
    const CIRC = 138.23;
    const cleanups = [];
    const state = {
      tx: window.innerWidth / 2,
      ty: window.innerHeight / 2,
      cx: window.innerWidth / 2,
      cy: window.innerHeight / 2,
      smoothVel: 0,
      lastNativeY: window.scrollY,
      lastProgress: -1,
      lastSetX: -999,
      lastSetY: -999,
      lastScaleY: 1,
      hoverMode: null,
      scrollIdle: true,
      scrollTimer: null,
    };

    const onMove = (e) => {
      state.tx = e.clientX;
      state.ty = e.clientY;
      gsap.to(el, { opacity: 1, duration: 0.25, overwrite: 'auto' });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => window.removeEventListener('pointermove', onMove));

    const setMode = (mode, text = '') => {
      state.hoverMode = mode;
      el.classList.toggle('is-pill', Boolean(mode && mode !== 'magnetic'));
      el.classList.toggle('is-magnetic', mode === 'magnetic');
      if (mode) el.classList.remove('is-scroll-badge');
      label.textContent = mode === 'magnetic' ? '' : text;
    };

    const labelMap = {
      view: 'VIEW',
      explore: 'EXPLORE',
      drag: '← DRAG →',
      play: 'PLAY ▶',
      taste: 'TASTE',
      magnetic: '',
    };

    document.querySelectorAll('[data-cursor]').forEach((node) => {
      const type = node.dataset.cursor;
      const onEnter = () => setMode(type, labelMap[type] ?? type.toUpperCase());
      const onLeave = () => setMode(null, '');
      node.addEventListener('mouseenter', onEnter);
      node.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        node.removeEventListener('mouseenter', onEnter);
        node.removeEventListener('mouseleave', onLeave);
      });
    });

    document.querySelectorAll('[data-cursor-theme]').forEach((section) => {
      const theme = section.dataset.cursorTheme;
      const onEnter = () => el.setAttribute('data-theme', theme);
      const onLeave = () => el.removeAttribute('data-theme');
      section.addEventListener('mouseenter', onEnter);
      section.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        section.removeEventListener('mouseenter', onEnter);
        section.removeEventListener('mouseleave', onLeave);
      });
    });

    const tick = () => {
      state.cx += (state.tx - state.cx) * 0.16;
      state.cy += (state.ty - state.cy) * 0.16;

      const nativeDelta = window.scrollY - state.lastNativeY;
      state.lastNativeY = window.scrollY;
      const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta;
      const rawVel = gsap.utils.clamp(-18, 18, sourceVel);
      state.smoothVel += (rawVel - state.smoothVel) * 0.14;
      const absVel = Math.abs(state.smoothVel);

      // Update radial scroll progress ring only when progress changes
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = gsap.utils.clamp(
        0,
        1,
        lenis && lenis.limit > 0 ? lenis.progress : window.scrollY / maxScroll
      );
      if (Math.abs(progress - state.lastProgress) > 0.0002) {
        state.lastProgress = progress;
        ring.style.strokeDashoffset = String(CIRC * (1 - progress));
      }

      if (absVel > 0.45) {
        state.scrollIdle = false;
        clearTimeout(state.scrollTimer);
        state.scrollTimer = setTimeout(() => {
          state.scrollIdle = true;
        }, 180);
      }

      if (!state.hoverMode) {
        if (absVel > 0.45 && !state.scrollIdle) {
          el.classList.add('is-scroll-badge');
          label.textContent = state.smoothVel > 0 ? 'SCROLL ↓' : 'SCROLL ↑';
        } else if (progress < 0.02) {
          el.classList.add('is-scroll-badge');
          label.textContent = 'SCROLL ↓';
        } else if (progress > 0.94) {
          el.classList.add('is-scroll-badge');
          label.textContent = 'TOP ↑';
        } else {
          el.classList.remove('is-scroll-badge');
          label.textContent = '';
        }
      }

      const stretchY = state.hoverMode ? 1 : 1 + gsap.utils.clamp(0, 0.28, absVel * 0.018);
      const stretchX = state.hoverMode ? 1 : Math.max(0.86, 1 / Math.sqrt(stretchY));

      if (
        Math.abs(state.cx - state.lastSetX) > 0.05 ||
        Math.abs(state.cy - state.lastSetY) > 0.05 ||
        Math.abs(stretchY - state.lastScaleY) > 0.002
      ) {
        state.lastSetX = state.cx;
        state.lastSetY = state.cy;
        state.lastScaleY = stretchY;
        gsap.set(el, {
          x: state.cx,
          y: state.cy,
          xPercent: -50,
          yPercent: -50,
          scaleX: stretchX,
          scaleY: stretchY,
          force3D: true,
        });
      }
    };

    gsap.ticker.add(tick);
    return () => {
      clearTimeout(state.scrollTimer);
      gsap.ticker.remove(tick);
      cleanups.forEach((fn) => fn());
      el.classList.remove('is-pill', 'is-magnetic', 'is-scroll-badge');
      gsap.set(el, { opacity: 0, clearProps: 'transform' });
      document.body.classList.remove('l2-cursor-active');
    };
  });

  return () => mm.revert();
}
