// Water, polished-floor reflections, glass, beams, portals, rings of light and GPU particles. All drawn on the transparent layer.
import * as T from 'three';
import { NOISE, SKY, FOG, DEPTH } from '../render/glsl.js';
import { U, pick } from '../render/materials.js';
const SK = ['uZenith', 'uHorizon', 'uGroundC', 'uSunC', 'uSunDir', 'uSunGlow', 'uStars', 'uCirrus', 'uTime', 'uFogD', 'uFogY', 'uFogK', 'uFogC'];
const V = (x, y, z) => new T.Vector3(x, y, z);
const HEAD = `${NOISE}${SKY}${FOG}${DEPTH}uniform sampler2D tScene;uniform vec2 uRes;varying vec3 vW;`;
const SSR = /* glsl */`
vec4 ssr(vec3 w,vec3 r){
 #if SSRN>0
  vec3 p=(viewMatrix*vec4(w,1.)).xyz,d=normalize((viewMatrix*vec4(r,0.)).xyz);if(d.z>.75)return vec4(0.);float st=.22,t=.08+ign(gl_FragCoord.xy)*.18;vec2 hu=vec2(-1.);float ed=0.;
  for(int i=0;i<SSRN;i++){t+=st;st*=1.13;vec3 q=p+d*t;if(q.z>-.3)break;vec4 c=uProj*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float sd=linD(textureLod(tDepth,u,0.).r),qd=-q.z;
   if(sd<qd&&qd-sd<st*1.8+.35){float a=t-st,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;vec3 e=p+d*m;vec4 g=uProj*vec4(e,1.);u=g.xy/g.w*.5+.5;if(linD(textureLod(tDepth,u,0.).r)<-e.z)b=m;else a=m;}hu=u;break;}}
  if(hu.x<0.)return vec4(0.);vec2 e=smoothstep(vec2(0.),vec2(.12),hu)*smoothstep(vec2(0.),vec2(.12),1.-hu);return vec4(min(textureLod(tScene,hu,0.).rgb,vec3(6.)),e.x*e.y);
 #else
  return vec4(0.);
 #endif
}`;
const VW = `varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export class Fx {
  constructor(pipe, q) { this.pipe = pipe; this.q = q; this.root = new T.Group(); this.sh = { ...pipe.cu, tScene: { value: null }, ...pick(...SK), tN3: U.tN3 }; this.rip = { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, -99, 0)) }; this.ri = 0; this.rain = { value: 0 }; this.t = 0; this.live = []; }
  mat(fs, u = {}, o = {}) { const m = new T.ShaderMaterial({ vertexShader: o.vs || VW, fragmentShader: `precision highp sampler3D;uniform sampler3D tN3;varying vec2 vU;${HEAD}${o.ssr ? SSR : ''}${fs}`, uniforms: { ...this.sh, ...u }, transparent: true, depthWrite: false, defines: { SSRN: this.pipe.toggles.reflections ? this.q.ssr : 0 }, ...(o.p || {}) }); return m; }
  add(m, order = 0) { m.layers.set(1); m.renderOrder = order; m.frustumCulled = false; this.root.add(m); return m; }
  sync() { this.sh.tScene.value = this.pipe.A.texture; for (const k of ['tDepth', 'uNF', 'uProj', 'uInvProj', 'uInvView', 'uRes']) this.sh[k].value = this.pipe.cu[k].value; }
  ripple(x, z, y, a = 1) { this.rip.value[this.ri++ % 10].set(x, z, this.t, a); }

  pool(o, col) { // reflective pond: refraction with absorption, SSR over a sky fallback, rings, rain and shore foam
    const g = new T.PlaneGeometry(o.w + 2.4, o.d + 2.4).rotateX(-Math.PI / 2), m = this.add(new T.Mesh(g, this.waterMat(col, o)), 1); m.position.set(o.x, o.ys[0], o.z); return m;
  }
  waterMat(col, o = {}) {
    return this.mat(/* glsl */`uniform vec4 uRip[10];uniform float uRain,uIce;uniform vec3 uDeep;uniform vec2 uFlow;
     float wv(vec2 p){vec2 q=p+uFlow*uTime*.25;float a=textureLod(tN3,vec3(q*.13,uTime*.018),0.).b,b=textureLod(tN3,vec3(q.yx*.31+3.,uTime*.03),0.).b,c=textureLod(tN3,vec3(q*.75-uTime*.02,.5),0.).b;return a*.60+b*.28+c*.10;}
     float hgt(vec2 p){float h=wv(p)*.55;for(int i=0;i<10;i++){vec4 r=uRip[i];float t=uTime-r.z;if(t<0.||t>3.4)continue;float d=distance(p,r.xy)-t*1.35;h+=r.w*sin(d*15.)*exp(-d*d*9.)*exp(-t*1.4)*.20;}
      if(uRain>.01){for(int k=0;k<2;k++){vec2 q=p*(1.6+float(k)*.7)+float(k)*9.;vec2 c=floor(q);vec2 o=h22(c+3.);float t=fract(uTime*.9+o.x*7.);float d=length(fract(q)-.5-(o-.5)*.5)-t*.42;h+=uRain*sin(d*46.)*exp(-d*d*320.)*(1.-t)*.09;}}return h;}
     void main(){vec3 v=normalize(vW-cameraPosition);vec2 e=vec2(.05,0.);float h=hgt(vW.xz);vec3 n=normalize(vec3(h-hgt(vW.xz+e),.05*mix(1.9,9.,uIce),h-hgt(vW.xz+e.yx)));
      vec2 su=gl_FragCoord.xy/uRes;float dz=linD(gl_FragCoord.z),sd=linD(textureLod(tDepth,su,0.).r);float th=max(sd-dz,0.);if(th*-v.y>7.)discard;vec2 ru=su+n.xz*.045*clamp(th,0.,1.);float s2=linD(textureLod(tDepth,ru,0.).r);if(s2<dz){ru=su;s2=sd;}float dep=max(s2-dz,0.)*max(-v.y,.12)*1.5;
      vec3 base=textureLod(tScene,ru,0.).rgb;vec3 ab=exp(-dep*(vec3(1.05)-uDeep)*1.5);float caus=pow(1.-abs(textureLod(tN3,vec3((vW.xz+v.xz*dep)*.34,uTime*.045),0.).b*2.-1.),6.)*exp(-dep*1.2);vec3 under=base*ab*(1.+caus*.9)+uDeep*(.16+.22*uSunDir.y)*uSunC*.28*(1.-ab)+uDeep*uHorizon*.22*(1.-ab);
      vec3 r=reflect(v,n);r.y=abs(r.y);vec3 sky=skyBase(r);vec4 s=ssr(vW,r);vec3 ref=mix(sky,s.rgb,s.a);float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);f=clamp(f*1.15+.05,0.,1.);
      vec3 c=mix(under,ref,f);float sp=pow(max(dot(r,uSunDir),0.),mix(420.,90.,uIce));c+=uSunC*sp*1.6;
      float foam=smoothstep(.16,.0,dep+(textureLod(tN3,vec3(vW.xz*.7+uTime*.02,.2),0.).b-.5)*.22)*(1.-uIce);c=mix(c,vec3(.9,.95,.95)*(uHorizon*.5+.35),foam*.55);
      if(uIce>.01){float cr=1.-smoothstep(.0,.035,abs(textureLod(tN3,vec3(vW.xz*.12,.8),0.).b-.5));vec3 ic=vec3(.62,.78,.88)*(uHorizon*.35+.45)+cr*.25;c=mix(c,mix(ic,ref,f*.8+.08),uIce*.85);}
      c=applyFog(c,cameraPosition,vW);gl_FragColor=vec4(c,smoothstep(0.,.05,th));}`,
      { uRip: this.rip, uRain: this.rain, uIce: { value: 0 }, uDeep: { value: new T.Color(col) }, uFlow: { value: new T.Vector2(...(o.flow || [.12, .2])) } }, { ssr: true });
  }
  fall(x, y, z, ry, w, h) { // waterfall ribbon: thrown over the lip, then torn by noise as it drops
    const g = new T.PlaneGeometry(1, 1, 8, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = .5 - p.getY(i), k = t * h; p.setXYZ(i, u * w * (1 + t * .7), t < .04 ? .02 : -(k - .04 * h), .12 + Math.min(1, t * 6) * .55 + Math.sqrt(k) * .22 + Math.cos(u * 5) * .08); }
    const m = this.add(new T.Mesh(g, this.mat(/* glsl */`void main(){float t=1.-vU.y;float sp=uTime*.9;vec2 q=vec2(vU.x*${(w * .8).toFixed(2)},t*${(h * .16).toFixed(2)});float a=textureLod(tN3,vec3(q.x*.8,q.y*.42-sp*.32,.1),0.).b,b=textureLod(tN3,vec3(q.x*2.6,q.y*.8-sp*.62,.6),0.).b;float s=a*.6+b*.5;float ed=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);float al=ed*mix(.92,smoothstep(.40,.70,s),smoothstep(.02,.45,t))*smoothstep(1.,.45,t);vec3 c=mix(uHorizon*.55+vec3(.10,.16,.18),vec3(.92,.96,1.)*(.45+.5*uHorizon)+uSunC*.10,smoothstep(.36,.72,s));c=applyFog(c,cameraPosition,vW);gl_FragColor=vec4(c,al);}`, {}, { p: { side: T.DoubleSide } })), 2); m.position.set(x, y, z); m.rotation.y = ry; return m;
  }
  sheen(quads, k = .55, puddle = 0) { // additive SSR layer for polished or rain-wet floors
    const P = [], I = [], uv = []; for (const [x, y, z, w, d] of quads) { const n = P.length / 3; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { P.push(x + a * w / 2, y, z + b * d / 2); uv.push(a, b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); const u = { uK: { value: k }, uPud: { value: puddle }, uRain: this.rain };
    const m = this.add(new T.Mesh(g, this.mat(/* glsl */`uniform float uK,uPud,uRain;void main(){vec3 v=normalize(vW-cameraPosition);float a=textureLod(tN3,vec3(vW.xz*.9,.3),0.).b-.5,b=textureLod(tN3,vec3(vW.zx*.9+4.,.3),0.).b-.5;vec3 n=normalize(vec3(a*.05,1.,b*.05));if(uRain>.01){vec2 q=vW.xz*2.1;vec2 c=floor(q),o=h22(c);float t=fract(uTime+o.x*5.),d=length(fract(q)-.5)-t*.4;n.xz+=uRain*.10*sin(d*40.)*exp(-d*d*260.)*(1.-t);n=normalize(n);}
      float pu=mix(1.,smoothstep(.44,.58,textureLod(tN3,vec3(vW.xz*.11,.9),0.).b),uPud);if(pu*uK<.01)discard;vec3 r=reflect(v,n);vec4 s=ssr(vW,r);vec3 c=mix(skyBase(r)*.55,s.rgb,s.a);float f=.05+.95*pow(1.-max(dot(-v,n),0.),4.);float sd=linD(textureLod(tDepth,gl_FragCoord.xy/uRes,0.).r);float vis=smoothstep(.10,.03,abs(sd-linD(gl_FragCoord.z)));gl_FragColor=vec4(c*f*uK*pu*(1.-fogAmt(cameraPosition,vW)),vis);}`, u, { ssr: true, p: { blending: T.AdditiveBlending } })), 0); m.userData.u = u; return m;
  }
  beam(col = 0xfff0c0) { const m = this.add(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 10, 1, true), this.mat(`uniform vec3 uCol;void main(){float e=pow(1.-abs(vU.x*2.-1.),.6);vec3 v=normalize(cameraPosition-vW);float n=textureLod(tN3,vW*.35+vec3(uTime*.03),0.).b;gl_FragColor=vec4(uCol*(1.0+n*1.6),.62);}`, { uCol: { value: new T.Color(col) } }, { p: { blending: T.AdditiveBlending, side: T.DoubleSide } })), 3); m.userData.set = (a, b) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); m.visible = l > .01; m.position.copy(A).addScaledVector(d, .5); m.scale.set(.035, l, .035); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; return m; }
  gate(w = 1.5, h = 2.4) { const u = { uOpen: { value: 0 }, uCol: { value: new T.Color(0xffe0a0) } }, m = this.add(new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), this.mat(`uniform float uOpen;uniform vec3 uCol;void main(){float x=vU.x*2.-1.,y=vU.y;float a=textureLod(tN3,vec3(x*.55,y*.10-uTime*.05,uTime*.03),0.).b,b=textureLod(tN3,vec3(x*1.9+3.,y*.22-uTime*.11,.5),0.).b;float r=smoothstep(.40,.62,a)*.7+smoothstep(.46,.60,b)*.5;float side=1.-pow(abs(x),6.);float g=(.22+r)*side*smoothstep(1.02,.55,y)*mix(1.5,.8,y)+pow(abs(x),10.)*.6*smoothstep(1.,.3,y)+smoothstep(.10,.0,y)*.7*side;gl_FragColor=vec4(uCol*(.75+r*.9),clamp(g,0.,1.)*uOpen*.8);}`, u, { p: { blending: T.AdditiveBlending, side: T.DoubleSide } })), 4); m.userData.u = u; return m; }
  veil(col) { return this.add(new T.Mesh(new T.PlaneGeometry(1.5, 2), this.mat(`uniform vec3 uCol;uniform float uSolid;void main(){float n=textureLod(tN3,vec3(vU*vec2(.8,1.),uTime*.03),0.).b;float e=max(abs(vU.x-.5),abs(vU.y-.5));float hex=smoothstep(.42,.5,abs(fract(vU.y*14.)-.5));vec3 v=normalize(vW-cameraPosition);vec3 sc=textureLod(tScene,gl_FragCoord.xy/uRes+(n-.5)*.02,0.).rgb;vec3 c=sc*mix(vec3(1.),uCol,.75)+uCol*(.12+hex*.14*uSolid+smoothstep(.45,.5,e)*1.4);gl_FragColor=vec4(c,mix(.35,.94,uSolid));}`, { uCol: { value: new T.Color(col) }, uSolid: { value: 1 } }, { p: { side: T.DoubleSide } })), 3); }

  /** stateless GPU particles wrapped in a box around the camera target */
  ambient(kind, n, cols) {
    const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; const s = new Float32Array(n * 4), c = new Float32Array(n * 3), C = new T.Color(); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); C.set(cols[i % cols.length]); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('aS', new T.InstancedBufferAttribute(s, 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
    const D = { petal: { v: [.35, -.55, .1], size: .085, box: [26, 13, 26], wind: 1.2, mode: 1 }, dust: { v: [.12, .02, 0], size: .035, box: [22, 9, 22], wind: .5, mode: 0 }, pollen: { v: [.1, .06, .05], size: .045, box: [22, 9, 22], wind: .7, mode: 0 }, mote: { v: [0, .14, 0], size: .035, box: [24, 12, 24], wind: .25, mode: 0 }, snow: { v: [.15, -.6, .1], size: .045, box: [26, 14, 26], wind: .8, mode: 2 }, rain: { v: [0, -11, 0], size: .02, box: [22, 13, 22], wind: .5, mode: 3 }, wind: { v: [0, 0, 0], size: .02, box: [1, 1, 1], wind: 0, mode: 4 } }[kind];
    const u = { uV: { value: V(...D.v) }, uBox: { value: V(...D.box) }, uSize: { value: D.size }, uK: { value: 1 }, uC: { value: V(0, 0, 0) }, uWind: U.uWind, uHero: U.uHero, uW: { value: D.wind } };
    const vs = /* glsl */`attribute vec4 aS;attribute vec3 aC;varying vec3 vW,vC;varying vec2 vU;varying float vA;uniform vec3 uV,uBox,uC,uWind,uHero;uniform float uSize,uTime,uW,uK;
     void main(){vU=uv;vC=aC;float sp=.6+.8*aS.w;vec3 p=aS.xyz*uBox+(uV*sp+vec3(uWind.x,0.,uWind.z)*uW)*uTime;p+=vec3(sin(uTime*.9*sp+aS.x*40.),sin(uTime*.7+aS.y*30.)*.5,cos(uTime*.8*sp+aS.z*40.))*${D.mode === 3 ? '0.' : '.35'};p=mod(p-uC+uBox*.5,uBox)-uBox*.5+uC;
      vec3 hd=p-uHero-vec3(0.,.6,0.);float hl=length(hd);p+=hd/max(hl,.01)*smoothstep(1.3,.2,hl)*.8; // parted by the walker
      vec3 e=abs(p-uC)/(uBox*.5);vA=smoothstep(1.,.75,max(e.x,max(e.y,e.z)))*uK;vW=p;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float s=uSize*(.6+.9*aS.w);
      ${D.mode === 1 ? 'float a=uTime*(1.+aS.x*2.)+aS.y*40.,b2=uTime*1.7+aS.z*30.;vec3 q=R*(position.x*cos(a)-position.y*sin(a)*.6)+Up*(position.x*sin(a)+position.y*cos(a)*.6)*abs(cos(b2)*.8+.2);p+=q*s;' : D.mode === 3 ? 'p+=R*position.x*s*.35+vec3(uWind.x*.05,1.,uWind.z*.05)*position.y*.55;' : 'p+=(R*position.x+Up*position.y)*s;'}
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
    const fs = /* glsl */`varying vec3 vC;varying float vA;void main(){vec2 p=vU*2.-1.;float r=length(p);float a=${D.mode === 1 ? 'smoothstep(1.,.82,length(p*vec2(1.25,1.)+vec2(0.,.2*p.x*p.x)))' : D.mode === 3 ? '(1.-abs(p.x))*(1.-p.y*p.y)*.30' : 'pow(max(1.-r,0.),2.)'};float sd=linD(textureLod(tDepth,gl_FragCoord.xy/uRes,0.).r)-linD(gl_FragCoord.z);a*=vA*clamp(sd*4.,0.,1.);if(a<.01)discard;vec3 c=${D.mode === 1 || D.mode === 2 ? 'vC*(uHorizon*.45+uSunC*.28+.12)' : D.mode === 3 ? '(uHorizon*.8+.25)' : 'vC*(1.1+uSunC*.5)'};gl_FragColor=vec4(applyFog(c,cameraPosition,vW),a);}`;
    const m = this.add(new T.Mesh(g, this.mat(fs, u, { vs, p: { blending: D.mode === 0 ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide } })), 5); m.userData.u = u; return m;
  }
  /** pooled event particles with gravity and ground bounce */
  initBurst(n = 420) {
    this.bn = n; this.bi = 0; this.bp = [...Array(n)].map(() => ({ l: 0, p: V(0, -999, 0), v: V(0, 0, 0), c: new T.Color(), s: 0, g: 0, m: 1 })); const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; this.ba = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.bc = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aP', this.ba); g.setAttribute('aC', this.bc);
    this.add(new T.Mesh(g, this.mat(`varying vec4 vC;void main(){float r=length(vU*2.-1.);float a=pow(max(1.-r,0.),1.6)*vC.a;if(a<.01)discard;gl_FragColor=vec4(vC.rgb*1.6,a);}`, {}, { vs: `attribute vec4 aP,aC;varying vec4 vC;varying vec3 vW;varying vec2 vU;void main(){vU=uv;vC=aC;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vW=aP.xyz+(R*position.x+Up*position.y)*aP.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, p: { blending: T.AdditiveBlending } })), 6);
  }
  burst(x, y, z, n, col, o = {}) { for (let i = 0; i < n * (this.q.simple ? .5 : 1); i++) { const q = this.bp[this.bi++ % this.bn], a = Math.random() * 6.28, u = Math.random(); q.l = q.m = (o.life || 1) * (.6 + Math.random() * .8); q.p.set(x + (Math.random() - .5) * (o.w || .4), y + Math.random() * (o.h || .3), z + (Math.random() - .5) * (o.d || o.w || .4)); const s = (o.sp ?? 1.6) * (.4 + u); q.v.set(Math.cos(a) * s, (o.up ?? 1.6) * (.4 + Math.random()), Math.sin(a) * s); q.c.set(col); q.s = (o.size || .09) * (.6 + Math.random() * .8); q.g = o.g ?? 3; } }
  update(dt, t) { this.t = t; const w = U.uWind.value; if (this.bp) { for (let i = 0; i < this.bn; i++) { const q = this.bp[i]; if (q.l > 0) { q.l -= dt; q.v.y -= q.g * dt; q.v.x += w.x * dt * .8; q.v.z += w.z * dt * .8; q.v.multiplyScalar(1 - dt * .9); q.p.addScaledVector(q.v, dt); } const k = Math.max(0, q.l / q.m); this.ba.setXYZW(i, q.p.x, k > 0 ? q.p.y : -999, q.p.z, q.s * (.5 + .5 * k)); this.bc.setXYZW(i, q.c.r, q.c.g, q.c.b, Math.min(1, k * 2)); } this.ba.needsUpdate = this.bc.needsUpdate = true; } }
  dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
}
