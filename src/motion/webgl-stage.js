import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from './motion-core.js';

// Layer 1: Sculptural 128x128 3D Fresnel Silk / Obsidian Landscape Shaders
const LANDSCAPE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec2 uMouse;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;

  void main() {
    vec3 pos = position;
    float surge = 1.0 + clamp(abs(uScrollVelocity) * 0.4, 0.0, 1.2);
    float px = pos.x * 0.42 + uTime * 0.24 * surge;
    float py = pos.y * 0.36 - uTime * 0.19;

    float sPx = sin(px);
    float cPx = cos(px);
    float sPy = sin(py);
    float cPy = cos(py);

    vec2 mDelta = pos.xy * 0.055 - (uMouse * 2.0 - 1.0);
    float ptr = max(0.0, 1.0 - dot(mDelta, mDelta));
    float h = (sPx * cPy) * 0.82 + ptr * ptr * 0.42;

    float dhdx = (cPx * 0.42 * cPy) * 0.82;
    float dhdy = (-sPx * sPy * 0.36) * 0.82;
    pos.z += h;
    vec3 objNormal = normalize(vec3(-dhdx, -dhdy, 1.0));

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * objNormal);
    vViewPos = -mvPos.xyz;
    vElevation = h;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LANDSCAPE_FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uBaseColor;
  uniform vec3 uCrestColor;
  uniform vec3 uRimColor;
  uniform float uFogDensity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float f1 = 1.0 - max(dot(N, V), 0.0);
    float fresnel = f1 * f1 * f1;
    float ridge = clamp(vElevation * 0.55 + 0.42, 0.0, 1.0);

    vec3 col = mix(uBaseColor, uCrestColor, ridge * 0.72);
    col += uRimColor * fresnel * (0.5 + ridge * 0.44);

    float depthSq = dot(vViewPos, vViewPos);
    float fogFactor = clamp(depthSq * uFogDensity * uFogDensity * 0.65, 0.0, 1.0);
    col = mix(col, uBaseColor, fogFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Layer 2: GPU Soft-Bokeh 3D Atmospheric Particle Field Shaders
const BOKEH_VERT = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aDepthLayer;
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec2 uMouse;
  uniform float uDpr;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float t = uTime * 0.25 + aPhase;
    pos.x += sin(t + pos.y * 0.4) * 0.42;
    pos.y += cos(t * 0.85 + pos.x * 0.35) * 0.32;
    pos.z += uScrollVelocity * aDepthLayer * 0.85;
    vec2 pointerWorld = (uMouse - 0.5) * vec2(14.0, 8.0);
    vec2 deltaP = pos.xy - pointerWorld;
    float pDist = length(deltaP);
    pos.xy += normalize(deltaP + vec2(0.0001)) * smoothstep(2.6, 0.0, pDist) * 0.55;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float distToCam = max(1.2, -mvPos.z);
    gl_PointSize = clamp(aScale * uDpr * (88.0 / distToCam), 2.0, 16.0);
    vAlpha = clamp((18.0 - distToCam) * 0.065, 0.0, 1.0) * (0.38 + 0.32 * sin(t * 1.4));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOKEH_FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uParticleColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;
    float bokeh = smoothstep(0.25, 0.015, r2);
    gl_FragColor = vec4(uParticleColor, bokeh * bokeh * vAlpha);
  }
