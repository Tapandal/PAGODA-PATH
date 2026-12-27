// Frame graph
//   shadow map -> opaque (HDR, MSAA, depth) -> ray-marched atmosphere at reduced size -> composite (AO, fog, clouds)
//   -> transparent layer (water with SSR, glass, particles) -> bloom and streak -> final grade
import * as T from 'three';
import { FSQ, NOISE, SKY, FOG, DEPTH } from './glsl.js';
import { U, pick } from './materials.js';
const SKYU = ['uZenith', 'uHorizon', 'uGroundC', 'uSunC', 'uSunDir', 'uSunGlow', 'uStars', 'uCirrus', 'uTime'], FOGU = ['uFogD', 'uFogY', 'uFogK', 'uFogC'];

export function skyMaterial(env) {
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...pick(...SKYU), tN3: U.tN3 }, vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `precision highp sampler3D;uniform sampler3D tN3;varying vec3 vD;${NOISE}${SKY}
    void main(){vec3 d=normalize(vD),c=skyBase(d);float m=max(dot(d,uSunDir),0.);
     ${env ? '' : `if(uStars>.01&&d.y>0.){vec3 q=d*210.;vec3 i=floor(q);float h=h21(i.xy+i.z*17.);float s=smoothstep(.9965,1.,h)*smoothstep(.5,.0,length(fract(q)-.5));c+=s*uStars*2.6*smoothstep(.02,.35,d.y)*(.7+.3*sin(uTime*2.+h*900.));}`}
     if(d.y>.015){vec2 p=d.xz/(d.y+.12);float k=textureLod(tN3,vec3(p*.055+uTime*.0011,.2),0.).r*.65+textureLod(tN3,vec3(p*vec2(.19,.11)-uTime*.0014,.7),0.).b*.45;float w=smoothstep(.50,.92,k)*uCirrus*smoothstep(.015,.22,d.y);vec3 cc=mix(uHorizon*1.12,vec3(1.),.25)+uSunC*(.10+.5*pow(m,12.));c=mix(c,cc,w*.75);}
     ${env ? 'c+=uSunC*pow(m,60.)*2.;' : 'c+=uSunC*(smoothstep(.99955,.99985,m)*7.+pow(m,420.)*1.2);'}
     gl_FragColor=vec4(max(c,0.),1.);}` });
}
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });

