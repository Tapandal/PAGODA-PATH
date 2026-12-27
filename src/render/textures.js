// Every surface texture is synthesised on the GPU at load: albedo + height, and normal + roughness + occlusion.
import * as T from 'three';
import { FSQ } from './glsl.js';
export const MAT = { paving: 0, rock: 1, moss: 2, wood: 3, lacquer: 4, plaster: 5, tile: 6, bronze: 7, gold: 8, sandstone: 9, marble: 10, panel: 11, metal: 12, bark: 13, gravel: 14, skin: 15 };
export const SCALE = [.42, .16, .5, .62, .55, .3, .9, .5, .8, .4, .3, .34, .4, .6, .7, .5];
export const METAL = [0, 0, 0, 0, 0, 0, 0, .75, 1, 0, 0, .05, .9, 0, 0, 0];

const COMMON = /* glsl */`
precision highp float;varying vec2 vUv;uniform int uPass;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h3(vec2 p){return vec2(h2(p),h2(p+71.7));}
float n(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define C(a) h2(mod(i+a,P))
 return mix(mix(C(vec2(0)),C(vec2(1,0)),f.x),mix(C(vec2(0,1)),C(vec2(1)),f.x),f.y);}
float fbm(vec2 u,float P,int o){float s=0.,a=.5;for(int i=0;i<8;i++){if(i>=o)break;s+=a*n(u*P,P);P*=2.;a*=.5;u+=0.;}return s;}
float rid(vec2 u,float P,int o){float s=0.,a=.55,w=1.;for(int i=0;i<8;i++){if(i>=o)break;float v=1.-abs(2.*n(u*P,P)-1.);v*=v*w;w=clamp(v*2.,0.,1.);s+=a*v;P*=2.;a*=.5;}return s;}
vec3 wor(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P),o=h3(c);float d=length(g+o-f);if(d<a){b=a;a=d;id=h2(c+3.1);}else if(d<b)b=d;}return vec3(a,b-a,id);}
float edge(vec2 f,vec2 g){vec2 e=min(f,1.-f)/g;return smoothstep(0.,1.,min(e.x,e.y));}
struct S{float h;vec3 c;float r;};
S surf(vec2 u){S s;s.h=.5;s.c=vec3(.5);s.r=.7;float f=fbm(u,8.,6),g=fbm(u+.37,32.,4);
#if M==0
 {vec2 p=u*vec2(3.,4.);float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 id=mod(vec2(floor(p.x),row),vec2(3.,4.)),q=fract(p);q+=(f-.5)*.05;float e=edge(q,vec2(.05,.065)),k=h2(id+2.);
  float pit=smoothstep(.62,.7,g);s.h=e*(.62+.16*k)+f*.16-pit*.07;s.c=mix(vec3(.2,.19,.18),mix(vec3(.50,.48,.45),vec3(.63,.59,.53),k)*(.72+.5*f),e);s.c*=1.-.22*pit;s.r=mix(.95,.68+.2*g,e);}
#elif M==1
 {float w=fbm(u+.1,3.,4);vec2 q=u+vec2(w-.5,(f-.5)*.4)*.35;float r=rid(q,4.,6),st=.5+.5*sin((u.y*9.+floor(0.)+w*1.6)*6.2832);s.h=r*.75+st*.12+g*.2;s.c=mix(vec3(.23,.20,.19),vec3(.56,.50,.44),clamp(r*.9+g*.35-.1,0.,1.));s.c=mix(s.c,vec3(.50,.38,.29),st*.25);s.r=.9-.12*r;}
#elif M==2
 {float a=n(u*vec2(96.,64.),32.),b=fbm(u+.6,64.,3);vec3 w=wor(u,24.);s.h=f*.45+b*.45+(1.-w.x)*.25;s.c=mix(vec3(.10,.17,.05),vec3(.30,.40,.12),clamp(b*.9+f*.5-.25,0.,1.));s.c=mix(s.c,vec3(.42,.40,.17),smoothstep(.55,.8,f)*.45);s.r=.95;}
#elif M==3
 {float x=u.x*4.,pl=floor(x),k=h2(vec2(pl,1.)),q=fract(x);float gr=fbm(vec2(u.x*1.,u.y*.125+k)+.0,16.,5);float ln=n(vec2(u.x*128.+gr*6.,u.y*4.),128.);float e=smoothstep(0.,.05,min(q,1.-q));s.h=e*(.6+.12*k)+ln*.14+gr*.12;s.c=mix(vec3(.13,.075,.045),mix(vec3(.36,.22,.13),vec3(.47,.31,.19),k)*(.65+.5*ln+.3*(gr-.4)),e);s.r=.62+.25*ln;}
#elif M==4
 {float gr=n(vec2(u.x*64.,u.y*4.),64.),ch=smoothstep(.66,.7,fbm(u+.2,12.,5));s.h=.7+gr*.05-ch*.22+f*.05;s.c=mix(vec3(.62)*(.85+.3*f),vec3(.17,.10,.07),ch*.85);s.r=mix(.30+.18*f,.85,ch);}
#elif M==5
 {vec3 w=wor(u+(f-.5)*.05,5.);float cr=1.-smoothstep(.0,.022,w.y);cr*=smoothstep(.5,.62,f);s.h=.6+f*.18+g*.1-cr*.2;float st=fbm(u*vec2(1.,1.)+.5,6.,5);s.c=vec3(.80,.76,.69)*(.80+.3*st)*(1.-.35*cr);s.r=.88;}
#elif M==6
 {float y=u.y*8.,q=fract(y);vec2 id=vec2(floor(u.x*8.),floor(y));float k=h2(id);vec3 w=wor(u,40.);s.h=.35+q*.5+f*.08;s.c=vec3(.50,.52,.56)*(.7+.35*k)*(.75+.5*f)*(1.-.45*smoothstep(.12,0.,q));s.r=.34+.22*g+.12*k;s.c*=1.-.1*(1.-smoothstep(0.,.05,w.y));}
#elif M==7
 {float pa=smoothstep(.42,.62,fbm(u+.8,6.,6));s.h=.5+f*.25+pa*.1;s.c=mix(vec3(.45,.29,.14),vec3(.20,.42,.35),pa);s.r=mix(.36,.85,pa);}
#elif M==8
 {vec3 w=wor(u,14.);s.h=.4+w.x*.35+f*.1;float wear=smoothstep(.62,.75,f);s.c=mix(vec3(.96,.66,.24),vec3(.45,.24,.10),wear*.6);s.r=.26+.22*f+wear*.3;}
#elif M==9
 {vec2 p=u*vec2(2.,4.);float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 id=mod(vec2(floor(p.x),row),vec2(2.,4.)),q=fract(p);float e=edge(q+(f-.5)*.03,vec2(.018,.034)),k=h2(id+5.);float car=0.;
  if(row==2.){vec2 c=fract(vec2(p.x*4.,q.y))-.5;float a=atan(c.y,c.x),r=length(c);car=smoothstep(.40+.07*cos(a*8.),.34,r)*(.55+.45*cos(a*8.))-smoothstep(.12,.08,r)*.3;car*=step(.04,q.y);}
  s.h=e*(.55+.07*k)+f*.14+g*.07+car*.24;s.c=mix(vec3(.42,.27,.17),mix(vec3(.74,.53,.34),vec3(.83,.65,.45),k)*(.70+.5*f),e);s.c*=1.-.25*smoothstep(.1,.0,car)*step(.5,float(row==2.));s.r=.86;}
#elif M==10
 {float w=fbm(u+.2,4.,6),v=1.-smoothstep(0.,.10,abs(w-.47)),v2=1.-smoothstep(0.,.035,abs(fbm(u+.7,6.,5)-.45));vec2 q=fract(u*2.);float e=edge(q,vec2(.012));s.h=.5*e+.3;s.c=vec3(.86,.85,.84)*(.9+.15*f)-v*.13-v2*.12;s.c*=mix(.55,1.,e);s.r=mix(.7,.13+.08*f,e);}
#elif M==11
 {vec2 p=u*vec2(2.,3.);vec2 q=fract(p);float e=edge(q,vec2(.010,.014)),k=h2(mod(floor(p),vec2(2.,3.)));s.h=e*.6+k*.02;s.c=vec3(.82,.84,.87)*(.94+.08*k)*(.93+.12*f);s.c*=mix(.42,1.,e);s.r=.30+.16*f;}
#elif M==12
 {float b=n(vec2(u.x*256.,u.y*4.),256.);s.h=.5+b*.05+f*.05;s.c=vec3(.34,.37,.42)*(.85+.25*b);s.r=.28+.25*b*f+.1;}
#elif M==13
 {float w=fbm(u+.1,4.,4);float r=rid(vec2(u.x*3.+w*.30,u.y*.75),4.,5);s.h=r*.85+g*.15;s.c=mix(vec3(.11,.08,.06),vec3(.38,.30,.23),clamp(r+g*.25-.1,0.,1.));s.r=.92;}
#elif M==14
 {vec3 w=wor(u,18.);float k=w.z;s.h=(1.-w.x*w.x)*.8*smoothstep(0.,.12,w.y)+g*.1;s.c=mix(vec3(.46,.42,.37),vec3(.66,.62,.56),k)*(.6+.5*smoothstep(0.,.15,w.y));s.r=.9;}
#else
 {vec3 w=wor(u+(f-.5)*.09,6.),w2=wor(u+(f-.5)*.05+.5,18.);float v=1.-smoothstep(.0,.09,w.y),v2=1.-smoothstep(0.,.07,w2.y);s.h=.5+v*.3+v2*.1+f*.1;s.c=vec3(.62,.66,.50)*(.8+.35*f)+v*.10;s.r=.42+.2*g;}
#endif
 return s;}
void main(){S s=surf(vUv); gl_FragColor=uPass==0?vec4(sqrt(clamp(s.c,0.,1.)),s.h):vec4(s.h,s.r,0.,1.);}`;
// Normal, roughness and occlusion come from the finished height map, so the surface function runs once per texel.
const RELIEF = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D tH;uniform float uK,uSize;
float H(vec2 u){return textureLod(tH,u,0.).r;}
void main(){vec2 e=vec2(1./uSize,0.),s=textureLod(tH,vUv,0.).rg;float a=H(vUv+e)-H(vUv-e),b=H(vUv+e.yx)-H(vUv-e.yx),k=uK*uSize/512.;vec3 nn=normalize(vec3(-a*k,-b*k,1.));
 float wide=0.;for(int i=0;i<8;i++){float t=float(i)*.785;wide+=H(vUv+vec2(cos(t),sin(t))*.012);}wide/=8.;
 gl_FragColor=vec4(nn.xy*.5+.5,s.g,clamp(1.-(wide-s.r)*2.6,.25,1.));}`;
const RELIEF_K = i => i === 8 ? 3 : [4, 10, 11, 12].includes(i) ? 4 : 9;

/** Each material is its own small program and gets its own turn, so no single step can stall a graphics driver. */
export async function makeTextures(ren, size, tick) {
  const N = 16, scene = new T.Scene(), cam = new T.Camera(), geo = new T.PlaneGeometry(2, 2), mats = [];
  for (let i = 0; i < N; i++) mats.push(new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: COMMON, defines: { M: i }, uniforms: { uPass: { value: 0 } }, depthTest: false }));
  const relief = new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: RELIEF, uniforms: { tH: { value: null }, uK: { value: 9 }, uSize: { value: size } }, depthTest: false });
  const rgba = new T.WebGLRenderTarget(size, size, { depthBuffer: false }), high = new T.WebGLRenderTarget(size, size, { depthBuffer: false, type: T.HalfFloatType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
  const all = [...mats, relief].map(m => { const q = new T.Mesh(geo, m); q.frustumCulled = false; scene.add(q); return q; });
  ren.setRenderTarget(rgba); await ren.compileAsync(scene, cam); const show = k => all.forEach((q, i) => { q.visible = i === k; });
  const buf = new Uint8Array(size * size * 4), A = new Uint8Array(buf.length * N), B = new Uint8Array(buf.length * N), read = (to, i) => { ren.readRenderTargetPixels(rgba, 0, 0, size, size, buf); to.set(buf, i * buf.length); };
  for (let i = 0; i < N; i++) {
    show(i); mats[i].uniforms.uPass.value = 0; ren.setRenderTarget(rgba); ren.render(scene, cam); read(A, i);
    mats[i].uniforms.uPass.value = 1; ren.setRenderTarget(high); ren.render(scene, cam);
    show(N); relief.uniforms.tH.value = high.texture; relief.uniforms.uK.value = RELIEF_K(i); ren.setRenderTarget(rgba); ren.render(scene, cam); read(B, i); await tick(i / N);
  }
  ren.setRenderTarget(null); [rgba, high, geo, relief, ...mats].forEach(o => o.dispose());
  const [a, b] = [A, B].map(data => { const t = new T.DataArrayTexture(data, size, size, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; });
  return { a, b };
}

/** 64^3 tileable Perlin-Worley volume for clouds and mist. */
export function makeNoise3D(ren) {
  const S = 64, per = 8, data = new Uint8Array(S * S * S * 4), rt = new T.WebGLRenderTarget(S * per, S * per, { depthBuffer: false });
  const m = new T.ShaderMaterial({ vertexShader: FSQ, depthTest: false, fragmentShader: /* glsl */`precision highp float;varying vec2 vUv;
  float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n(vec3 p,float P){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   #define K(a) h(mod(i+a,P))
   return mix(mix(mix(K(vec3(0)),K(vec3(1,0,0)),f.x),mix(K(vec3(0,1,0)),K(vec3(1,1,0)),f.x),f.y),mix(mix(K(vec3(0,0,1)),K(vec3(1,0,1)),f.x),mix(K(vec3(0,1,1)),K(vec3(1)),f.x),f.y),f.z);}
  float w(vec3 u,float P){vec3 p=u*P,i=floor(p),f=fract(p);float a=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),c=mod(i+g,P);vec3 o=vec3(h(c),h(c+17.),h(c+39.));vec3 d=g+o-f;a=min(a,dot(d,d));}return 1.-clamp(sqrt(a),0.,1.);}
  void main(){vec2 q=floor(vUv*${S * per}.),c=floor(q/${S}.);vec3 u=vec3((mod(q,${S}.)+.5)/${S}.,(c.y*${per}.+c.x+.5)/${S}.);
   float pf=0.,a=.5,P=4.;for(int i=0;i<4;i++){pf+=a*n(u*P,P);P*=2.;a*=.5;}
   float wf=w(u,4.)*.6+w(u,8.)*.3+w(u,16.)*.1;float pw=clamp((pf*1.1-(1.-wf)*.55)*1.7,0.,1.);
   gl_FragColor=vec4(pw,w(u,8.)*.6+w(u,16.)*.4,pf,1.);}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(); q.frustumCulled = false; sc.add(q);
  ren.setRenderTarget(rt); ren.render(sc, new T.Camera()); const px = new Uint8Array(rt.width * rt.height * 4); ren.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px); ren.setRenderTarget(null); rt.dispose(); m.dispose();
  for (let z = 0; z < S; z++) { const cx = z % per, cy = z / per | 0; for (let y = 0; y < S; y++) { const o = ((cy * S + y) * S * per + cx * S) * 4; data.set(px.subarray(o, o + S * 4), (z * S + y) * S * 4); } }
  const t = new T.Data3DTexture(data, S, S, S); t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Leaf cards, drawn once on a canvas: maple, needle, bamboo, blossom, fern, willow, round leaf, big leaf. */
