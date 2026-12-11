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
    float pointerWarp = smoothstep(0.48, 0.0, dist) * 0.16;
    float energy = 1.0 + clamp(abs(uScrollVelocity) * 0.1, 0.0, 1.35);

    float n1 = noise(uv * 3.1 + vec2(uTime * 0.08 * energy, -uTime * 0.05));
    float n2 = noise(uv * 5.8 - vec2(uTime * 0.06, n1 * 1.45) + pointerWarp);
    float mixVal = smoothstep(0.2, 0.84, n1 * 0.55 + n2 * 0.45 + pointerWarp);

    vec3 col = mix(uThemeColorA, uThemeColorB, mixVal);
    float grain = (hash(uv * 512.0 + fract(uTime)) - 0.5) * 0.032;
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
    float wave = sin(uv.x * 3.14159265) * uScrollVelocity * 0.08;
    float dist = distance(uv, uHoverUv);
    float bulge = smoothstep(0.45, 0.0, dist) * uHover * 0.035;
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
  uniform float uAperture;
  varying vec2 vUv;

  void main() {
    // Cover-zoom + aperture crop
    vec2 uv = (vUv - 0.5) / max(0.01, uZoom) + 0.5;
    float dist = distance(uv, uHoverUv);
    float ripple = sin(dist * 26.0 - uTime * 5.0) * smoothstep(0.42, 0.0, dist) * uHover * 0.012;
    vec2 dir = normalize(uv - uHoverUv + 0.0001);
    uv += dir * ripple;

    float rgbShift = abs(uScrollVelocity) * 0.009 + uHover * 0.003;
    float r = texture2D(uTexture, clamp(uv + vec2(rgbShift, 0.0), 0.001, 0.999)).r;
    float g = texture2D(uTexture, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(uTexture, clamp(uv - vec2(rgbShift, 0.0), 0.001, 0.999)).b;

    // Dual-shutter vertical aperture reveal (0 -> 1)
    float halfOpen = mix(0.0, 0.5, uAperture);
    float mask = step(abs(vUv.y - 0.5), halfOpen);
    gl_FragColor = vec4(r, g, b, uOpacity * mask);
  }
`;

export function initWebGLStage({ canvas, lenis, getHorizontalState }) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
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

  // System A: Full-Viewport Ambient Espresso/Crema Liquid Shader
  const ambientUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScrollVelocity: { value: 0 },
    uThemeColorA: { value: new THREE.Color('#1a1310') },
    uThemeColorB: { value: new THREE.Color('#6f4120') },
  };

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

  // System B: DOM-Synced WebGL Image Planes (24x24 subdivided cloth mesh)
  const sharedGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const texLoader = new THREE.TextureLoader();
  const planes = [];
  const cleanups = [];

  const imgEls = [...document.querySelectorAll('[data-webgl-img]')];
  imgEls.forEach((el) => {
    const src = el.getAttribute('src');
    if (!src) return;

    const kind = el.dataset.webglImg || 'default';
    const isHorizontal = kind === 'gallery';
    const isHero = kind === 'hero';

    const uniforms = {
      uTexture: { value: new THREE.Texture() },
      uScrollVelocity: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: isHero ? 1.2 : 1.06 },
      uAperture: { value: isHero ? 0.0 : 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: PLANE_VERT,
      fragmentShader: PLANE_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.renderOrder = 2;
    mesh.visible = true;
    scene.add(mesh);

    const rect = el.getBoundingClientRect();
    const record = {
      el,
      kind,
      isHorizontal,
      isHero,
      mesh,
      mat,
      uniforms,
      inViewport: true,
      ready: false,
      docLeft: rect.left + window.scrollX,
      docTop: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height,
      targetHover: 0,
    };

    texLoader.load(src, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      uniforms.uTexture.value = tex;
      record.ready = true;
      uniforms.uOpacity.value = 1;
      el.style.opacity = '0';
    });

    const hoverTarget = el.closest('[data-webgl-hover]') || el.parentElement;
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

    const observeTarget = isHorizontal ? document.querySelector('.h-gallery-section') || el : el;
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

  // Recache document rects ONLY on resize/refresh (never inside ticker)
  const measurePlanes = () => {
    const sx = window.scrollX;
    const sy = window.scrollY;
    const hState = getHorizontalState ? getHorizontalState() : null;

    planes.forEach((p) => {
      const r = p.el.getBoundingClientRect();
      p.width = r.width;
      p.height = r.height;
      if (p.isHorizontal && hState) {
        p.docLeft = r.left + sx - (hState.currentX || 0);
        p.docTop = r.top + sy - (hState.pinOffsetY || 0);
      } else {
        p.docLeft = r.left + sx;
        p.docTop = r.top + sy;
      }
    });
  };

  const onResize = () => {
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
  };
  window.addEventListener('resize', onResize, { passive: true });
  cleanups.push(() => window.removeEventListener('resize', onResize));

  // Mouse state for ambient shader (damped)
  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5 };
  const onPointerMove = (e) => {
    mouse.tx = e.clientX / Math.max(1, window.innerWidth);
    mouse.ty = 1 - e.clientY / Math.max(1, window.innerHeight);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  cleanups.push(() => window.removeEventListener('pointermove', onPointerMove));

  // Tab visibility pause guard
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
    const sy = window.scrollY;
    const nativeDelta = sy - lastNativeY;
    lastNativeY = sy;

    const rawVel = gsap.utils.clamp(-1, 1, (lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta) / 14);
    smoothVel += (rawVel - smoothVel) * 0.1;

    mouse.cx += (mouse.tx - mouse.cx) * 0.08;
    mouse.cy += (mouse.ty - mouse.cy) * 0.08;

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

      let vpLeft = p.docLeft;
      let vpTop = p.docTop - sy;

      if (p.isHorizontal && hState) {
        vpLeft += hState.currentX || 0;
        vpTop += hState.pinOffsetY || 0;
      }

      // Frustum cull outside viewport margin
      if (vpLeft + p.width < -120 || vpLeft > w + 120 || vpTop + p.height < -120 || vpTop > h + 120) {
        p.mesh.visible = false;
        continue;
      }

      p.mesh.visible = true;
      p.mesh.scale.set(p.width, p.height, 1);
      p.mesh.position.x = vpLeft + p.width / 2 - w / 2;
      p.mesh.position.y = -(vpTop + p.height / 2 - h / 2);

      p.uniforms.uTime.value = elapsed;
      p.uniforms.uScrollVelocity.value = smoothVel;
      p.uniforms.uHover.value += (p.targetHover - p.uniforms.uHover.value) * 0.12;
    }

    renderer.render(scene, camera);
  };

  gsap.ticker.add(tick);

  return {
    renderer,
    ambientUniforms,
    measure: measurePlanes,
    setHeroUniforms: ({ zoom, aperture }) => {
      const heroPlane = planes.find((p) => p.isHero);
      if (!heroPlane) return;
      if (typeof zoom === 'number') heroPlane.uniforms.uZoom.value = zoom;
      if (typeof aperture === 'number') heroPlane.uniforms.uAperture.value = aperture;
    },
    setThemeColors: (hexA, hexB) => {
      const cA = new THREE.Color(hexA);
      const cB = new THREE.Color(hexB);
      gsap.to(ambientUniforms.uThemeColorA.value, { r: cA.r, g: cA.g, b: cA.b, duration: 0.75, ease: 'power2.out' });
      gsap.to(ambientUniforms.uThemeColorB.value, { r: cB.r, g: cB.g, b: cB.b, duration: 0.75, ease: 'power2.out' });
    },
    getStats: () => ({
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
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