export class Pipeline {
  constructor(ren, tier) {
    this.ren = ren; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.cine = 0; this.dof = 0; this.focus = 14; this.fade = 0; this.flash = 0; this.cloud = { lo: -30, hi: -12, cover: .5, col: new T.Color(), shade: new T.Color() }; this.grade = { sat: 1, tint: new T.Vector3(1, 1, 1), lift: new T.Vector3(), exp: 1 }; this.toggles = { bloom: true, volumetrics: true, reflections: true, lens: true, dof: true }; this.setTier(tier);
  }
  mat(fs, uniforms, o = {}) { return new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...o }); }
  setTier(q) {
    this.q = q; for (const m of this.mats || []) m.dispose(); const cu = this.cu = { tDepth: { value: null }, uNF: { value: new T.Vector2() }, uProj: { value: new T.Matrix4() }, uInvProj: { value: new T.Matrix4() }, uInvView: { value: new T.Matrix4() }, uRes: { value: new T.Vector2() } };
    const V = this.vu = { ...cu, ...pick(...SKYU, ...FOGU, 'tN3', 'uWind'), tShadow: { value: null }, uShadowM: { value: new T.Matrix4() }, uCl: { value: new T.Vector4() }, uClC: { value: this.cloud.col }, uClS: { value: this.cloud.shade }, uShaft: { value: 1 }, uGateP: { value: new T.Vector4(0, -999, 0, 0) }, uCamP: { value: new T.Vector3() } };
    this.volume = this.mat(/* glsl */`precision highp float;precision highp sampler3D;varying vec2 vUv;uniform sampler3D tN3;uniform sampler2D tShadow;uniform mat4 uShadowM;uniform vec4 uCl;uniform vec3 uClC,uClS,uWind,uCamP;uniform float uShaft;uniform vec4 uGateP;
    ${NOISE}${SKY}${FOG}${DEPTH}
    #include <packing>
    float lit(vec3 p){vec4 s=uShadowM*vec4(p,1.);if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.)return 1.;return step(s.z-.002,unpackRGBAToDepth(textureLod(tShadow,s.xy,0.)));}
    float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k))*.0796;}
    float cloudD(vec3 p,float far){float h=(p.y-uCl.x)/(uCl.y-uCl.x);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uTime*.55,0.,uTime*.18);
      float big=textureLod(tN3,q*vec3(.0040,0.,.0040)+vec3(0.,.4,0.),0.).b,base=textureLod(tN3,q*vec3(.0140,.022,.0140),0.).r;
      float top=.10+smoothstep(.36,.60,big+(uCl.z-.5)*.4)*.40+(base-.38)*1.55;
      if(far<1.)top-=(1.-textureLod(tN3,q*vec3(.050,.060,.050),0.).g)*.34*(1.-far);
      float d=(top-h)*2.4*smoothstep(0.,.04,h);
      return clamp(d*2.2,0.,1.);}
    void main(){float z=textureLod(tDepth,vUv,0.).r;vec3 vp=viewAt(vUv,z);vec3 ro=uCamP;vec3 rd=normalize((uInvView*vec4(viewAt(vUv,1.),0.)).xyz);float dist=z>=1.?620.:length(vp);
      float j=ign(gl_FragCoord.xy);vec3 L=vec3(0.);float Tr=1.;float mu=dot(rd,uSunDir);
      // near field: height fog and mist, lit through the shadow map so roofs and branches cast shafts
      float far1=min(dist,54.),st=far1/float(NS);float ph=hg(mu,.66)*2.6+.10;
      vec3 amb=uFogC;
      for(int i=0;i<NS;i++){float t=(float(i)+j)*st;vec3 p=ro+rd*t;float d=uFogD*exp(-max(p.y-uFogY,0.)*uFogK)*smoothstep(uFogY-14.,uFogY-2.,p.y);float n=textureLod(tN3,p*vec3(.045,.10,.045)+vec3(uTime*.012*uWind.x,0.,uTime*.012*uWind.z),0.).b;d*=.35+1.5*smoothstep(.34,.66,n);
        float g=0.;if(uGateP.w>0.){vec3 v=p-uGateP.xyz;float r=length(v.xz)*1.0;g=uGateP.w*exp(-r*r*.75)*smoothstep(-.5,.4,v.y)*exp(-max(v.y,0.)*.17);}
        float s=1.;
        #ifdef SHAFTS
         s=lit(p);
        #endif
        float a=1.-exp(-(d+g*.02)*st);vec3 c=amb*(.62+.38*s)+uSunC*ph*s*uShaft+vec3(1.,.86,.62)*g*1.6;L+=Tr*a*c;Tr*=1.-a;}
      // far field: analytic haze
      if(dist>54.){float f=fogAmt(ro+rd*54.,ro+rd*min(dist,z>=1.?240.:dist))*(rd.y<0.?exp(rd.y*5.):1.);f*=z>=1.?smoothstep(.16,-.04,rd.y)*.8:.92;f=min(f,.95);vec3 c=mix(uFogC,skyBase(normalize(vec3(rd.x,max(rd.y,.02),rd.z))),.55)+uSunC*.14*pow(max(mu,0.),6.);L+=Tr*f*c;Tr*=1.-f;}
      // cloud sea: a real slab of density around and beneath the islands
      float t0=(uCl.y-ro.y)/rd.y,t1=(uCl.x-ro.y)/rd.y;if(t0>t1){float q=t0;t0=t1;t1=q;}t0=max(t0,0.);t1=min(t1,min(dist,520.));
      if(t1>t0&&abs(rd.y)>1e-4){float len=min(t1-t0,150.),s=len/float(CS),A=1.;vec3 C=vec3(0.);float hz=0.,w=0.;
        for(int i=0;i<CS;i++){if(A<.03)break;float t=t0+(float(i)+j)*s;vec3 p=ro+rd*t;float fr=smoothstep(60.,220.,t);float d=cloudD(p,fr);if(d<.01)continue;
          vec3 sd=normalize(uSunDir+vec3(0.,.12,0.));float l1=cloudD(p+sd*2.2,fr),l2=cloudD(p+sd*6.5,1.),l3=cloudD(p+sd*14.,1.);float beer=exp(-(l1*1.5+l2*1.6+l3*1.2)),pow1=1.-exp(-d*5.);float h=(p.y-uCl.x)/(uCl.y-uCl.x);
          vec3 c=mix(uClS*.42,uClC*.95,clamp(beer*1.15-.03,0.,1.))*mix(.30,1.12,smoothstep(.0,.62,h))+uSunC*beer*pow1*(hg(mu,.55)*1.5+.05);
          float a=1.-exp(-d*s*.42);C+=A*a*c;hz+=A*a*t;w+=A*a;A*=1.-a;}
        if(w>.001){hz/=w;float f=1.-exp(-hz*.0021);vec3 hc=mix(uFogC,skyBase(normalize(vec3(rd.x,.03,rd.z))),.6);C=mix(C,hc*w,f);L+=Tr*C;Tr*=A;}}
      gl_FragColor=vec4(L,Tr);}`, V); this.volume.defines = { NS: q.volSteps, CS: q.cloudSteps, ...(q.shafts ? { SHAFTS: 1 } : {}) };
    this.vblur = this.mat(`varying vec2 vUv;uniform sampler2D tV,tDepth;uniform vec2 uPx,uNF;float ld(vec2 u){float z=textureLod(tDepth,u,0.).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}void main(){float d0=ld(vUv);vec4 s=vec4(0.);float w=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 u=vUv+(vec2(x,y)-.5)*uPx;float k=exp(-abs(ld(u)-d0)/(d0*.06+.3))+1e-4;s+=textureLod(tV,u,0.)*k;w+=k;}gl_FragColor=s/w;}`, { tV: { value: null }, tDepth: cu.tDepth, uPx: { value: new T.Vector2() }, uNF: cu.uNF });
    this.comp = this.mat(/* glsl */`varying vec2 vUv;uniform sampler2D tC,tV,tAO;uniform vec2 uVR;${DEPTH}
     void main(){float z=textureLod(tDepth,vUv,0.).r,d=linD(z);vec3 c=textureLod(tC,vUv,0.).rgb;
      #ifdef AO
       c*=mix(1.,textureLod(tAO,vUv,0.).r,step(z,.99999));
      #endif
      vec2 p=vUv*uVR-.5,i=floor(p),f=fract(p);vec4 s=vec4(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 u=(i+vec2(x,y)+.5)/uVR;float k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*exp(-abs(linD(textureLod(tDepth,u,0.).r)-d)/(d*.04+.15))+1e-5;s+=textureLod(tV,u,0.)*k;w+=k;}s/=w;
      gl_FragColor=vec4(min(c*s.a+s.rgb,vec3(40.)),1.);gl_FragDepth=z;}`, { ...cu, tC: { value: null }, tV: { value: null }, tAO: { value: null }, uVR: { value: new T.Vector2() } }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth }); this.comp.defines = q.ao ? { AO: 1 } : {};
    this.ao = this.mat(/* glsl */`varying vec2 vUv;uniform vec2 uRes;${NOISE}${DEPTH}
     void main(){float z=textureLod(tDepth,vUv,0.).r;if(z>=1.){gl_FragColor=vec4(1.);return;}vec3 p=viewAt(vUv,z);vec2 e=1./uRes;vec3 a=viewAt(vUv+vec2(e.x,0.),textureLod(tDepth,vUv+vec2(e.x,0.),0.).r)-p,a2=p-viewAt(vUv-vec2(e.x,0.),textureLod(tDepth,vUv-vec2(e.x,0.),0.).r),b=viewAt(vUv+vec2(0.,e.y),textureLod(tDepth,vUv+vec2(0.,e.y),0.).r)-p,b2=p-viewAt(vUv-vec2(0.,e.y),textureLod(tDepth,vUv-vec2(0.,e.y),0.).r);if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
      float o=0.,r0=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,t=r0+float(i)*2.4,r=mix(.10,.95,k*k);vec2 q=vec2(cos(t),sin(t))*r*vec2(uProj[0][0],uProj[1][1])*.5/max(-p.z,.1);vec2 u=vUv+q;vec3 v=viewAt(u,textureLod(tDepth,u,0.).r)-p;float l=length(v);o+=max(dot(v/l,n)-.10,0.)*smoothstep(1.4,.25,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o/12.*1.9,.28,1.)),1.);}`, cu);
    this.down = this.mat(`varying vec2 vUv;uniform sampler2D tC;uniform vec2 uPx;uniform float uTh;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=textureLod(tC,vUv+vec2(x,y)*uPx,0.).rgb;float k=(x==0?2.:1.)*(y==0?2.:1.);if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,1e-3);k/=1.+l*.35;}s+=c*k;w+=k;}gl_FragColor=vec4(min(s/w,vec3(16.)),1.);}`, { tC: { value: null }, uPx: { value: new T.Vector2() }, uTh: { value: 0 } });
    this.up = this.mat(`varying vec2 vUv;uniform sampler2D tC,tB;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=textureLod(tB,vUv+vec2(x,y)*uPx,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(textureLod(tC,vUv,0.).rgb+s/16.*uK,1.);}`, { tC: { value: null }, tB: { value: null }, uPx: { value: new T.Vector2() }, uK: { value: .85 } });
    this.streak = this.mat(`varying vec2 vUv;uniform sampler2D tC;uniform float uPx;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float k=exp(-float(i*i)/70.);vec3 c=textureLod(tC,vUv+vec2(float(i)*uPx,0.),0.).rgb;s+=max(c-1.6,0.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { tC: { value: null }, uPx: { value: 0 } });
    this.rays = this.mat(`varying vec2 vUv;uniform sampler2D tC,tDepth;uniform vec2 uSun;uniform float uK;${NOISE}void main(){vec2 d=(uSun-vUv)/22.;vec2 u=vUv+d*ign(gl_FragCoord.xy);vec3 s=vec3(0.);float k=1.;for(int i=0;i<22;i++){u+=d;vec2 q=clamp(u,.002,.998);s+=min(textureLod(tC,q,0.).rgb,vec3(3.))*step(1.,textureLod(tDepth,q,0.).r)*k;k*=.955;}gl_FragColor=vec4(s/22.*uK,1.);}`, { tC: { value: null }, tDepth: cu.tDepth, uSun: { value: new T.Vector2() }, uK: { value: 0 } });
    this.final = this.mat(/* glsl */`varying vec2 vUv;uniform sampler2D tC,tB,tS,tR;uniform vec2 uRes,uSun;uniform float uBloom,uStreak,uRayK,uExp,uSat,uCine,uBar,uDof,uFocus,uFade,uFlash,uFx,uFlare,uTime;uniform vec3 uTint,uLift;${NOISE}${DEPTH}
     vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
     vec3 tm(vec3 c){return aces(c*uExp*1.18);}
     vec3 fxaa(vec2 u){vec2 e=1./uRes;vec3 m=tm(textureLod(tC,u,0.).rgb),a=tm(textureLod(tC,u+vec2(-e.x,-e.y),0.).rgb),b=tm(textureLod(tC,u+vec2(e.x,-e.y),0.).rgb),c=tm(textureLod(tC,u+vec2(-e.x,e.y),0.).rgb),d=tm(textureLod(tC,u+e,0.).rgb);vec3 L=vec3(.299,.587,.114);float lm=dot(m,L),la=dot(a,L),lb=dot(b,L),lc=dot(c,L),ld=dot(d,L),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));if(mx-mn<max(.04,mx*.12))return m;vec2 dr=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float r=max((la+lb+lc+ld)*.03,.008);dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+r),-8.,8.)*e;vec3 A=.5*(tm(textureLod(tC,u+dr*(-1./6.),0.).rgb)+tm(textureLod(tC,u+dr*(1./6.),0.).rgb)),B=A*.5+.25*(tm(textureLod(tC,u-dr*.5,0.).rgb)+tm(textureLod(tC,u+dr*.5,0.).rgb));float l=dot(B,L);return l<mn||l>mx?A:B;}
     void main(){vec2 u=vUv,c=u-.5;u=.5+c*(1.-uCine*.012*dot(c,c)*vec2(1.6,.4)); // faint anamorphic squeeze, cinematics only
      vec3 col;
      #ifdef DOF
      if(uDof>.01){float d=linD(textureLod(tDepth,u,0.).r),coc=clamp(abs(d-uFocus)/(uFocus*.9)-.12,0.,1.)*uDof;vec3 s=textureLod(tC,u,0.).rgb;float w=1.;for(int i=0;i<22;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/22.)*coc*.011;vec2 q=u+vec2(cos(a)*.78,sin(a)*1.25)*r*vec2(uRes.y/uRes.x,1.);float dq=linD(textureLod(tDepth,q,0.).r),k=dq<d-1.5&&coc<.05?0.:1.;s+=min(textureLod(tC,q,0.).rgb,vec3(6.))*k;w+=k;}col=tm(s/w);}
      else
      #endif
      col=uFx>.5?fxaa(u):tm(textureLod(tC,u,0.).rgb);
      vec3 add=textureLod(tB,u,0.).rgb*uBloom+textureLod(tS,u,0.).rgb*uStreak*vec3(.75,.85,1.)+textureLod(tR,u,0.).rgb*uRayK;
      if(uFlare>.001){vec2 s=uSun-.5;float asp=uRes.x/uRes.y;for(int i=0;i<4;i++){float k=-.35-.45*float(i);vec2 q=(c-s*k)*vec2(asp*.6,1.);float r=.03+.028*float(i);add+=smoothstep(r,r*.7,length(q))*.035*uFlare*mix(vec3(.6,.8,1.),vec3(1.,.7,.45),float(i)/3.);}vec2 q=(c-s)*vec2(asp,1.);add+=vec3(.55,.72,1.)*exp(-abs(q.y)*110.)*exp(-abs(q.x)*2.2)*.22*uFlare;}
      col=1.-(1.-col)*(1.-aces(add*uExp));
      col=pow(col,vec3(1./2.2));float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,uSat);col=col*uTint+uLift*(1.-col);col=mix(col,col*col*(3.-2.*col),.22);
      float v=dot(c*vec2(.95,1.05),c);col*=1.-v*(.42+.25*uCine);col+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014;
      float bar=uBar*.085;col*=smoothstep(bar-.001,bar+.001,vUv.y)*smoothstep(bar-.001,bar+.001,1.-vUv.y);
      col=mix(col,vec3(1.,.97,.9),uFlash);gl_FragColor=vec4(col*(1.-uFade),1.);}`,
      { ...cu, tC: { value: null }, tB: { value: null }, tS: { value: null }, tR: { value: null }, uSun: { value: new T.Vector2() }, uBloom: { value: .1 }, uStreak: { value: .1 }, uRayK: { value: .2 }, uExp: { value: 1 }, uSat: { value: 1 }, uCine: { value: 0 }, uBar: { value: 0 }, uDof: { value: 0 }, uFocus: { value: 14 }, uFade: { value: 0 }, uFlash: { value: 0 }, uFx: { value: 1 }, uFlare: { value: 0 }, uTint: { value: this.grade.tint }, uLift: { value: this.grade.lift }, uTime: U.uTime });
    this.final.defines = q.dof ? { DOF: 1 } : {};
    this.mats = [this.volume, this.vblur, this.comp, this.ao, this.down, this.up, this.streak, this.rays, this.final]; if (this.w) this.resize(this.w, this.h, this.pr);
  }
  resize(w, h, pr) {
    this.w = w; this.h = h; this.pr = pr; for (const t of this.rts || []) t.dispose(); const W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0), q = this.q; this.ren.setPixelRatio(pr); this.ren.setSize(w, h);
    const d = new T.DepthTexture(W, H, T.UnsignedIntType); this.A = rt(W, H, { depthBuffer: true, samples: q.msaa, depthTexture: d }); this.B = rt(W, H, { depthBuffer: true }); this.V = rt(W / q.vol, H / q.vol); this.V2 = rt(W / q.vol, H / q.vol); this.O = rt(q.ao ? W / 2 : 1, q.ao ? H / 2 : 1); this.O2 = rt(q.ao ? W / 2 : 1, q.ao ? H / 2 : 1); this.D = []; this.E = []; let x = W, y = H; for (let i = 0; i < 6; i++) { x /= 2; y /= 2; this.D.push(rt(x, y)); this.E.push(rt(x, y)); } this.S = rt(W / 4, H / 8); this.R = rt(W / 4, H / 4);
    this.rts = [this.A, this.B, this.V, this.V2, this.O, this.O2, ...this.D, ...this.E, this.S, this.R]; this.cu.tDepth.value = d; this.cu.uRes.value.set(W, H);
  }
  /** Every pass this setting uses, in one hidden scene, so all of them can be compiled in the background at once. */
  async compile() { const s = new T.Scene(), geo = this.quad.geometry, q = this.q, off = new Set([q.ao ? 0 : this.ao, q.rays ? 0 : this.rays, q.simple ? this.streak : 0]); for (const m of this.mats) if (!off.has(m)) s.add(new T.Mesh(geo, m)); this.ren.setRenderTarget(this.B); await this.ren.compileAsync(s, this.cam); }
  pass(m, target) { this.quad.material = m; this.ren.setRenderTarget(target); this.ren.render(this.scene, this.cam); }
  render(scene, cam, sun) {
    const { ren, q, cu, vu } = this, on = this.toggles; cu.uNF.value.set(cam.near, cam.far); cu.uProj.value.copy(cam.projectionMatrix); cu.uInvProj.value.copy(cam.projectionMatrixInverse); cu.uInvView.value.copy(cam.matrixWorld);
    cam.layers.set(0); if (!this.dry) { ren.setRenderTarget(this.A); ren.clear(); ren.render(scene, cam); }
    vu.uCamP.value.setFromMatrixPosition(cam.matrixWorld); vu.tShadow.value = sun.shadow.map ? sun.shadow.map.texture : null; vu.uShadowM.value.copy(sun.shadow.matrix); vu.uCl.value.set(this.cloud.lo, this.cloud.hi, this.cloud.cover, 0); vu.uShaft.value = on.volumetrics ? 1 : .25;
    this.pass(this.volume, this.V); this.vblur.uniforms.tV.value = this.V.texture; this.vblur.uniforms.uPx.value.set(1 / this.V.width, 1 / this.V.height); this.pass(this.vblur, this.V2);
    if (q.ao) { this.pass(this.ao, this.O); this.vblur.uniforms.tV.value = this.O.texture; this.vblur.uniforms.uPx.value.set(1 / this.O.width, 1 / this.O.height); this.pass(this.vblur, this.O2); }
    const C = this.comp.uniforms; C.tC.value = this.A.texture; C.tV.value = this.V2.texture; C.tAO.value = this.O2.texture; C.uVR.value.set(this.V.width, this.V.height); this.pass(this.comp, this.B);
    // transparent layer reads the opaque colour and depth for refraction and SSR
    const sh = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; const nu = ren.shadowMap.needsUpdate; ren.shadowMap.needsUpdate = false; cam.layers.set(1); ren.autoClear = false; if (!this.dry) { ren.setRenderTarget(this.B); ren.render(scene, cam); } ren.shadowMap.autoUpdate = sh; cam.layers.set(0);
    const N = q.simple ? 4 : 6; let src = this.B; const dn = this.down.uniforms; for (let i = 0; i < N; i++) { dn.tC.value = src.texture; dn.uPx.value.set(1 / src.width, 1 / src.height); dn.uTh.value = i ? 0 : 1.05; this.pass(this.down, this.D[i]); src = this.D[i]; }
    const u = this.up.uniforms; let lo = this.D[N - 1]; for (let i = N - 2; i >= 0; i--) { u.tC.value = this.D[i].texture; u.tB.value = lo.texture; u.uPx.value.set(1.4 / lo.width, 1 / lo.height); this.pass(this.up, this.E[i]); lo = this.E[i]; }
    this.streak.uniforms.tC.value = this.D[2].texture; this.streak.uniforms.uPx.value = 2.2 / this.D[2].width; if (!q.simple) this.pass(this.streak, this.S);
    const s = U.uSunDir.value.clone().multiplyScalar(400).add(vu.uCamP.value).project(cam), front = s.z < 1 && Math.abs(s.x) < 1.5 && Math.abs(s.y) < 1.5, fall = front ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - .8) / .7) : 0; const ray = q.rays && on.volumetrics ? fall : 0; this.rays.uniforms.uSun.value.set(s.x * .5 + .5, s.y * .5 + .5); this.rays.uniforms.uK.value = ray; this.rays.uniforms.tC.value = this.D[0].texture; if (ray > 0) this.pass(this.rays, this.R);
    const F = this.final.uniforms, c = this.cine; F.tC.value = this.B.texture; F.tB.value = this.E[0].texture; F.tS.value = this.S.texture; F.tR.value = this.R.texture; F.uSun.value.copy(this.rays.uniforms.uSun.value); F.uBloom.value = on.bloom ? .075 + .05 * c : 0; F.uStreak.value = on.lens && !q.simple ? .10 + .25 * c : 0; F.uRayK.value = ray * (.34 + .3 * c); F.uFlare.value = on.lens ? fall * (.35 + .65 * c) : 0; F.uExp.value = this.grade.exp; F.uSat.value = this.grade.sat; F.uCine.value = c; F.uBar.value = this.bar || 0; F.uDof.value = q.dof && on.dof ? this.dof : 0; F.uFocus.value = this.focus; F.uFade.value = this.fade; F.uFlash.value = this.flash; F.uFx.value = q.msaa ? 0 : 1; this.pass(this.final, null); ren.autoClear = true;
  }
}
