import{W as ue,S as ce,O as ve,C as M,P as Q,a as ee,V,M as te,T as me,b as he,c as de,L as oe,N as pe}from"./three-vendor-D7AKmI9I.js";import{g as A}from"./motion-vendor-BZ3SF4kR.js";import{c as fe}from"./index-DB9t4F1M.js";const we=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`,ge=`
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
`,xe=`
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
`,ye=`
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
`;function Ee({canvas:O,lenis:b,getHorizontalState:H,getParallaxY:z}){if(!O)return null;let u;try{u=new ue({canvas:O,alpha:!0,antialias:!0,powerPreference:"high-performance"})}catch{return null}const ie=Math.min(window.devicePixelRatio||1,1.5);u.setPixelRatio(ie),u.setSize(window.innerWidth,window.innerHeight,!1);const P=new ce,m=new ve(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);m.position.z=50;const p={uTime:{value:0},uMouse:{value:new V(.5,.5)},uScrollVelocity:{value:0},uThemeColorA:{value:new M("#0A0908")},uThemeColorB:{value:new M("#47311E")}},k=new M("#0A0908"),G=new M("#47311E"),F=new Q(2,2),N=new ee({vertexShader:we,fragmentShader:ge,uniforms:p,depthWrite:!1,depthTest:!1}),R=new te(F,N);R.frustumCulled=!1,R.renderOrder=-10,P.add(R);const _=new Q(1,1,28,28),ne=new me,c=[],g=[],U=new Map;document.querySelectorAll(".chapter-runway").forEach(e=>{U.set(e,{docTop:0,height:0,stageAlpha:1})}),[...document.querySelectorAll("[data-webgl-img]")].forEach(e=>{const o=e.getAttribute("src");if(!o)return;const i=e.dataset.webglImg||"default",a=i==="hero",n=i==="story",r=i==="gallery",l=i==="parallax",f=l?Number(e.dataset.parallaxIdx||0):-1,t=e.closest(".hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap")||e.parentElement,x=e.closest(".chapter-runway"),y=r||l?14:0,h={uTexture:{value:new he},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new V(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:a?1.25:n?1.06:r?1.18:1.14},uPan:{value:new V(0,0)},uPlaneSize:{value:new V(1,1)},uTexAspect:{value:1},uRadiusPx:{value:y},uClipInset:{value:new de(0,0,0,0)}},d=new ee({vertexShader:xe,fragmentShader:ye,uniforms:h,transparent:!0,depthWrite:!1}),T=new te(_,d);T.renderOrder=a?2:n?3:r?4:5,T.visible=!0,P.add(T);const S={el:e,frameEl:t,runwayEl:x,kind:i,isHero:a,isStory:n,isHorizontal:r,isParallax:l,parallaxIdx:f,mesh:T,mat:d,uniforms:h,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,width:0,height:0,chapterAlpha:a?1:0,targetHover:0};ne.load(o,s=>{var E,C;s.minFilter=oe,s.magFilter=oe,s.colorSpace=pe,h.uTexture.value=s,(E=s.image)!=null&&E.width&&((C=s.image)!=null&&C.height)&&(h.uTexAspect.value=s.image.width/s.image.height),u.initTexture(s),S.ready=!0,h.uOpacity.value=1,e.style.opacity="0"});const w=e.closest("[data-webgl-hover]")||t;if(w){let s=null;const E=()=>{s=w.getBoundingClientRect(),S.targetHover=1},C=K=>{if(!s||s.width===0||s.height===0)return;const se=A.utils.clamp(0,1,(K.clientX-s.left)/s.width),le=A.utils.clamp(0,1,1-(K.clientY-s.top)/s.height);h.uHoverUv.value.set(se,le)},J=()=>{s=null,S.targetHover=0};w.addEventListener("mouseenter",E),w.addEventListener("pointermove",C,{passive:!0}),w.addEventListener("mouseleave",J),g.push(()=>{w.removeEventListener("mouseenter",E),w.removeEventListener("pointermove",C),w.removeEventListener("mouseleave",J)})}const re=x||t;g.push(fe(re,{onEnter:()=>{S.inViewport=!0},onLeave:()=>{S.inViewport=!1}})),c.push(S)});const I=()=>{const e=window.scrollY,o=window.scrollX,i=window.innerHeight,a=H?H():null;U.forEach((n,r)=>{const l=r.getBoundingClientRect();n.docTop=l.top+e,n.height=l.height}),c.forEach(n=>{const r=n.frameEl.getBoundingClientRect();if(n.width=r.width,n.height=r.height,n.uniforms.uPlaneSize.value.set(Math.max(1,r.width),Math.max(1,r.height)),n.runwayEl){const l=U.get(n.runwayEl),f=n.frameEl.closest(".sticky-stage"),t=f?f.getBoundingClientRect():r;n.stageLeft=r.left-(n.isHorizontal&&a&&a.currentX||0),n.stageTop=r.top-t.top,n.docTop=l?l.docTop:r.top+e,n.maxTravel=l?Math.max(0,l.height-i):0}else{const l=n.isParallax&&z?z(n.parallaxIdx):0;n.baseLeft=r.left+o,n.docTop=r.top+e-l}})};I(),u.compile(P,m);let W=null;const B=()=>{clearTimeout(W),W=setTimeout(()=>{const e=window.innerWidth,o=window.innerHeight;u.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),u.setSize(e,o,!1),m.left=-e/2,m.right=e/2,m.top=o/2,m.bottom=-o/2,m.updateProjectionMatrix(),I(),u.compile(P,m)},60)};window.addEventListener("resize",B,{passive:!0}),g.push(()=>{clearTimeout(W),window.removeEventListener("resize",B)});const D=new ResizeObserver(B);D.observe(document.body),g.push(()=>D.disconnect());const v={tx:.5,ty:.5,cx:.5,cy:.5},X=e=>{v.tx=e.clientX/Math.max(1,window.innerWidth),v.ty=1-e.clientY/Math.max(1,window.innerHeight)};window.addEventListener("pointermove",X,{passive:!0}),g.push(()=>window.removeEventListener("pointermove",X));let Y=document.hidden;const Z=()=>{Y=document.hidden};document.addEventListener("visibilitychange",Z),g.push(()=>document.removeEventListener("visibilitychange",Z));let L=0,j=window.scrollY,q=!0;const ae=performance.now(),$=()=>{if(!q||Y)return;const e=(performance.now()-ae)*.001,o=b?b.scroll:window.scrollY,i=o-j;j=o;const a=A.utils.clamp(-1,1,(b&&Math.abs(b.velocity)>.01?b.velocity:i)/14);L+=(a-L)*.1,v.cx+=(v.tx-v.cx)*.08,v.cy+=(v.ty-v.cy)*.08,p.uThemeColorA.value.lerp(k,.06),p.uThemeColorB.value.lerp(G,.06),p.uTime.value=e,p.uMouse.value.set(v.cx,v.cy),p.uScrollVelocity.value=L;const n=window.innerWidth,r=window.innerHeight,l=H?H():null;for(let f=0;f<c.length;f++){const t=c[f];if(!t.ready||!t.inViewport||t.width===0||t.height===0){t.mesh.visible=!1;continue}let x=t.baseLeft,y=0;if(t.runwayEl){const d=o-t.docTop,T=d<0?-d:d>t.maxTravel?t.maxTravel-d:0;x=t.stageLeft+(t.isHorizontal&&l&&l.currentX||0),y=t.stageTop+T}else{const d=t.isParallax&&z?z(t.parallaxIdx):0;y=t.docTop-o+d}const h=t.runwayEl?t.chapterAlpha:1;if(h<=.005||x+t.width<-140||x>n+140||y+t.height<-140||y>r+140){t.mesh.visible=!1;continue}t.mesh.visible=!0,t.mesh.scale.set(t.width,t.height,1),t.mesh.position.x=x+t.width/2-n/2,t.mesh.position.y=-(y+t.height/2-r/2),t.uniforms.uOpacity.value=h,t.uniforms.uTime.value=e,t.uniforms.uScrollVelocity.value=L,t.uniforms.uHover.value+=(t.targetHover-t.uniforms.uHover.value)*.12}u.render(P,m)};return A.ticker.add($),{renderer:u,measure:I,setHeroUniforms:({zoom:e,clipInset:o,radiusPx:i})=>{const a=c.find(n=>n.isHero);a&&(typeof e=="number"&&(a.uniforms.uZoom.value=e),o&&a.uniforms.uClipInset.value.set(o[0],o[1],o[2],o[3]),typeof i=="number"&&(a.uniforms.uRadiusPx.value=i))},setStoryUniforms:({zoom:e,panY:o})=>{const i=c.find(a=>a.isStory);i&&(typeof e=="number"&&(i.uniforms.uZoom.value=e),typeof o=="number"&&(i.uniforms.uPan.value.y=o))},setHorizontalCardPan:(e,o)=>{const i=c.filter(a=>a.isHorizontal);i[e]&&(i[e].uniforms.uPan.value.x=o)},setParallaxPan:(e,o)=>{const i=c.find(a=>a.isParallax&&a.parallaxIdx===e);i&&(i.uniforms.uPan.value.y=o)},setRunwayAlpha:(e,o)=>{c.forEach(i=>{i.runwayEl===e&&(i.chapterAlpha=o)})},setThemeColors:(e,o)=>{k.set(e),G.set(o)},getStats:()=>({hasContext:!!u.getContext(),dpr:u.getPixelRatio(),planeCount:c.length,visiblePlanes:c.filter(e=>e.mesh.visible).length,activeColors:[`#${p.uThemeColorA.value.getHexString()}`,`#${p.uThemeColorB.value.getHexString()}`]}),destroy:()=>{q=!1,A.ticker.remove($),g.forEach(e=>e()),c.forEach(e=>{var o,i;e.el.style.opacity="1",(i=(o=e.uniforms.uTexture.value)==null?void 0:o.dispose)==null||i.call(o),e.mat.dispose()}),_.dispose(),F.dispose(),N.dispose(),u.dispose()}}}export{Ee as initWebGLStage};
