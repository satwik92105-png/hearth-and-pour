import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from './motion-core.js';

const AMBIENT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const AMBIENT_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uScrollVelocity;
  uniform vec3 uThemeColorA;
  uniform vec3 uThemeColorB;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float dist = distance(uv, uMouse);
    float pointerWarp = smoothstep(0.52, 0.0, dist) * 0.14;
    float energy = 1.0 + clamp(abs(uScrollVelocity) * 0.14, 0.0, 1.25);

    float n1 = noise(uv * 2.8 + vec2(uTime * 0.065 * energy, -uTime * 0.04));
    float n2 = noise(uv * 5.2 - vec2(uTime * 0.045, n1 * 1.35) + pointerWarp);
    float mixVal = smoothstep(0.24, 0.88, n1 * 0.56 + n2 * 0.44 + pointerWarp);

    vec3 col = mix(uThemeColorA, uThemeColorB, mixVal * 0.62);
    // Gentle nocturnal vignette toward screen corners
    float vig = smoothstep(1.05, 0.25, distance(uv, vec2(0.5)));
    col *= mix(0.68, 1.0, vig);
    float grain = (hash(uv * 512.0 + fract(uTime)) - 0.5) * 0.025;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

const PLANE_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Smooth cloth/silk flex along Y proportional to clamped scroll velocity
    float wave = sin(uv.x * 3.14159265) * uScrollVelocity * 0.065;
    float dist = distance(uv, uHoverUv);
    float bulge = smoothstep(0.45, 0.0, dist) * uHover * 0.028;
    pos.y += wave;
    pos.z += bulge;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PLANE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform vec2 uPlaneSize;
  uniform float uTexAspect;
  uniform float uRadiusPx;
  uniform vec4 uClipInset; // top, right, bottom, left (0..0.5)
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, float planeAspect, float texAspect) {
    vec2 s = vec2(1.0);
    if (planeAspect > texAspect) {
      s.y = texAspect / planeAspect;
    } else {
      s.x = planeAspect / texAspect;
    }
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    // 1. Rounded-box SDF mask + optional inset curtain wipe
    vec2 pPx = (vUv - 0.5) * uPlaneSize;
    vec2 insetHorizontal = vec2(uClipInset.w + uClipInset.y, uClipInset.x + uClipInset.z);
    vec2 centerShift = vec2(uClipInset.w - uClipInset.y, uClipInset.z - uClipInset.x) * 0.5 * uPlaneSize;
    vec2 activeSize = max(vec2(2.0), uPlaneSize * (1.0 - insetHorizontal));
    float maxR = min(uRadiusPx, min(activeSize.x, activeSize.y) * 0.5);
    vec2 halfSize = activeSize * 0.5 - vec2(maxR);
    vec2 d = abs(pPx - centerShift) - halfSize;
    float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - maxR;
    float cornerAlpha = 1.0 - smoothstep(-1.0, 1.0, sdf);
    if (cornerAlpha <= 0.001 || uOpacity <= 0.001) discard;

    // 2. Object-cover UVs + cover zoom + counter-parallax pan
    float planeAspect = uPlaneSize.x / max(1.0, uPlaneSize.y);
    vec2 uv = coverUv(vUv, planeAspect, max(0.01, uTexAspect));
    uv = (uv - 0.5) / max(0.01, uZoom) + 0.5 + uPan;

    // 3. Damped hover liquid ripple & chromatic silk dispersion
    float dist = distance(vUv, uHoverUv);
    float ripple = sin(dist * 24.0 - uTime * 4.5) * smoothstep(0.42, 0.0, dist) * uHover * 0.01;
    vec2 dir = normalize(vUv - uHoverUv + 0.0001);
    uv += dir * ripple;

    float rgbShift = abs(uScrollVelocity) * 0.007 + uHover * 0.0022;
    float r = texture2D(uTexture, clamp(uv + vec2(rgbShift, 0.0), 0.001, 0.999)).r;
    float g = texture2D(uTexture, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(uTexture, clamp(uv - vec2(rgbShift, 0.0), 0.001, 0.999)).b;

    gl_FragColor = vec4(r, g, b, uOpacity * cornerAlpha);
  }
`;

export function initWebGLStage({ canvas, lenis, getHorizontalState, getParallaxY }) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(
    -window.innerWidth / 2,
    window.innerWidth / 2,
    window.innerHeight / 2,
    -window.innerHeight / 2,
    -200,
    200
  );
  camera.position.z = 50;

  // Ambient liquid obsidian + warm champagne gradient shader
  const ambientUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScrollVelocity: { value: 0 },
    uThemeColorA: { value: new THREE.Color('#0A0908') },
    uThemeColorB: { value: new THREE.Color('#47311E') },
  };
  const targetColorA = new THREE.Color('#0A0908');
  const targetColorB = new THREE.Color('#47311E');

  const ambientGeo = new THREE.PlaneGeometry(2, 2);
  const ambientMat = new THREE.ShaderMaterial({
    vertexShader: AMBIENT_VERT,
    fragmentShader: AMBIENT_FRAG,
    uniforms: ambientUniforms,
    depthWrite: false,
    depthTest: false,
  });
  const ambientMesh = new THREE.Mesh(ambientGeo, ambientMat);
  ambientMesh.frustumCulled = false;
  ambientMesh.renderOrder = -10;
  scene.add(ambientMesh);

  // Subdivided Silk Planes mapped to parent media frames for pixel-exact clipped rounded corners
  const sharedGeo = new THREE.PlaneGeometry(1, 1, 28, 28);
  const texLoader = new THREE.TextureLoader();
  const planes = [];
  const cleanups = [];

  const runwayMap = new Map();
  document.querySelectorAll('.chapter-runway').forEach((rw) => {
    runwayMap.set(rw, { docTop: 0, height: 0, stageAlpha: 1 });
  });

  const imgEls = [...document.querySelectorAll('[data-webgl-img]')];
  imgEls.forEach((el) => {
    const src = el.getAttribute('src');
    if (!src) return;

    const kind = el.dataset.webglImg || 'default';
    const isHero = kind === 'hero';
    const isStory = kind === 'story';
    const isHorizontal = kind === 'gallery';
    const isParallax = kind === 'parallax';
    const parallaxIdx = isParallax ? Number(el.dataset.parallaxIdx || 0) : -1;

    const frameEl =
      el.closest('.hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap') ||
      el.parentElement;
    const runwayEl = el.closest('.chapter-runway');

    const radiusPx = isHorizontal || isParallax ? 14 : 0;

    const uniforms = {
      uTexture: { value: new THREE.Texture() },
      uScrollVelocity: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: isHero ? 1.25 : isStory ? 1.06 : isHorizontal ? 1.18 : 1.14 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: 1.0 },
      uRadiusPx: { value: radiusPx },
      uClipInset: { value: new THREE.Vector4(0, 0, 0, 0) },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: PLANE_VERT,
      fragmentShader: PLANE_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.renderOrder = isHero ? 2 : isStory ? 3 : isHorizontal ? 4 : 5;
    mesh.visible = true;
    scene.add(mesh);

    const record = {
      el,
      frameEl,
      runwayEl,
      kind,
      isHero,
      isStory,
      isHorizontal,
      isParallax,
      parallaxIdx,
      mesh,
      mat,
      uniforms,
      inViewport: true,
      ready: false,
      baseLeft: 0,
      docTop: 0,
      stageLeft: 0,
      stageTop: 0,
      width: 0,
      height: 0,
      chapterAlpha: isHero ? 1 : 0,
      targetHover: 0,
    };

    texLoader.load(src, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.NoColorSpace;
      uniforms.uTexture.value = tex;
      if (tex.image?.width && tex.image?.height) {
        uniforms.uTexAspect.value = tex.image.width / tex.image.height;
      }
      renderer.initTexture(tex);
      record.ready = true;
      uniforms.uOpacity.value = 1;
      el.style.opacity = '0';
    });

    const hoverTarget = el.closest('[data-webgl-hover]') || frameEl;
    if (hoverTarget) {
      let cachedBox = null;
      const onEnter = () => {
        cachedBox = hoverTarget.getBoundingClientRect();
        record.targetHover = 1;
      };
      const onMove = (e) => {
        if (!cachedBox || cachedBox.width === 0 || cachedBox.height === 0) return;
        const ux = gsap.utils.clamp(0, 1, (e.clientX - cachedBox.left) / cachedBox.width);
        const uy = gsap.utils.clamp(0, 1, 1 - (e.clientY - cachedBox.top) / cachedBox.height);
        uniforms.uHoverUv.value.set(ux, uy);
      };
      const onLeave = () => {
        cachedBox = null;
        record.targetHover = 0;
      };
      hoverTarget.addEventListener('mouseenter', onEnter);
      hoverTarget.addEventListener('pointermove', onMove, { passive: true });
      hoverTarget.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        hoverTarget.removeEventListener('mouseenter', onEnter);
        hoverTarget.removeEventListener('pointermove', onMove);
        hoverTarget.removeEventListener('mouseleave', onLeave);
      });
    }

    const observeTarget = runwayEl || frameEl;
    cleanups.push(
      createViewportGuard(observeTarget, {
        onEnter: () => {
          record.inViewport = true;
        },
        onLeave: () => {
          record.inViewport = false;
        },
      })
    );

    planes.push(record);
  });

  // Measure ONLY on init/resize (never inside ticker)
  const measurePlanes = () => {
    const sy = window.scrollY;
    const sx = window.scrollX;
    const vh = window.innerHeight;
    const hState = getHorizontalState ? getHorizontalState() : null;

    runwayMap.forEach((metrics, rw) => {
      const r = rw.getBoundingClientRect();
      metrics.docTop = r.top + sy;
      metrics.height = r.height;
    });

    planes.forEach((p) => {
      const r = p.frameEl.getBoundingClientRect();
      p.width = r.width;
      p.height = r.height;
      p.uniforms.uPlaneSize.value.set(Math.max(1, r.width), Math.max(1, r.height));

      if (p.runwayEl) {
        const rwMetrics = runwayMap.get(p.runwayEl);
        const stageEl = p.frameEl.closest('.sticky-stage');
        const stageRect = stageEl ? stageEl.getBoundingClientRect() : r;
        p.stageLeft = r.left - (p.isHorizontal && hState ? hState.currentX || 0 : 0);
        p.stageTop = r.top - stageRect.top;
        p.docTop = rwMetrics ? rwMetrics.docTop : r.top + sy;
        p.maxTravel = rwMetrics ? Math.max(0, rwMetrics.height - vh) : 0;
      } else {
        const extraY = p.isParallax && getParallaxY ? getParallaxY(p.parallaxIdx) : 0;
        p.baseLeft = r.left + sx;
        p.docTop = r.top + sy - extraY;
      }
    });
  };

  measurePlanes();
  renderer.compile(scene, camera);

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      measurePlanes();
  renderer.compile(scene, camera);
    }, 60);
  };
  window.addEventListener('resize', onResize, { passive: true });
  cleanups.push(() => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
  });

  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => ro.disconnect());

  // Mouse state for ambient liquid wave
  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5 };
  const onPointerMove = (e) => {
    mouse.tx = e.clientX / Math.max(1, window.innerWidth);
    mouse.ty = 1 - e.clientY / Math.max(1, window.innerHeight);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  cleanups.push(() => window.removeEventListener('pointermove', onPointerMove));

  let tabHidden = document.hidden;
  const onVisibility = () => {
    tabHidden = document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibility);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

  let smoothVel = 0;
  let lastNativeY = window.scrollY;
  let active = true;
  const startTime = performance.now();

  const tick = () => {
    if (!active || tabHidden) return;

    const elapsed = (performance.now() - startTime) * 0.001;
    const sy = lenis ? lenis.scroll : window.scrollY;
    const nativeDelta = sy - lastNativeY;
    lastNativeY = sy;

    const rawVel = gsap.utils.clamp(
      -1,
      1,
      (lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta) / 14
    );
    smoothVel += (rawVel - smoothVel) * 0.1;

    mouse.cx += (mouse.tx - mouse.cx) * 0.08;
    mouse.cy += (mouse.ty - mouse.cy) * 0.08;

    // Continuous THREE.Color.lerp toward active chapter palette
    ambientUniforms.uThemeColorA.value.lerp(targetColorA, 0.06);
    ambientUniforms.uThemeColorB.value.lerp(targetColorB, 0.06);
    ambientUniforms.uTime.value = elapsed;
    ambientUniforms.uMouse.value.set(mouse.cx, mouse.cy);
    ambientUniforms.uScrollVelocity.value = smoothVel;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const hState = getHorizontalState ? getHorizontalState() : null;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (!p.ready || !p.inViewport || p.width === 0 || p.height === 0) {
        p.mesh.visible = false;
        continue;
      }

      let vpLeft = p.baseLeft;
      let vpTop = 0;

      if (p.runwayEl) {
        const rel = sy - p.docTop;
        const stickyShift = rel < 0 ? -rel : rel > p.maxTravel ? p.maxTravel - rel : 0;
        vpLeft = p.stageLeft + (p.isHorizontal && hState ? hState.currentX || 0 : 0);
        vpTop = p.stageTop + stickyShift;
      } else {
        const extraY = p.isParallax && getParallaxY ? getParallaxY(p.parallaxIdx) : 0;
        vpTop = p.docTop - sy + extraY;
      }

      const stageOpacity = p.runwayEl ? p.chapterAlpha : 1.0;
      if (stageOpacity <= 0.005 || vpLeft + p.width < -140 || vpLeft > w + 140 || vpTop + p.height < -140 || vpTop > h + 140) {
        p.mesh.visible = false;
        continue;
      }

      p.mesh.visible = true;
      p.mesh.scale.set(p.width, p.height, 1);
      p.mesh.position.x = vpLeft + p.width / 2 - w / 2;
      p.mesh.position.y = -(vpTop + p.height / 2 - h / 2);

      p.uniforms.uOpacity.value = stageOpacity;
      p.uniforms.uTime.value = elapsed;
      p.uniforms.uScrollVelocity.value = smoothVel;
      p.uniforms.uHover.value += (p.targetHover - p.uniforms.uHover.value) * 0.12;
    }

    renderer.render(scene, camera);
  };

  gsap.ticker.add(tick);

  return {
    renderer,
    measure: measurePlanes,
    setHeroUniforms: ({ zoom, clipInset, radiusPx }) => {
      const heroPlane = planes.find((p) => p.isHero);
      if (!heroPlane) return;
      if (typeof zoom === 'number') heroPlane.uniforms.uZoom.value = zoom;
      if (clipInset) heroPlane.uniforms.uClipInset.value.set(clipInset[0], clipInset[1], clipInset[2], clipInset[3]);
      if (typeof radiusPx === 'number') heroPlane.uniforms.uRadiusPx.value = radiusPx;
    },
    setStoryUniforms: ({ zoom, panY }) => {
      const storyPlane = planes.find((p) => p.isStory);
      if (!storyPlane) return;
      if (typeof zoom === 'number') storyPlane.uniforms.uZoom.value = zoom;
      if (typeof panY === 'number') storyPlane.uniforms.uPan.value.y = panY;
    },
    setHorizontalCardPan: (idx, panX) => {
      const hPlanes = planes.filter((p) => p.isHorizontal);
      if (hPlanes[idx]) hPlanes[idx].uniforms.uPan.value.x = panX;
    },
    setParallaxPan: (idx, panY) => {
      const pPlane = planes.find((p) => p.isParallax && p.parallaxIdx === idx);
      if (pPlane) pPlane.uniforms.uPan.value.y = panY;
    },
    setRunwayAlpha: (runwayEl, alpha) => {
      planes.forEach((p) => {
        if (p.runwayEl === runwayEl) p.chapterAlpha = alpha;
      });
    },
    setThemeColors: (hexA, hexB) => {
      targetColorA.set(hexA);
      targetColorB.set(hexB);
    },
    getStats: () => ({
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
      activeColors: [
        `#${ambientUniforms.uThemeColorA.value.getHexString()}`,
        `#${ambientUniforms.uThemeColorB.value.getHexString()}`,
      ],
    }),
    destroy: () => {
      active = false;
      gsap.ticker.remove(tick);
      cleanups.forEach((fn) => fn());
      planes.forEach((p) => {
        p.el.style.opacity = '1';
        p.uniforms.uTexture.value?.dispose?.();
        p.mat.dispose();
      });
      sharedGeo.dispose();
      ambientGeo.dispose();
      ambientMat.dispose();
      renderer.dispose();
    },
  };
}
