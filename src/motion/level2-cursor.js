import gsap from 'gsap';

/**
 * 4-Layer Physics & Spotlight Cursor Engine
 * 1. Vector-aligned spring core (velocity angle + aerodynamic squash/stretch)
 * 2. Scroll-HUD morphing ring (progress 0..100%, SCROLL ↓/↑, TOP ↑, [data-cursor] pills)
 * 3. Ambient cursor spotlight (--mx, --my CSS vars)
 * 4. Damped hover-preview portal ([data-cursor-img], ease 0.09, ±6deg rotateZ)
 */
export function initLevel2Cursor(lenis) {
  const mm = gsap.matchMedia();

  mm.add('(hover: hover) and (pointer: fine)', () => {
    const el = document.querySelector('.l2-cursor');
    const core = document.querySelector('.l2-cursor-core');
    const ring = document.querySelector('.l2-ring-progress');
    const label = document.querySelector('.l2-cursor-label');
    const portal = document.querySelector('.l2-cursor-portal');
    const portalImg = document.querySelector('.l2-portal-img');
    if (!el || !core || !ring || !label) return;

    document.body.classList.add('l2-cursor-active');
    const CIRC = 138.23;
    const cleanups = [];
    const rootStyle = document.documentElement.style;

    const state = {
      tx: window.innerWidth / 2,
      ty: window.innerHeight / 2,
      cx: window.innerWidth / 2,
      cy: window.innerHeight / 2,
      px: window.innerWidth / 2,
      py: window.innerHeight / 2,
      vx: 0,
      vy: 0,
      angle: 0,
      smoothScaleX: 1,
      smoothScaleY: 1,
      smoothVel: 0,
      lastNativeY: window.scrollY,
      lastProgress: -1,
      hoverMode: null,
      portalOpen: false,
      scrollIdle: true,
      scrollTimer: null,
    };

    const onMove = (e) => {
      state.tx = e.clientX;
      state.ty = e.clientY;
      gsap.to(el, { opacity: 1, duration: 0.22, overwrite: 'auto' });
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

    // Layer 4: Damped Hover-Preview Portal ([data-cursor-img])
    if (portal && portalImg) {
      document.querySelectorAll('[data-cursor-img]').forEach((node) => {
        const onEnter = () => {
          const src = node.dataset.cursorImg;
          if (!src) return;
          if (portalImg.getAttribute('src') !== src) portalImg.setAttribute('src', src);
          state.portalOpen = true;
          portal.classList.add('is-open');
          gsap.to(portal, {
            opacity: 1,
            clipPath: 'inset(0% 0% 0% 0% round 12px)',
            duration: 0.42,
            ease: 'editorial',
            overwrite: 'auto',
          });
        };
        const onLeave = () => {
          state.portalOpen = false;
          portal.classList.remove('is-open');
          gsap.to(portal, {
            opacity: 0,
            clipPath: 'inset(12% 12% 12% 12% round 12px)',
            duration: 0.3,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };
        node.addEventListener('mouseenter', onEnter);
        node.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          node.removeEventListener('mouseenter', onEnter);
          node.removeEventListener('mouseleave', onLeave);
        });
      });
    }

    const tick = () => {
      const prevCx = state.cx;
      const prevCy = state.cy;
      state.cx += (state.tx - state.cx) * 0.18;
      state.cy += (state.ty - state.cy) * 0.18;

      // Layer 1: Vector velocity + aerodynamic squash-and-stretch
      state.vx = state.cx - prevCx;
      state.vy = state.cy - prevCy;
      const rawSpeed = Math.hypot(state.vx, state.vy);
      const speedNorm = gsap.utils.clamp(0, 0.45, rawSpeed * 0.018);

      const isBadge = Boolean(state.hoverMode) || el.classList.contains('is-scroll-badge');
      if (!isBadge && rawSpeed > 0.6) {
        state.angle = (Math.atan2(state.vy, state.vx) * 180) / Math.PI;
      } else if (isBadge) {
        state.angle += (0 - state.angle) * 0.25;
      }

      const targetScaleX = isBadge ? 1 : 1 + speedNorm;
      const targetScaleY = isBadge ? 1 : Math.max(0.65, 1 - speedNorm * 0.4);
      state.smoothScaleX += (targetScaleX - state.smoothScaleX) * 0.28;
      state.smoothScaleY += (targetScaleY - state.smoothScaleY) * 0.28;

      gsap.set(core, {
        rotation: state.angle,
        scaleX: state.smoothScaleX,
        scaleY: state.smoothScaleY,
        force3D: true,
      });

      // Layer 3: Ambient cursor spotlight (--mx, --my)
      rootStyle.setProperty('--mx', `${state.cx.toFixed(1)}px`);
      rootStyle.setProperty('--my', `${state.cy.toFixed(1)}px`);

      // Layer 4: Heavier inertia portal (ease: 0.09) + velocity rotateZ (±6deg)
      if (portal && state.portalOpen) {
        state.px += (state.tx - state.px) * 0.09;
        state.py += (state.ty - state.py) * 0.09;
        const rotZ = gsap.utils.clamp(-6, 6, (state.tx - state.px) * 0.08);
        gsap.set(portal, {
          x: state.px + 28,
          y: state.py - 125,
          rotation: rotZ,
          force3D: true,
        });
      }

      // Layer 2: Scroll-HUD Ring & directional badge
      const nativeDelta = window.scrollY - state.lastNativeY;
      state.lastNativeY = window.scrollY;
      const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta;
      const rawVel = gsap.utils.clamp(-18, 18, sourceVel);
      state.smoothVel += (rawVel - state.smoothVel) * (Math.abs(rawVel) < 0.1 ? 0.28 : 0.16);
      const absVel = Math.abs(state.smoothVel);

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

      gsap.set(el, {
        x: state.cx,
        y: state.cy,
        xPercent: -50,
        yPercent: -50,
        force3D: true,
      });
    };

    gsap.ticker.add(tick);
    return () => {
      clearTimeout(state.scrollTimer);
      gsap.ticker.remove(tick);
      cleanups.forEach((fn) => fn());
      document.body.classList.remove('l2-cursor-active');
      el.classList.remove('is-pill', 'is-magnetic', 'is-scroll-badge');
      gsap.set(el, { opacity: 0, clearProps: 'transform' });
      if (portal) gsap.set(portal, { opacity: 0, clearProps: 'transform' });
    };
  });

  return () => mm.revert();
}
