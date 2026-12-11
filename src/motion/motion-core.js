import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, Flip, CustomEase);

// Signature Easing Curves (No generic linear or default eases)
CustomEase.create('cinematic', '0.76, 0, 0.24, 1');     // Curtains, masks, clip-paths
CustomEase.create('editorial', '0.16, 1, 0.3, 1');      // Typography, card reveals
CustomEase.create('snapBack', '0.34, 1.56, 0.64, 1');   // Subtle tactile UI settles

export function initMotionCore({ enabled = true } = {}) {
  // Strictly disable native CSS smooth scroll to prevent scroll fighting
  document.documentElement.style.scrollBehavior = 'auto';

  if (!enabled) {
    document.documentElement.setAttribute('data-motion', 'off');
    return { lenis: null, enabled: false, destroy: () => {} };
  }

  document.documentElement.setAttribute('data-motion', 'on');

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    infinite: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return {
    lenis,
    enabled: true,
    destroy: () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    },
  };
}

export function createViewportGuard(element, { onEnter, onLeave }) {
  const observer = new IntersectionObserver(
    ([entry]) => (entry.isIntersecting ? onEnter() : onLeave()),
    { rootMargin: '100px 0px' }
  );
  observer.observe(element);
  return () => observer.disconnect();
}

export function createPointerEngine() {
  const state = {
    tx: window.innerWidth / 2,
    ty: window.innerHeight / 2,
    cx: window.innerWidth / 2,
    cy: window.innerHeight / 2,
    active: false,
  };
  const onMove = (e) => {
    state.tx = e.clientX;
    state.ty = e.clientY;
    state.active = true;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return {
    state,
    step: (ease = 0.14) => {
      state.cx += (state.tx - state.cx) * ease;
      state.cy += (state.ty - state.cy) * ease;
    },
    destroy: () => window.removeEventListener('pointermove', onMove),
  };
}
