import{W as Ve,S as xe,P as He,V as R,C as A,a as ye,b as ee,c as W,M as Pe,B as ze,d as Y,A as Le,e as Re,O as De,T as Fe,f as Be,g as Ue,L as Ce,N as Ne}from"./three-vendor-CUcL9cEv.js";import{g as D}from"./motion-vendor-BZ3SF4kR.js";import{c as Ie}from"./index-DoSGgRJt.js";const We=`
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
`,Oe=`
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
`,_e=`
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
`,ke=`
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
`,Ge=`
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
`,je=`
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
`,E=[{p:0,pos:new R(0,.6,6.2)},{p:.25,pos:new R(-.9,1.1,4.9)},{p:.5,pos:new R(1.1,.3,4.4)},{p:.75,pos:new R(-.5,1.8,5.5)},{p:1,pos:new R(0,.4,6.8)}];function qe(O,g){const x=D.utils.clamp(0,1,O);for(let h=0;h<E.length-1;h++){const C=E[h],n=E[h+1];if(x>=C.p&&x<=n.p){const M=(x-C.p)/Math.max(1e-4,n.p-C.p),b=M*M*(3-2*M);g.lerpVectors(C.pos,n.pos,b);return}}g.copy(E[E.length-1].pos)}function $e({canvas:O,lenis:g,getHorizontalState:x,getParallaxY:h,getDocProgress:C}){if(!O)return null;let n;try{n=new Ve({canvas:O,alpha:!0,antialias:!1,powerPreference:"high-performance"})}catch{return null}const M=Math.min(window.devicePixelRatio||1,1.5);n.setPixelRatio(M),n.setSize(window.innerWidth,window.innerHeight,!1),n.autoClear=!1;const b=new xe,m=new He(42,window.innerWidth/Math.max(1,window.innerHeight),.1,80);m.position.copy(E[0].pos);const _=E[0].pos.clone(),k=new R,te=new A("#0A0908"),oe=new A("#2B1D13"),Z=new A("#C5A880"),f={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new W(.5,.5)},uBaseColor:{value:new A("#0A0908")},uCrestColor:{value:new A("#2B1D13")},uRimColor:{value:new A("#C5A880")},uFogDensity:{value:.068}},X=new ye(36,26,128,128),ae=new ee({vertexShader:We,fragmentShader:Oe,uniforms:f,depthWrite:!1,depthTest:!1}),F=new Pe(X,ae);F.renderOrder=-2,F.rotation.x=-Math.PI*.34,F.position.set(0,-1.5,-5.8),b.add(F);const V=600,G=new Float32Array(V*3),ie=new Float32Array(V),re=new Float32Array(V),ne=new Float32Array(V);for(let e=0;e<V;e++){const o=Math.sin(e*12.9898)*43758.5453,a=Math.sin(e*78.233)*28411.1234,t=Math.sin(e*39.425)*19341.7654,r=o-Math.floor(o),c=a-Math.floor(a),v=t-Math.floor(t);G[e*3]=(r-.5)*22,G[e*3+1]=(c-.5)*12.5,G[e*3+2]=-12+v*14,ie[e]=.45+e%7*.22,re[e]=r*Math.PI*2,ne[e]=.35+v*.9}const H=new ze;H.setAttribute("position",new Y(G,3)),H.setAttribute("aScale",new Y(ie,1)),H.setAttribute("aPhase",new Y(re,1)),H.setAttribute("aDepthLayer",new Y(ne,1));const z={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new W(.5,.5)},uDpr:{value:M},uParticleColor:{value:new A("#D9C3B0")}},se=new ee({vertexShader:_e,fragmentShader:ke,uniforms:z,transparent:!0,depthWrite:!1,depthTest:!1,blending:Le}),le=new Re(H,se);le.renderOrder=-1,b.add(le);const j=new xe,w=new De(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);w.position.z=50;const ce=new ye(1,1,28,28),be=new Fe,u=[],S=[],K=new Map;document.querySelectorAll(".chapter-runway").forEach(e=>{K.set(e,{docTop:0,height:0,stageAlpha:1})}),[...document.querySelectorAll("[data-webgl-img]")].forEach(e=>{const o=e.getAttribute("src");if(!o)return;const a=e.dataset.webglImg||"default",t=a==="hero",r=a==="story",c=a==="gallery",v=a==="parallax",q=v?Number(e.dataset.parallaxIdx||0):-1,T=e.closest(".hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap")||e.parentElement,i=e.closest(".chapter-runway"),L=c||v?14:0,p={uTexture:{value:new Be},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new W(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:t?1.25:r?1.06:c?1.18:1.14},uPan:{value:new W(0,0)},uPlaneSize:{value:new W(1,1)},uTexAspect:{value:1},uRadiusPx:{value:L},uEdgeBlend:{value:t||r?1:0},uClipInset:{value:new Ue(0,0,0,0)}},U=new ee({vertexShader:Ge,fragmentShader:je,uniforms:p,transparent:!0,depthWrite:!1}),d=new Pe(ce,U);d.renderOrder=t?2:r?3:c?4:5,d.visible=!0,j.add(d);const y={el:e,frameEl:T,runwayEl:i,kind:a,isHero:t,isStory:r,isHorizontal:c,isParallax:v,parallaxIdx:q,mesh:d,mat:U,uniforms:p,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,width:0,height:0,chapterAlpha:t?1:0,targetHover:0};be.load(o,s=>{var N,I;s.minFilter=Ce,s.magFilter=Ce,s.colorSpace=Ne,p.uTexture.value=s,(N=s.image)!=null&&N.width&&((I=s.image)!=null&&I.height)&&(p.uTexAspect.value=s.image.width/s.image.height),n.initTexture(s),y.ready=!0,p.uOpacity.value=1,e.style.opacity="0"});const P=e.closest("[data-webgl-hover]")||T;if(P){let s=null;const N=()=>{s=P.getBoundingClientRect(),y.targetHover=1},I=ge=>{if(!s||s.width===0||s.height===0)return;const Ee=D.utils.clamp(0,1,(ge.clientX-s.left)/s.width),Me=D.utils.clamp(0,1,1-(ge.clientY-s.top)/s.height);p.uHoverUv.value.set(Ee,Me)},we=()=>{s=null,y.targetHover=0};P.addEventListener("mouseenter",N),P.addEventListener("pointermove",I,{passive:!0}),P.addEventListener("mouseleave",we),S.push(()=>{P.removeEventListener("mouseenter",N),P.removeEventListener("pointermove",I),P.removeEventListener("mouseleave",we)})}const Ae=i||T;S.push(Ie(Ae,{onEnter:()=>{y.inViewport=!0},onLeave:()=>{y.inViewport=!1}})),u.push(y)});const Se=(e,o)=>{let a=0,t=0,r=e;for(;r&&r!==o;)a+=r.offsetLeft,t+=r.offsetTop,r=r.offsetParent;return{left:a,top:t}},$=()=>{const e=window.scrollY,o=window.scrollX,a=window.innerHeight;x&&x(),K.forEach((t,r)=>{t.docTop=r.offsetTop,t.height=r.offsetHeight}),u.forEach(t=>{if(t.width=t.frameEl.offsetWidth,t.height=t.frameEl.offsetHeight,t.uniforms.uPlaneSize.value.set(Math.max(1,t.width),Math.max(1,t.height)),t.runwayEl){const r=K.get(t.runwayEl),c=t.frameEl.closest(".sticky-stage"),v=Se(t.frameEl,c);t.stageLeft=v.left,t.stageTop=v.top,t.docTop=r?r.docTop:0,t.maxTravel=r?Math.max(0,r.height-a):0}else{const r=t.frameEl.getBoundingClientRect(),c=t.isParallax&&h?h(t.parallaxIdx):0;t.baseLeft=r.left+o,t.docTop=r.top+e-c}})};$(),n.compile(b,m),n.compile(j,w);let J=null;const Q=()=>{clearTimeout(J),J=setTimeout(()=>{const e=window.innerWidth,o=window.innerHeight,a=Math.min(window.devicePixelRatio||1,1.5);n.setPixelRatio(a),n.setSize(e,o,!1),z.uDpr.value=a,m.aspect=e/Math.max(1,o),m.updateProjectionMatrix(),w.left=-e/2,w.right=e/2,w.top=o/2,w.bottom=-o/2,w.updateProjectionMatrix(),$(),n.compile(b,m),n.compile(j,w)},60)};window.addEventListener("resize",Q,{passive:!0}),S.push(()=>{clearTimeout(J),window.removeEventListener("resize",Q)});const ue=new ResizeObserver(Q);ue.observe(document.body),S.push(()=>ue.disconnect());const l={tx:.5,ty:.5,cx:.5,cy:.5},ve=e=>{l.tx=e.clientX/Math.max(1,window.innerWidth),l.ty=1-e.clientY/Math.max(1,window.innerHeight)};window.addEventListener("pointermove",ve,{passive:!0}),S.push(()=>window.removeEventListener("pointermove",ve));let pe=document.hidden;const me=()=>{pe=document.hidden};document.addEventListener("visibilitychange",me),S.push(()=>document.removeEventListener("visibilitychange",me));let B=0,de=window.scrollY,fe=!0;const Te=performance.now(),he=()=>{if(!fe||pe)return;const e=(performance.now()-Te)*.001,o=g?g.scroll:window.scrollY,a=o-de;de=o;const t=D.utils.clamp(-1,1,(g&&Math.abs(g.velocity)>.01?g.velocity:a)/14);B+=(t-B)*.1,l.cx+=(l.tx-l.cx)*.08,l.cy+=(l.ty-l.cy)*.08,f.uBaseColor.value.lerp(te,.06),f.uCrestColor.value.lerp(oe,.06),f.uRimColor.value.lerp(Z,.06),f.uTime.value=e,f.uMouse.value.set(l.cx,l.cy),f.uScrollVelocity.value=B,z.uTime.value=e,z.uScrollVelocity.value=B,z.uMouse.value.set(l.cx,l.cy),z.uParticleColor.value.lerp(Z,.06);const r=C?C():0;qe(r,k),_.x=k.x+(l.cx-.5)*.7,_.y=k.y+(l.cy-.5)*.44,_.z=k.z,m.position.lerp(_,.06),m.lookAt((l.cx-.5)*.45,-.25+(l.cy-.5)*.2,-4.5);const c=window.innerWidth,v=window.innerHeight,q=x?x():null;for(let T=0;T<u.length;T++){const i=u[T];if(!i.ready||!i.inViewport||i.width===0||i.height===0){i.mesh.visible=!1;continue}let L=i.baseLeft,p=0;if(i.runwayEl){const d=o-i.docTop,y=d<0?-d:d>i.maxTravel?i.maxTravel-d:0;L=i.stageLeft+(i.isHorizontal&&q&&q.currentX||0),p=i.stageTop+y}else{const d=i.isParallax&&h?h(i.parallaxIdx):0;p=i.docTop-o+d}const U=i.runwayEl?i.chapterAlpha:1;if(U<=.005||L+i.width<-140||L>c+140||p+i.height<-140||p>v+140){i.mesh.visible=!1;continue}i.mesh.visible=!0,i.mesh.scale.set(i.width,i.height,1),i.mesh.position.x=L+i.width/2-c/2,i.mesh.position.y=-(p+i.height/2-v/2),i.uniforms.uOpacity.value=U,i.uniforms.uTime.value=e,i.uniforms.uScrollVelocity.value=B,i.uniforms.uHover.value+=(i.targetHover-i.uniforms.uHover.value)*.12}n.clearColor(),n.render(b,m),n.render(j,w)};return D.ticker.add(he),{renderer:n,measure:$,setHeroUniforms:({zoom:e,clipInset:o,radiusPx:a})=>{const t=u.find(r=>r.isHero);t&&(typeof e=="number"&&(t.uniforms.uZoom.value=e),o&&t.uniforms.uClipInset.value.set(o[0],o[1],o[2],o[3]),typeof a=="number"&&(t.uniforms.uRadiusPx.value=a))},setStoryUniforms:({zoom:e,panY:o})=>{const a=u.find(t=>t.isStory);a&&(typeof e=="number"&&(a.uniforms.uZoom.value=e),typeof o=="number"&&(a.uniforms.uPan.value.y=o))},setHorizontalCardPan:(e,o)=>{const a=u.filter(t=>t.isHorizontal);a[e]&&(a[e].uniforms.uPan.value.x=o)},setParallaxPan:(e,o)=>{const a=u.find(t=>t.isParallax&&t.parallaxIdx===e);a&&(a.uniforms.uPan.value.y=o)},setRunwayAlpha:(e,o)=>{u.forEach(a=>{a.runwayEl===e&&(a.chapterAlpha=o)})},setThemeColors:(e,o,a="#C5A880")=>{te.set(e),oe.set(o),Z.set(a)},getStats:()=>({hasContext:!!n.getContext(),dpr:n.getPixelRatio(),landscapeReady:!!(F&&X.attributes.position.count===16641),particleCount:V,camPos:[Number(m.position.x.toFixed(3)),Number(m.position.y.toFixed(3)),Number(m.position.z.toFixed(3))],planeCount:u.length,visiblePlanes:u.filter(e=>e.mesh.visible).length,activeColors:[`#${f.uBaseColor.value.getHexString()}`,`#${f.uCrestColor.value.getHexString()}`,`#${f.uRimColor.value.getHexString()}`]}),destroy:()=>{fe=!1,D.ticker.remove(he),S.forEach(e=>e()),u.forEach(e=>{var o,a;e.el.style.opacity="1",(a=(o=e.uniforms.uTexture.value)==null?void 0:o.dispose)==null||a.call(o),e.mat.dispose()}),ce.dispose(),X.dispose(),ae.dispose(),H.dispose(),se.dispose(),n.dispose()}}}export{$e as initWebGLStage};