`;

// Level 2 Inherited Layer: DOM-Synced 28x28 Silk Cloth Media Plane Shaders
const PLANE_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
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
  uniform float uEdgeBlend;
  uniform vec4 uClipInset;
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
    float cornerAlpha = 1.0;
    if (uRadiusPx > 0.5 || uClipInset.x > 0.0005 || uClipInset.y > 0.0005) {
      vec2 pPx = (vUv - 0.5) * uPlaneSize;
      vec2 insetHorizontal = vec2(uClipInset.w + uClipInset.y, uClipInset.x + uClipInset.z);
      vec2 centerShift = vec2(uClipInset.w - uClipInset.y, uClipInset.z - uClipInset.x) * 0.5 * uPlaneSize;
      vec2 activeSize = max(vec2(2.0), uPlaneSize * (1.0 - insetHorizontal));
      float maxR = min(uRadiusPx, min(activeSize.x, activeSize.y) * 0.5);
      vec2 halfSize = activeSize * 0.5 - vec2(maxR);
      vec2 d = abs(pPx - centerShift) - halfSize;
      float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - maxR;
      cornerAlpha = 1.0 - smoothstep(-1.0, 1.0, sdf);
      if (cornerAlpha <= 0.001 || uOpacity <= 0.001) discard;
    }

    float planeAspect = uPlaneSize.x / max(1.0, uPlaneSize.y);
    vec2 uv = coverUv(vUv, planeAspect, max(0.01, uTexAspect));
    uv = (uv - 0.5) / max(0.01, uZoom) + 0.5 + uPan;

    if (uHover > 0.005) {
      float dist = distance(vUv, uHoverUv);
      float ripple = sin(dist * 24.0 - uTime * 4.5) * smoothstep(0.42, 0.0, dist) * uHover * 0.01;
      vec2 dir = normalize(vUv - uHoverUv + 0.0001);
      uv += dir * ripple;
    }

    float rgbShift = abs(uScrollVelocity) * 0.007 + uHover * 0.0022;
    vec3 rgb;
    if (rgbShift > 0.0005) {
      rgb.r = texture2D(uTexture, clamp(uv + vec2(rgbShift, 0.0), 0.001, 0.999)).r;
      rgb.g = texture2D(uTexture, clamp(uv, 0.001, 0.999)).g;
      rgb.b = texture2D(uTexture, clamp(uv - vec2(rgbShift, 0.0), 0.001, 0.999)).b;
    } else {
      rgb = texture2D(uTexture, clamp(uv, 0.001, 0.999)).rgb;
    }

    // Fast radial squared falloff on full-bleed stages so 3D Fresnel glow shows through shadows
    vec2 dv = vUv - vec2(0.5);
    float radFade = mix(1.0, clamp(1.0 - dot(dv, dv) * 0.72, 0.68, 1.0), uEdgeBlend);
    gl_FragColor = vec4(rgb, uOpacity * cornerAlpha * radFade);
  }
`;

// Layer 3 Camera Dolly Keyframes (Scroll 0.00 -> 1.00)
const CAMERA_KEYFRAMES = [
  { p: 0.0, pos: new THREE.Vector3(0.0, 0.6, 6.2) },
  { p: 0.25, pos: new THREE.Vector3(-0.9, 1.1, 4.9) },
  { p: 0.5, pos: new THREE.Vector3(1.1, 0.3, 4.4) },
  { p: 0.75, pos: new THREE.Vector3(-0.5, 1.8, 5.5) },
  { p: 1.0, pos: new THREE.Vector3(0.0, 0.4, 6.8) },
];

function sampleCameraSpline(progress, outVec) {
  const clamped = gsap.utils.clamp(0, 1, progress);
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const a = CAMERA_KEYFRAMES[i];
    const b = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const t = (clamped - a.p) / Math.max(0.0001, b.p - a.p);
      const smoothT = t * t * (3 - 2 * t);
      outVec.lerpVectors(a.pos, b.pos, smoothT);
      return;
    }
  }
  outVec.copy(CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1].pos);
}

