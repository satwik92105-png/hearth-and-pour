import{W as Fe,S as Te,P as Ue,V,C as T,a as ie,b as q,M as re,A as Ae,c as K,B as Be,d as J,e as _e,O as Ne,T as De,f as We,g as Ie,L as ze,N as Oe}from"./three-vendor-CUcL9cEv.js";import{g as M}from"./motion-vendor-BZ3SF4kR.js";import{c as Ge}from"./index-D5UDWX8Y.js";const I=12,Ze=`
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec3 uTrail[${I}];
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vWake;
  varying vec2 vSurfUv;

  void main() {
    vec3 pos = position;
    float surge = 1.0 + clamp(abs(uScrollVelocity) * 0.42, 0.0, 1.25);
    float px = pos.x * 0.4 + uTime * 0.24 * surge;
    float py = pos.y * 0.34 - uTime * 0.19;
    float pz = (pos.x * 0.55 - pos.y * 0.45) * 0.28 + uTime * 0.14;

    float sPx = sin(px);
    float cPx = cos(px);
    float sPy = sin(py);
    float cPy = cos(py);
    float sPz = sin(pz);
    float cPz = cos(pz);

    // 12-point interactive pointer fluid wake projected cleanly onto terrain XY
    vec2 surfN = pos.xy * vec2(0.028, 0.038) + 0.5;
    float wake = 0.0;
    for (int i = 0; i < ${I}; i++) {
      vec3 tr = uTrail[i];
      if (tr.z > 0.005) {
        vec2 d = surfN - tr.xy;
        wake += exp(-dot(d, d) * 44.0) * tr.z;
      }
    }
    wake = clamp(wake, 0.0, 1.4);

    float h = (sPx * cPy + sPz * 0.42) * 0.88 + wake * 0.55;
    float dhdx = (cPx * 0.4 * cPy + cPz * 0.154 * 0.42) * 0.88;
    float dhdy = (-sPx * sPy * 0.34 - cPz * 0.126 * 0.42) * 0.88;
    pos.z += h;

    vec3 objNormal = normalize(vec3(-dhdx, -dhdy, 1.0));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * objNormal);
    vViewPos = -mvPos.xyz;
    vElevation = h;
    vWake = wake;
    vSurfUv = pos.xy;
    gl_Position = projectionMatrix * mvPos;
  }
`,je=`
  precision highp float;
  uniform vec3 uBaseColor;
  uniform vec3 uCrestColor;
  uniform vec3 uRimColor;
  uniform float uFogDensity;
  uniform float uTime;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vWake;
  varying vec2 vSurfUv;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);

    // Dual-directional studio lighting + champagne crest specular (branchless multiplications)
    vec3 L1 = normalize(vec3(0.45 * cos(uTime * 0.22), 0.72, 0.55));
    vec3 H1 = normalize(L1 + V);
    float nh1 = max(dot(N, H1), 0.0);
    float nh1_4 = nh1 * nh1;
    nh1_4 *= nh1_4;
    float spec1 = nh1_4 * nh1_4 * nh1_4;

    vec3 L2 = normalize(vec3(-0.65, 0.35, 0.65));
    vec3 H2 = normalize(L2 + V);
    float nh2 = max(dot(N, H2), 0.0);
    float spec2 = nh2 * nh2 * nh2 * nh2;

    float f1 = clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0);
    float fresnel = f1 * f1 * f1;
    float ridge = clamp(vElevation * 0.52 + 0.45, 0.0, 1.0);

    // Animated caustic / marble vein contours catching golden studio light
    float veinWave = abs(fract(vElevation * 2.4 + vSurfUv.x * 0.055 - uTime * 0.055) - 0.5);
    float caustic = smoothstep(0.06, 0.0, veinWave) * (0.24 + ridge * 0.44);

    vec3 col = mix(uBaseColor, uCrestColor, ridge * 0.84);
    col += uRimColor * fresnel * (0.64 + ridge * 0.5);
    col += uRimColor * caustic * 0.48;
    col += mix(uRimColor, vec3(0.96, 0.94, 0.90), 0.55) * (spec1 * 0.46 + spec2 * 0.18);
    col += mix(uRimColor, vec3(0.98, 0.95, 0.88), 0.4) * vWake * 0.44;

    float depthSq = dot(vViewPos, vViewPos);
    float fogFactor = clamp(depthSq * uFogDensity * uFogDensity * 0.52, 0.0, 0.94);
    col = mix(col, uBaseColor, fogFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`,Ye=`
  uniform float uScrollVelocity;
  uniform vec2 uMouse;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = (uv.y - 0.5) * (uScrollVelocity * 0.9 + (uMouse.x - 0.5) * 1.15);
    pos.x += sway * (0.7 + 0.3 * sin(uPhase));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`,Xe=`
  precision highp float;
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uRayColor;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float hMask = sin(vUv.x * 3.14159265);
    hMask *= hMask;
    float vMask = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
    float ribbons = 0.55 + 0.45 * sin(vUv.x * 14.0 + uTime * 0.35 + uPhase);
    float ribbons2 = 0.65 + 0.35 * cos(vUv.x * 23.0 - uTime * 0.22 + uPhase * 1.7);
    float alpha = hMask * vMask * ribbons * ribbons2 * uIntensity;
    gl_FragColor = vec4(uRayColor, alpha);
  }
`,$e=`
  attribute float aScale;
  attribute float aPhase;
  attribute float aDepthLayer;
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec3 uTrail[4];
  uniform float uDpr;
  varying float vAlpha;
  varying float vStretch;

  void main() {
    vec3 pos = position;
    float t = uTime * 0.26 + aPhase;
    pos.x += sin(t + pos.y * 0.38) * 0.46;
    pos.y += cos(t * 0.82 + pos.x * 0.34) * 0.36;
    pos.z += uScrollVelocity * aDepthLayer * 1.15;

    // Swirl particles around leading interactive pointer trail nodes like curling coffee aroma
    float swirlGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 tr = uTrail[i];
      vec2 pw = (tr.xy - 0.5) * vec2(16.0, 9.0);
      vec2 d = pos.xy - pw;
      float inf = exp(-dot(d, d) * 0.32) * tr.z;
      vec2 tangent = vec2(-d.y, d.x);
      pos.xy += normalize(d + tangent * 0.8 + vec2(0.0001)) * inf * 0.72;
      swirlGlow += inf;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float distToCam = max(0.85, -mvPos.z);
    // Foreground out-of-focus bokeh orbs stay sparse and soft-alpha
    float isFg = step(0.88, aDepthLayer);
    float sizeMul = mix(96.0, 155.0, isFg);
    gl_PointSize = clamp(aScale * uDpr * (sizeMul / distToCam), 2.5, mix(17.0, 34.0, isFg));
    float baseA = mix(0.42 + 0.32 * sin(t * 1.4), 0.17 + 0.08 * sin(t), isFg);
    vAlpha = clamp((19.0 - distToCam) * 0.062, 0.0, 1.0) * (baseA + clamp(swirlGlow * 0.35, 0.0, 0.35));
    vStretch = clamp(abs(uScrollVelocity) * 1.85, 0.0, 0.7);
    gl_Position = projectionMatrix * mvPos;
  }
`,qe=`
  precision highp float;
  uniform vec3 uParticleColor;
  varying float vAlpha;
  varying float vStretch;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    c.y *= (1.0 - vStretch);
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;
    float bokeh = smoothstep(0.25, 0.015, r2);
    gl_FragColor = vec4(uParticleColor, bokeh * bokeh * vAlpha);
  }
`,Ke=`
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
`,Je=`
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

    // Spotlight vignette alpha so 3D silk waves, god rays & pointer wake shine visibly through edges
    vec2 dv = vUv - vec2(0.5);
    float radFade = mix(1.0, clamp(1.0 - dot(dv, dv) * 1.45, 0.24, 1.0), uEdgeBlend);
    gl_FragColor = vec4(rgb, uOpacity * cornerAlpha * radFade);
  }
`,H=[{p:0,pos:new V(0,.6,6.2)},{p:.25,pos:new V(-.9,1.1,4.9)},{p:.5,pos:new V(1.1,.3,4.4)},{p:.75,pos:new V(-.5,1.8,5.5)},{p:1,pos:new V(0,.4,6.8)}];function Qe(O,g){const R=M.utils.clamp(0,1,O);for(let h=0;h<H.length-1;h++){const A=H[h],n=H[h+1];if(R>=A.p&&R<=n.p){const L=(R-A.p)/Math.max(1e-4,n.p-A.p),x=L*L*(3-2*L);g.lerpVectors(A.pos,n.pos,x);return}}g.copy(H[H.length-1].pos)}function it({canvas:O,lenis:g,getHorizontalState:R,getParallaxY:h,getDocProgress:A}){if(!O)return null;let n;try{n=new Fe({canvas:O,alpha:!0,antialias:!1,powerPreference:"high-performance"})}catch{return null}const L=Math.min(window.devicePixelRatio||1,1.5);n.setPixelRatio(L),n.setSize(window.innerWidth,window.innerHeight,!1),n.autoClear=!1;const x=new Te,m=new Ue(42,window.innerWidth/Math.max(1,window.innerHeight),.1,80);m.position.copy(H[0].pos);const G=H[0].pos.clone(),Z=new V,ne=new T("#0A0908"),se=new T("#382314"),j=new T("#C5A880"),P=Array.from({length:I},()=>new V(.5,.5,0)),y={uTime:{value:0},uScrollVelocity:{value:0},uTrail:{value:P},uBaseColor:{value:new T("#0A0908")},uCrestColor:{value:new T("#382314")},uRimColor:{value:new T("#C5A880")},uFogDensity:{value:.062}},Q=new ie(36,26,128,128),le=new q({vertexShader:Ze,fragmentShader:je,uniforms:y,depthWrite:!1,depthTest:!1}),B=new re(Q,le);B.renderOrder=-3,B.rotation.x=-Math.PI*.34,B.position.set(0,-1.4,-5.8),x.add(B);const Ee=[{x:-5.2,y:2.2,z:-6.5,rotZ:-.44,w:7.5,h:22,phase:.4,intensity:.068},{x:-1.1,y:2.6,z:-5,rotZ:-.38,w:6.5,h:24,phase:1.9,intensity:.075},{x:2.8,y:2,z:-6.8,rotZ:-.49,w:8.5,h:22,phase:3.4,intensity:.062},{x:6,y:2.4,z:-5.8,rotZ:-.41,w:7,h:24,phase:5.1,intensity:.068}],ce=new ie(1,1,1,1),Y=[];Ee.forEach(e=>{const o={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new K(.5,.5)},uPhase:{value:e.phase},uRayColor:{value:new T("#D9C3B0")},uIntensity:{value:e.intensity}},a=new q({vertexShader:Ye,fragmentShader:Xe,uniforms:o,transparent:!0,depthWrite:!1,depthTest:!1,blending:Ae}),t=new re(ce,a);t.scale.set(e.w,e.h,1),t.position.set(e.x,e.y,e.z),t.rotation.z=e.rotZ,t.renderOrder=-2,x.add(t),Y.push({mesh:t,mat:a,uniforms:o})});const z=920,X=new Float32Array(z*3),ue=new Float32Array(z),ve=new Float32Array(z),pe=new Float32Array(z);for(let e=0;e<z;e++){const o=Math.sin(e*12.9898)*43758.5453,a=Math.sin(e*78.233)*28411.1234,t=Math.sin(e*39.425)*19341.7654,r=o-Math.floor(o),v=a-Math.floor(a),u=t-Math.floor(t),b=e>=z*.92;X[e*3]=(r-.5)*22,X[e*3+1]=(v-.5)*12.5,X[e*3+2]=b?-.6+u*2.8:-12+u*11.2,ue[e]=b?1.55+e%5*.35:.45+e%7*.2,ve[e]=r*Math.PI*2,pe[e]=b?.9+u*.2:.25+u*.6}const k=new Be;k.setAttribute("position",new J(X,3)),k.setAttribute("aScale",new J(ue,1)),k.setAttribute("aPhase",new J(ve,1)),k.setAttribute("aDepthLayer",new J(pe,1));const _={uTime:{value:0},uScrollVelocity:{value:0},uTrail:{value:P.slice(0,4)},uDpr:{value:L},uParticleColor:{value:new T("#D9C3B0")}},fe=new q({vertexShader:$e,fragmentShader:qe,uniforms:_,transparent:!0,depthWrite:!1,depthTest:!1,blending:Ae}),me=new _e(k,fe);me.renderOrder=-1,x.add(me);const $=new Te,w=new Ne(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);w.position.z=50;const de=new ie(1,1,28,28),Me=new De,p=[],E=[],ee=new Map;document.querySelectorAll(".chapter-runway").forEach(e=>{ee.set(e,{docTop:0,height:0,stageAlpha:1})}),[...document.querySelectorAll("[data-webgl-img]")].forEach(e=>{const o=e.getAttribute("src");if(!o)return;const a=e.dataset.webglImg||"default",t=a==="hero",r=a==="story",v=a==="gallery",u=a==="parallax",b=u?Number(e.dataset.parallaxIdx||0):-1,c=e.closest(".hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap")||e.parentElement,i=e.closest(".chapter-runway"),U=v||u?14:0,f={uTexture:{value:new We},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new K(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:t?1.25:r?1.06:v?1.18:1.14},uPan:{value:new K(0,0)},uPlaneSize:{value:new K(1,1)},uTexAspect:{value:1},uRadiusPx:{value:U},uEdgeBlend:{value:t||r?1:0},uClipInset:{value:new Ie(0,0,0,0)}},N=new q({vertexShader:Ke,fragmentShader:Je,uniforms:f,transparent:!0,depthWrite:!1,depthTest:!1}),d=new re(de,N);d.renderOrder=t?2:r?3:v?4:5,d.visible=!0,$.add(d);const S={el:e,frameEl:c,runwayEl:i,kind:a,isHero:t,isStory:r,isHorizontal:v,isParallax:u,parallaxIdx:b,mesh:d,mat:N,uniforms:f,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,width:0,height:0,chapterAlpha:t?1:0,targetHover:0};Me.load(o,l=>{var D,W;l.minFilter=ze,l.magFilter=ze,l.colorSpace=Oe,f.uTexture.value=l,(D=l.image)!=null&&D.width&&((W=l.image)!=null&&W.height)&&(f.uTexAspect.value=l.image.width/l.image.height),n.initTexture(l),S.ready=!0,f.uOpacity.value=1,e.style.opacity="0"});const C=e.closest("[data-webgl-hover]")||c;if(C){let l=null;const D=()=>{l=C.getBoundingClientRect(),S.targetHover=1},W=Ce=>{if(!l||l.width===0||l.height===0)return;const Le=M.utils.clamp(0,1,(Ce.clientX-l.left)/l.width),ke=M.utils.clamp(0,1,1-(Ce.clientY-l.top)/l.height);f.uHoverUv.value.set(Le,ke)},Se=()=>{l=null,S.targetHover=0};C.addEventListener("mouseenter",D),C.addEventListener("pointermove",W,{passive:!0}),C.addEventListener("mouseleave",Se),E.push(()=>{C.removeEventListener("mouseenter",D),C.removeEventListener("pointermove",W),C.removeEventListener("mouseleave",Se)})}const Re=i||c;E.push(Ge(Re,{onEnter:()=>{S.inViewport=!0},onLeave:()=>{S.inViewport=!1}})),p.push(S)});const Ve=(e,o)=>{let a=0,t=0,r=e;for(;r&&r!==o;)a+=r.offsetLeft,t+=r.offsetTop,r=r.offsetParent;return{left:a,top:t}},te=()=>{const e=window.scrollY,o=window.scrollX,a=window.innerHeight;ee.forEach((t,r)=>{t.docTop=r.offsetTop,t.height=r.offsetHeight}),p.forEach(t=>{if(t.width=t.frameEl.offsetWidth,t.height=t.frameEl.offsetHeight,t.uniforms.uPlaneSize.value.set(Math.max(1,t.width),Math.max(1,t.height)),t.runwayEl){const r=ee.get(t.runwayEl),v=t.frameEl.closest(".sticky-stage"),u=Ve(t.frameEl,v);t.stageLeft=u.left,t.stageTop=u.top,t.docTop=r?r.docTop:0,t.maxTravel=r?Math.max(0,r.height-a):0}else{const r=t.frameEl.getBoundingClientRect(),v=t.isParallax&&h?h(t.parallaxIdx):0;t.baseLeft=r.left+o,t.docTop=r.top+e-v}})};te(),n.compile(x,m),n.compile($,w);let oe=null;const ae=()=>{clearTimeout(oe),oe=setTimeout(()=>{const e=window.innerWidth,o=window.innerHeight,a=Math.min(window.devicePixelRatio||1,1.5);n.setPixelRatio(a),n.setSize(e,o,!1),_.uDpr.value=a,m.aspect=e/Math.max(1,o),m.updateProjectionMatrix(),w.left=-e/2,w.right=e/2,w.top=o/2,w.bottom=-o/2,w.updateProjectionMatrix(),te(),n.compile(x,m),n.compile($,w)},60)};window.addEventListener("resize",ae,{passive:!0}),E.push(()=>{clearTimeout(oe),window.removeEventListener("resize",ae)});const he=new ResizeObserver(ae);he.observe(document.body),E.push(()=>he.disconnect());const s={tx:.5,ty:.5,cx:.5,cy:.5,wakeBoost:0},ye=e=>{const o=e.clientX/Math.max(1,window.innerWidth),a=1-e.clientY/Math.max(1,window.innerHeight),t=Math.hypot(o-s.tx,a-s.ty);s.tx=o,s.ty=a,s.wakeBoost=Math.min(1,s.wakeBoost+M.utils.clamp(.18,.7,t*14))};window.addEventListener("pointermove",ye,{passive:!0}),E.push(()=>window.removeEventListener("pointermove",ye));let we=document.hidden;const ge=()=>{we=document.hidden};document.addEventListener("visibilitychange",ge),E.push(()=>document.removeEventListener("visibilitychange",ge));let F=0,xe=window.scrollY,Pe=!0;const He=performance.now(),be=()=>{if(!Pe||we)return;const e=(performance.now()-He)*.001,o=g?g.scroll:window.scrollY,a=o-xe;xe=o;const t=M.utils.clamp(-1,1,(g&&Math.abs(g.velocity)>.01?g.velocity:a)/14);F+=(t-F)*.1,s.cx+=(s.tx-s.cx)*.12,s.cy+=(s.ty-s.cy)*.12,s.wakeBoost*=.91;for(let c=I-1;c>0;c--)P[c].copy(P[c-1]),P[c].z*=.92;P[0].set(s.cx,s.cy,s.wakeBoost),y.uBaseColor.value.lerp(ne,.06),y.uCrestColor.value.lerp(se,.06),y.uRimColor.value.lerp(j,.06),y.uTime.value=e,y.uScrollVelocity.value=F,Y.forEach(c=>{c.uniforms.uTime.value=e,c.uniforms.uScrollVelocity.value=F,c.uniforms.uMouse.value.set(s.cx,s.cy),c.uniforms.uRayColor.value.lerp(j,.06)}),_.uTime.value=e,_.uScrollVelocity.value=F,_.uParticleColor.value.lerp(j,.06);const r=A?A():0;Qe(r,Z),G.x=Z.x+(s.cx-.5)*.7,G.y=Z.y+(s.cy-.5)*.44,G.z=Z.z,m.position.lerp(G,.06),m.lookAt((s.cx-.5)*.45,-.25+(s.cy-.5)*.2,-4.5);const v=window.innerWidth,u=window.innerHeight,b=R?R():null;for(let c=0;c<p.length;c++){const i=p[c];if(!i.ready||!i.inViewport||i.width===0||i.height===0){i.mesh.visible=!1;continue}let U=i.baseLeft,f=0;if(i.runwayEl){const d=o-i.docTop,S=d<0?-d:d>i.maxTravel?i.maxTravel-d:0;U=i.stageLeft+(i.isHorizontal&&b&&b.currentX||0),f=i.stageTop+S}else{const d=i.isParallax&&h?h(i.parallaxIdx):0;f=i.docTop-o+d}const N=i.runwayEl?i.chapterAlpha:1;if(N<=.005||U+i.width<-140||U>v+140||f+i.height<-140||f>u+140){i.mesh.visible=!1;continue}i.mesh.visible=!0,i.mesh.scale.set(i.width,i.height,1),i.mesh.position.x=U+i.width/2-v/2,i.mesh.position.y=-(f+i.height/2-u/2),i.uniforms.uOpacity.value=N,i.uniforms.uTime.value=e,i.uniforms.uScrollVelocity.value=F,i.uniforms.uHover.value+=(i.targetHover-i.uniforms.uHover.value)*.12}n.clearColor(),n.render(x,m),n.render($,w)};return M.ticker.add(be),{renderer:n,measure:te,setHeroUniforms:({zoom:e,clipInset:o,radiusPx:a})=>{const t=p.find(r=>r.isHero);t&&(typeof e=="number"&&(t.uniforms.uZoom.value=e),o&&t.uniforms.uClipInset.value.set(o[0],o[1],o[2],o[3]),typeof a=="number"&&(t.uniforms.uRadiusPx.value=a))},setStoryUniforms:({zoom:e,panY:o})=>{const a=p.find(t=>t.isStory);a&&(typeof e=="number"&&(a.uniforms.uZoom.value=e),typeof o=="number"&&(a.uniforms.uPan.value.y=o))},setHorizontalCardPan:(e,o)=>{const a=p.filter(t=>t.isHorizontal);a[e]&&(a[e].uniforms.uPan.value.x=o)},setParallaxPan:(e,o)=>{const a=p.find(t=>t.isParallax&&t.parallaxIdx===e);a&&(a.uniforms.uPan.value.y=o)},setRunwayAlpha:(e,o)=>{p.forEach(a=>{a.runwayEl===e&&(a.chapterAlpha=o)})},setThemeColors:(e,o,a="#C5A880")=>{ne.set(e),se.set(o),j.set(a)},getStats:()=>({hasContext:!!n.getContext(),dpr:n.getPixelRatio(),landscapeReady:!!(B&&Q.attributes.position.count===16641),godRayCount:Y.length,trailActive:P.length===I,wakeEnergy:Number(P.reduce((e,o)=>e+o.z,0).toFixed(4)),particleCount:z,camPos:[Number(m.position.x.toFixed(3)),Number(m.position.y.toFixed(3)),Number(m.position.z.toFixed(3))],planeCount:p.length,visiblePlanes:p.filter(e=>e.mesh.visible).length,activeColors:[`#${y.uBaseColor.value.getHexString()}`,`#${y.uCrestColor.value.getHexString()}`,`#${y.uRimColor.value.getHexString()}`]}),destroy:()=>{Pe=!1,M.ticker.remove(be),E.forEach(e=>e()),p.forEach(e=>{var o,a;e.el.style.opacity="1",(a=(o=e.uniforms.uTexture.value)==null?void 0:o.dispose)==null||a.call(o),e.mat.dispose()}),Y.forEach(e=>e.mat.dispose()),ce.dispose(),de.dispose(),Q.dispose(),le.dispose(),k.dispose(),fe.dispose(),n.dispose()}}}export{it as initWebGLStage};