export function makeLeaves() {
  const C = 256, c = document.createElement('canvas'); c.width = C * 4; c.height = C * 2; const g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const cell = (i, fn) => { g.save(); g.beginPath(); g.rect(i % 4 * C, (i >> 2) * C, C, C); g.clip(); g.translate(i % 4 * C + C / 2, (i >> 2) * C + C / 2); fn(); g.restore(); };
  const tone = (a = .55, b = .45) => { const v = 255 * (a + b * r()) | 0; return `rgb(${v},${v},${v})`; };
  const at = (x, y, a, k, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); fn(); g.restore(); };
  const maple = () => { g.fillStyle = tone(); g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i - 3) * .62 - Math.PI / 2, l = [18, 27, 34, 38, 34, 27, 18][i], b = a + .31; g.lineTo(Math.cos(a - .1) * l * .55, Math.sin(a - .1) * l * .55); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + .1) * l * .55, Math.sin(a + .1) * l * .55); g.lineTo(Math.cos(b) * 9, Math.sin(b) * 9); } g.lineTo(0, 12); g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const a = (i - 3) * .62 - Math.PI / 2; g.beginPath(); g.moveTo(0, 4); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); g.stroke(); } };
  const blade = (l, w) => { g.fillStyle = tone(); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, -l * .4, 0, -l); g.quadraticCurveTo(-w, -l * .4, 0, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l); g.stroke(); };
  cell(0, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 88; at(Math.cos(a) * d, Math.sin(a) * d, r() * 6.28, .72 + r() * .42, maple); } });
  cell(1, () => { for (let j = 0; j < 9; j++) at((r() - .5) * 110, (r() - .5) * 110 + 20, (r() - .5) * 2, .8 + r() * .4, () => { for (let i = 0; i < 40; i++) { g.strokeStyle = tone(.4, .6); g.lineWidth = 2.4; const a = -Math.PI / 2 + (r() - .5) * 2.7, l = 34 + r() * 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); } }); });
  cell(2, () => { for (let i = 0; i < 22; i++) at((r() - .5) * 120, -60 + r() * 100, 2.1 + r() * 2, 1, () => blade(62 + r() * 30, 11)); });
  cell(3, () => { for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 96; at(Math.cos(a) * d, Math.sin(a) * d, r() * 6, .75 + r() * .4, () => { for (let p = 0; p < 5; p++) { g.rotate(1.2566); g.fillStyle = tone(.72, .28); g.beginPath(); g.ellipse(0, -11, 7.5, 11, 0, 0, 7); g.fill(); } g.fillStyle = 'rgb(190,150,120)'; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill(); }); } });
  cell(4, () => { g.strokeStyle = 'rgb(120,120,120)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 124); g.lineTo(0, -118); g.stroke(); for (let i = 0; i < 26; i++) { const t = i / 26, y = 116 - t * 232, l = 100 * Math.sin(Math.PI * Math.pow(1 - t, .75) * .92 + .1) + 6; for (const k of [-1, 1]) at(0, y, k * 1.25, 1, () => blade(l, 9)); } });
  cell(5, () => { for (let j = 0; j < 7; j++) { const x = -96 + j * 32 + (r() - .5) * 14; for (let i = 0; i < 22; i++) at(x + Math.sin(i * .4 + j) * 5, -124 + i * 11, Math.PI + (i % 2 ? .5 : -.5), 1, () => blade(26, 6)); } });
  cell(6, () => { for (let i = 0; i < 44; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 96; at(Math.cos(a) * d, Math.sin(a) * d, r() * 6, 1, () => blade(34 + r() * 12, 19)); } });
  cell(7, () => { g.fillStyle = 'rgb(205,205,205)'; g.beginPath(); g.moveTo(0, 122); g.bezierCurveTo(130, 60, 90, -90, 0, -122); g.bezierCurveTo(-90, -90, -130, 60, 0, 122); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 122); g.lineTo(0, -116); g.stroke(); g.lineWidth = 2; for (let i = 0; i < 12; i++) for (const k of [-1, 1]) { const y = 100 - i * 17; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(k * 45, y - 22, k * 88, y - 52); g.stroke(); } });
  // bleed colour under transparent texels so mipmaps do not grow dark fringes
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, out = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; out[i] = a ? d[i] : 170; out[i + 1] = a ? d[i + 1] : 170; out[i + 2] = a ? d[i + 2] : 170; out[i + 3] = a; }
  const flip = new Uint8Array(out.length), w = c.width * 4; for (let y = 0; y < c.height; y++) flip.set(out.subarray(y * w, y * w + w), (c.height - 1 - y) * w);
  const t = new T.DataTexture(flip, c.width, c.height); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