export function initWebGLStage({ canvas, lenis, getHorizontalState, getParallaxY, getDocProgress }) {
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
  renderer.autoClear = false;

  // PASS 1 SCENE: 3D Fresnel Landscape + 900 Soft-Bokeh Particles + PerspectiveCamera Dolly
  const bg3dScene = new THREE.Scene();
  const perspCam = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
  perspCam.position.copy(CAMERA_KEYFRAMES[0].pos);
  const camTarget = CAMERA_KEYFRAMES[0].pos.clone();
  const splineTarget = new THREE.Vector3();

  const targetBaseColor = new THREE.Color('#0A0908');
  const targetCrestColor = new THREE.Color('#2B1D13');
  const targetRimColor = new THREE.Color('#C5A880');

  const landscapeUniforms = {
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uBaseColor: { value: new THREE.Color('#0A0908') },
    uCrestColor: { value: new THREE.Color('#2B1D13') },
    uRimColor: { value: new THREE.Color('#C5A880') },
    uFogDensity: { value: 0.068 },
  };

  const landscapeGeo = new THREE.PlaneGeometry(36, 26, 128, 128);
  const landscapeMat = new THREE.ShaderMaterial({
    vertexShader: LANDSCAPE_VERT,
    fragmentShader: LANDSCAPE_FRAG,
    uniforms: landscapeUniforms,
    depthWrite: false,
    depthTest: false,
  });
  const landscapeMesh = new THREE.Mesh(landscapeGeo, landscapeMat);
  landscapeMesh.renderOrder = -2;
  landscapeMesh.rotation.x = -Math.PI * 0.34;
  landscapeMesh.position.set(0, -1.5, -5.8);
  bg3dScene.add(landscapeMesh);

  // Layer 2: 600 GPU Soft-Bokeh Particles across z: -12 .. +2
  const PARTICLE_COUNT = 600;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  const pScales = new Float32Array(PARTICLE_COUNT);
  const pPhases = new Float32Array(PARTICLE_COUNT);
  const pDepthLayers = new Float32Array(PARTICLE_COUNT);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // Deterministic seeded spatial spread across 3 depth strata
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 28411.1234;
    const s3 = Math.sin(i * 39.425) * 19341.7654;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);

    pPositions[i * 3] = (r1 - 0.5) * 22.0;
    pPositions[i * 3 + 1] = (r2 - 0.5) * 12.5;
    pPositions[i * 3 + 2] = -12.0 + r3 * 14.0;
    pScales[i] = 0.45 + (i % 7) * 0.22;
    pPhases[i] = r1 * Math.PI * 2;
    pDepthLayers[i] = 0.35 + r3 * 0.9;
  }

  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  bokehGeo.setAttribute('aScale', new THREE.BufferAttribute(pScales, 1));
  bokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhases, 1));
  bokehGeo.setAttribute('aDepthLayer', new THREE.BufferAttribute(pDepthLayers, 1));

  const bokehUniforms = {
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uDpr: { value: dpr },
    uParticleColor: { value: new THREE.Color('#D9C3B0') },
  };

  const bokehMat = new THREE.ShaderMaterial({
    vertexShader: BOKEH_VERT,
    fragmentShader: BOKEH_FRAG,
    uniforms: bokehUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
  bokehPoints.renderOrder = -1;
  bg3dScene.add(bokehPoints);

  // PASS 2 SCENE: Orthographic DOM-Synced 28x28 Silk Cloth Photography Planes
  const mediaScene = new THREE.Scene();
  const orthoCam = new THREE.OrthographicCamera(
    -window.innerWidth / 2,
    window.innerWidth / 2,
    window.innerHeight / 2,
    -window.innerHeight / 2,
    -200,
    200
  );
  orthoCam.position.z = 50;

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
      uEdgeBlend: { value: isHero || isStory ? 1.0 : 0.0 },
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
    mediaScene.add(mesh);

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

  const offsetWithin = (el, ancestor) => {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== ancestor) {
      left += cur.offsetLeft;
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { left, top };
  };

  const measurePlanes = () => {
    const sy = window.scrollY;
    const sx = window.scrollX;
    const vh = window.innerHeight;
    const hState = getHorizontalState ? getHorizontalState() : null;

    runwayMap.forEach((metrics, rw) => {
      metrics.docTop = rw.offsetTop;
      metrics.height = rw.offsetHeight;
    });

    planes.forEach((p) => {
      p.width = p.frameEl.offsetWidth;
      p.height = p.frameEl.offsetHeight;
      p.uniforms.uPlaneSize.value.set(Math.max(1, p.width), Math.max(1, p.height));

      if (p.runwayEl) {
        const rwMetrics = runwayMap.get(p.runwayEl);
        const stageEl = p.frameEl.closest('.sticky-stage');
        const off = offsetWithin(p.frameEl, stageEl);
        p.stageLeft = off.left;
        p.stageTop = off.top;
        p.docTop = rwMetrics ? rwMetrics.docTop : 0;
        p.maxTravel = rwMetrics ? Math.max(0, rwMetrics.height - vh) : 0;
      } else {
        const r = p.frameEl.getBoundingClientRect();
        const extraY = p.isParallax && getParallaxY ? getParallaxY(p.parallaxIdx) : 0;
        p.baseLeft = r.left + sx;
        p.docTop = r.top + sy - extraY;
      }
    });
  };

  measurePlanes();
  renderer.compile(bg3dScene, perspCam);
  renderer.compile(mediaScene, orthoCam);

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      bokehUniforms.uDpr.value = nextDpr;

      perspCam.aspect = w / Math.max(1, h);
      perspCam.updateProjectionMatrix();

      orthoCam.left = -w / 2;
      orthoCam.right = w / 2;
      orthoCam.top = h / 2;
      orthoCam.bottom = -h / 2;
      orthoCam.updateProjectionMatrix();

      measurePlanes();
      renderer.compile(bg3dScene, perspCam);
      renderer.compile(mediaScene, orthoCam);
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

    // 1. Update Layer 1 & Layer 2 3D Shader Uniforms + Continuous Mood Lerp
    landscapeUniforms.uBaseColor.value.lerp(targetBaseColor, 0.06);
    landscapeUniforms.uCrestColor.value.lerp(targetCrestColor, 0.06);
    landscapeUniforms.uRimColor.value.lerp(targetRimColor, 0.06);
    landscapeUniforms.uTime.value = elapsed;
    landscapeUniforms.uMouse.value.set(mouse.cx, mouse.cy);
    landscapeUniforms.uScrollVelocity.value = smoothVel;

    bokehUniforms.uTime.value = elapsed;
    bokehUniforms.uScrollVelocity.value = smoothVel;
    bokehUniforms.uMouse.value.set(mouse.cx, mouse.cy);
    bokehUniforms.uParticleColor.value.lerp(targetRimColor, 0.06);

    // 2. Layer 3 Scroll-Driven 3D Camera Dolly + Damped Pointer Parallax (±0.35 units)
    const docProg = getDocProgress ? getDocProgress() : 0;
    sampleCameraSpline(docProg, splineTarget);
    camTarget.x = splineTarget.x + (mouse.cx - 0.5) * 0.7;
    camTarget.y = splineTarget.y + (mouse.cy - 0.5) * 0.44;
    camTarget.z = splineTarget.z;
    perspCam.position.lerp(camTarget, 0.06);
    perspCam.lookAt((mouse.cx - 0.5) * 0.45, -0.25 + (mouse.cy - 0.5) * 0.2, -4.5);

    // 3. Update DOM-Synced Orthographic 28x28 Silk Media Planes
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
      if (
        stageOpacity <= 0.005 ||
        vpLeft + p.width < -140 ||
        vpLeft > w + 140 ||
        vpTop + p.height < -140 ||
        vpTop > h + 140
      ) {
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

    renderer.clearColor();
    renderer.render(bg3dScene, perspCam);
    renderer.render(mediaScene, orthoCam);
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
    setThemeColors: (hexBase, hexCrest, hexRim = '#C5A880') => {
      targetBaseColor.set(hexBase);
      targetCrestColor.set(hexCrest);
      targetRimColor.set(hexRim);
    },
    getStats: () => ({
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      landscapeReady: Boolean(landscapeMesh && landscapeGeo.attributes.position.count === 129 * 129),
      particleCount: PARTICLE_COUNT,
      camPos: [
        Number(perspCam.position.x.toFixed(3)),
        Number(perspCam.position.y.toFixed(3)),
        Number(perspCam.position.z.toFixed(3)),
      ],
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
      activeColors: [
        `#${landscapeUniforms.uBaseColor.value.getHexString()}`,
        `#${landscapeUniforms.uCrestColor.value.getHexString()}`,
        `#${landscapeUniforms.uRimColor.value.getHexString()}`,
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
      landscapeGeo.dispose();
      landscapeMat.dispose();
      bokehGeo.dispose();
      bokehMat.dispose();
      renderer.dispose();
    },
  };
}
