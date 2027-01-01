// One architectural "uber" material: sixteen triplanar PBR surfaces chosen per vertex, so a whole building is one draw call.
import * as T from 'three';
import { NOISE } from './glsl.js';
import { SCALE, METAL } from './textures.js';

/** Uniforms shared by reference across every material and pass. */
export const U = {
  uTime: { value: 0 }, uHero: { value: new T.Vector3() }, uCut: { value: 1 }, uWind: { value: new T.Vector3(1, 0, .3) }, uMoss: { value: .5 }, uWet: { value: 0 }, uFrost: { value: 0 },
  tA: { value: null }, tB: { value: null }, tLeaf: { value: null }, tN3: { value: null }, uShow: { value: null },
  uColA: { value: new T.Color() }, uColB: { value: new T.Color() }, uAura: { value: 0 },
  uRings: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, -1, 0)) }, uRingY: { value: new Float32Array(8) },
  uZenith: { value: new T.Color() }, uHorizon: { value: new T.Color() }, uGroundC: { value: new T.Color() }, uSunC: { value: new T.Color() }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunGlow: { value: 1 }, uStars: { value: 0 }, uCirrus: { value: .5 },
  uFogD: { value: .01 }, uFogY: { value: 0 }, uFogK: { value: .1 }, uFogC: { value: new T.Color() }, uCloudShadow: { value: .4 }, uEnvI: { value: 1 },
};
export const pick = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
export const LOW = { value: false };

const arr = a => `float[16](${a.map(v => v.toFixed(3)).join()})`;
const CUT = /* glsl */`
uniform vec3 uHero;uniform float uCut;
void cutaway(vec3 w,vec2 px){vec3 a=cameraPosition,b0=uHero,b=uHero-a;float L=length(b);b/=L;float t=dot(w-a,b);if(t<L-1.15&&t>0.&&w.y>b0.y-.32){float d=length(w-a-b*t);float k=smoothstep(.75,1.5,d)+(1.-uCut);if(k<1.&&k<ign(px)*.92+.06)discard;}}
`;
const RINGS = /* glsl */`
uniform vec4 uRings[8];uniform float uRingY[8];uniform vec3 uColA,uColB;
vec3 ringLight(vec3 w){return vec3(0.);}
uniform sampler3D tN3;uniform float uCloudShadow,uTime;uniform vec3 uSunDir;
float cloudShade(vec3 w){vec2 p=(w.xz-uSunDir.xz/max(uSunDir.y,.2)*w.y)*.010+vec2(uTime*.0035,uTime*.0012);float c=textureLod(tN3,vec3(p,.31),0.).r;return 1.-uCloudShadow*smoothstep(.35,.62,c);}
`;
const TRI = /* glsl */`
precision highp sampler2DArray;uniform sampler2DArray tA,tB;uniform float uMoss,uWet,uFrost;
varying vec3 vOP;varying vec3 vON;varying vec3 vWP;varying vec3 vWN;
struct Sf{vec3 c;vec3 n;float r;float ao;float h;};
Sf tri(vec3 p,vec3 n,float id){Sf s;vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;s.c=vec3(0);s.n=vec3(0);s.r=0.;s.ao=0.;s.h=0.;vec3 q=vec3(0);vec4 a,b;
 #ifdef LOWQ
  vec2 u=w.y>.5?p.xz:w.x>.5?p.zy:p.xy;a=texture(tA,vec3(u,id));b=texture(tB,vec3(u,id));s.c=a.rgb*a.rgb;s.h=a.a;s.r=b.z;s.ao=b.w;s.n=n;return s;
 #else
 if(w.x>.02){a=texture(tA,vec3(p.zy,id));b=texture(tB,vec3(p.zy,id));s.c+=a.rgb*a.rgb*w.x;s.h+=a.a*w.x;s.r+=b.z*w.x;s.ao+=b.w*w.x;q+=vec3(0.,b.y*2.-1.,b.x*2.-1.)*w.x;}
 if(w.y>.02){a=texture(tA,vec3(p.xz,id));b=texture(tB,vec3(p.xz,id));s.c+=a.rgb*a.rgb*w.y;s.h+=a.a*w.y;s.r+=b.z*w.y;s.ao+=b.w*w.y;q+=vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y;}
 if(w.z>.02){a=texture(tA,vec3(p.xy,id));b=texture(tB,vec3(p.xy,id));s.c+=a.rgb*a.rgb*w.z;s.h+=a.a*w.z;s.r+=b.z*w.z;s.ao+=b.w*w.z;q+=vec3(b.x*2.-1.,b.y*2.-1.,0.)*w.z;}
 s.n=normalize(n+q);return s;
 #endif
}`;
const VDECL = `varying vec3 vOP;varying vec3 vON;varying vec3 vWP;varying vec3 vWN;`;
const VPOS = /* glsl */`
 #ifdef USE_INSTANCING
  vec4 wp4=modelMatrix*instanceMatrix*vec4(transformed,1.);vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);vOP=position+instanceMatrix[3].xyz*.37;
 #else
  vec4 wp4=modelMatrix*vec4(transformed,1.);vWN=normalize(mat3(modelMatrix)*objectNormal);vOP=position;
 #endif
 vWP=wp4.xyz;vON=objectNormal;`;
// The light settings use Lambert shading. Sky light comes from this gradient instead of a filtered environment map.
const AMBU = ['uZenith', 'uHorizon', 'uGroundC', 'uEnvI'], AMB = 'uniform vec3 uZenith,uHorizon,uGroundC;uniform float uEnvI;vec3 amb(float y){return mix(mix(uGroundC,uHorizon,.1),mix(uHorizon,uZenith,.75),y*.5+.5)*uEnvI;}\n';
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('shader chunk missing: ' + a); return s.replace(a, b); };

/** kind: 'arch' | 'tile' (dynamic walkable) | 'terrain' */
export function solid(kind, o = {}) {
  const lite = LOW.value, m = lite ? new T.MeshLambertMaterial({ vertexColors: true }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o });
  m.defines = { ...(lite ? { LOWQ: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, pick('uHero', 'uCut', 'uRings', 'uRingY', 'uColA', 'uColB', 'tA', 'tB', 'tN3', 'uMoss', 'uWet', 'uFrost', 'uTime', 'uCloudShadow', 'uSunDir', 'uShow', 'uAura'));
    let v = s.vertexShader, f = s.fragmentShader;
    v = VDECL + (kind === 'terrain' ? 'attribute float aLit;varying float vLit;' : 'attribute vec2 aMat;varying vec2 vMat;flat varying float vId;') + (kind === 'tile' ? 'attribute vec3 aTile;varying vec2 vT;flat varying vec4 vS;uniform sampler2D uShow;' : '') + '\n' + v;
    v = swap(v, '#include <begin_vertex>', `#include <begin_vertex>
      ${kind === 'terrain' ? 'vLit=aLit;' : 'vMat=aMat;vId=aMat.x;'}
      ${kind === 'tile' ? 'vT=aTile.yz;vS=texelFetch(uShow,ivec2(int(aTile.x+.5),0),0);{float k=1.-vS.x;transformed.y-=k*k*(vS.w>3.5?.5:.12);}' : ''}`);
    v = swap(v, '#include <project_vertex>', `#include <project_vertex>\n${VPOS}`);
    f = NOISE + VDECL.replace(/varying vec3 v\w+;/g, '') + TRI + CUT + RINGS.replace('uniform sampler3D', 'precision highp sampler3D;uniform sampler3D') + (kind === 'terrain' ? '' : 'varying vec2 vMat;flat varying float vId;') + (kind === 'tile' ? 'varying vec2 vT;flat varying vec4 vS;uniform float uAura;' : '') + 'vec3 gEmit;float gCS;\n' + f;
    const start = kind === 'terrain' ? /* glsl */`
      cutaway(vWP,gl_FragCoord.xy);vec3 wn=normalize(vWN);
      float big=textureLod(tN3,vWP*.021,0.).b,mid=textureLod(tN3,vWP*.09+.3,0.).b;
      Sf rk=tri(vWP*${SCALE[1].toFixed(3)},wn,1.);
      float up=wn.y+(mid-.5)*.55+(rk.h-.5)*.22;float g=smoothstep(.62,.80,up);
      vec3 gp=vWP*${SCALE[2].toFixed(3)};vec4 ga=texture(tA,vec3(gp.xz,2.)),gb=texture(tB,vec3(gp.xz,2.));
      vec4 da=texture(tA,vec3(vWP.xz*.42,11.)),db=texture(tB,vec3(vWP.xz*.42,11.));
      vec3 grassC=ga.rgb*ga.rgb*vColor*2.1*(.62+.85*big);
      float dirt=clamp(smoothstep(.40,.56,mid*.6+big*.45)*.6+vLit,0.,1.);
      vec3 topC=mix(grassC,da.rgb*da.rgb*1.25,dirt);
      vec3 rockC=rk.c*uRockTint*(.75+1.1*big);{Sf r2=tri(vWP*.031+.37,wn,1.);rockC*=.55+r2.c*1.25;}
      float mossy=smoothstep(.15,.6,up)*smoothstep(.42,.6,mid)*uMoss;rockC=mix(rockC,grassC*.8,mossy*.8);
      Sf sf;sf.c=mix(rockC,topC,g);sf.r=mix(rk.r,.93,g);sf.ao=mix(rk.ao,gb.w,g);
      sf.n=normalize(mix(rk.n,normalize(wn+vec3(gb.x*2.-1.,0.,gb.y*2.-1.)*.7),g));sf.h=0.;
      float snow=uFrost*smoothstep(.45,.75,up+(big-.5)*.4);sf.c=mix(sf.c,vec3(.86,.91,.98),snow);sf.r=mix(sf.r,.55,snow);
      float metal=0.;sf.r=mix(sf.r,sf.r*.45,uWet*.8*g);sf.c*=1.-.32*uWet;
      sf.ao*=1.-.55*smoothstep(1.,2.,vLit);diffuseColor.rgb=sf.c*(1.-.35*smoothstep(1.,2.,vLit));gEmit=vec3(0);` : /* glsl */`
      float id=floor(vId+.5);
      ${kind === 'tile' ? '' : 'cutaway(vWP,gl_FragCoord.xy);'}
      float SC[16]=${arr(SCALE)};float ME[16]=${arr(METAL)};
      vec3 on=normalize(vON),wn=normalize(vWN);Sf sf=tri(vOP*SC[int(id)],on,id);
      float big=textureLod(tN3,vWP*.033,0.).b,mid=textureLod(tN3,vWP*.14+.4,0.).b;
      sf.c*=vColor*(.74+.52*big);float metal=ME[int(id)];
      if(id==7.)metal*=smoothstep(.8,.45,sf.r);
      float grime=smoothstep(.50,.68,mid+(.5-sf.h)*.35);sf.c*=1.-.30*grime*(1.-metal*.5)*step(id,9.5);
      float mo=uMoss*smoothstep(.55,.95,wn.y+(sf.h-.6)*-.9)*smoothstep(.47,.60,mid+(.6-sf.h)*.28)*(1.-metal);
      if(id==8.||id==10.||id==11.||id==12.||id==4.)mo*=.12;
      sf.c=mix(sf.c,vec3(.13,.20,.055)*(.7+big),mo);sf.r=mix(sf.r,.95,mo);
      if(id==14.){float c2=smoothstep(.50,.62,mid*.75+big*.4)*smoothstep(.2,.8,wn.y);mo=max(mo*.34,c2*.34*uMoss)*(.55+.45*smoothstep(.35,.7,sf.h));}
      sf.c=mix(sf.c,vec3(.13,.20,.055)*(.7+big)*(.7+sf.h*.7),id==14.?mo:0.);float snow=uFrost*smoothstep(.5,.9,wn.y)*smoothstep(.35,.6,big+mid*.3);sf.c=mix(sf.c,vec3(.86,.91,.98),snow*.85);sf.r=mix(sf.r,.5,snow);
      float wet=uWet*smoothstep(.2,.9,wn.y);sf.r=mix(sf.r,sf.r*.35,wet);sf.c*=1.-.28*uWet*(1.-metal);
      sf.ao*=vMat.y;diffuseColor.rgb=sf.c;gEmit=vec3(0);
      if(vMat.y<0.){gEmit=vColor*(-vMat.y);diffuseColor.rgb=vColor*.25;sf.ao=1.;sf.r=.35;metal=0.;}
      ${kind === 'tile' ? /* glsl */`
      { float show=vS.x,col=vS.y,kd=vS.w;vec2 q=abs(vT);float rim=max(q.x,q.y);
        vec3 tint=col<.5?uColA:col<1.5?uColB:vec3(1.,.86,.62);
        float rr=length(vT),pat;
        if(col<.5)pat=smoothstep(.03,.0,abs(abs(rr-.24)-.075))+smoothstep(.05,.02,rr);                  // sun: rings
        else if(col<1.5){vec2 g=vec2(vT.x*3.,vT.y*6.);float rw=floor(g.y);g.x+=mod(rw,2.)*.5;vec2 c=vec2(fract(g.x)-.5,fract(g.y));float d=length(c*vec2(1.,.5)+vec2(0,.0));pat=smoothstep(.05,.0,abs(d-.40))+smoothstep(.05,.0,abs(d-.22));} // moon: waves
        else pat=smoothstep(.02,.0,abs(rim-.33));
        pat=clamp(pat,0.,1.)*step(rim,.44)*step(.5,wn.y);
        float edgeL=smoothstep(.455,.475,rim);
        if(kd>.5&&kd<1.5){diffuseColor.rgb=mix(diffuseColor.rgb*tint*1.5,vec3(.9,.66,.30),pat*.0);metal=mix(metal,.0,pat);sf.r=mix(sf.r,.25,.5);gEmit+=tint*(pat*1.15+edgeL*.35)*(.75+.25*sin(uTime*1.7+vWP.x+vWP.z));}
        if(kd>1.5&&kd<2.5){gEmit+=mix(uColA,uColB,uAura)*(pat*.8+edgeL*.8+.10)*smoothstep(0.,.35,vS.z)*(.7+.3*sin(uTime*18.)*step(vS.z,.22));}
        if(show<.995){float n1=textureLod(tN3,vWP*.9,0.).r*.6+ign(gl_FragCoord.xy)*.4;
          if(n1>show*1.05){ // not solid: only a drawn outline of what could be here
            float ghost=(kd>.5&&kd<1.5)?.55:(kd>1.5&&kd<2.5)?.42:.22;float ln=max(edgeL,pat*.65);
            if(kd>3.5||wn.y<.5||ln<.3||ign(gl_FragCoord.xy+floor(uTime*0.))>ghost*ln+.12)discard;
            diffuseColor.rgb=vec3(0);sf.r=1.;metal=0.;gEmit=tint*1.1*ln;}
          else gEmit+=tint*2.2*smoothstep(show*1.05-.13,show*1.05,n1)*step(.02,show);}
      }` : ''}`;
    if (kind === 'terrain') f = 'varying float vLit;uniform vec3 uRockTint;uniform float uBase;\n' + f;
    f = swap(f, '#include <color_fragment>', start);
    if (lite) { Object.assign(s.uniforms, pick(...AMBU, 'uSunC')); f = AMB + 'uniform vec3 uSunC;\n' + f; f = swap(f, '#include <lights_lambert_fragment>', 'vec3 base=diffuseColor.rgb;diffuseColor.rgb*=1.-metal*.85;\n#include <lights_lambert_fragment>'); }
    else { f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sf.r,.05,1.);'); f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=metal;'); }
    f = swap(f, '#include <normal_fragment_maps>', kind === 'terrain' ? 'normal=normalize((viewMatrix*vec4(sf.n,0.)).xyz);' : 'normal=normalize(normal+normalMatrix*(sf.n-on));');
    f = swap(f, '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\ngCS=cloudShade(vWP);reflectedLight.directDiffuse*=gCS;reflectedLight.directSpecular*=gCS;');
    f = swap(f, '#include <aomap_fragment>', (lite ? '{vec3 rf=reflect(normalize(vWP-cameraPosition),sf.n);float gl=1.-sf.r;reflectedLight.indirectDiffuse+=diffuseColor.rgb*amb(sf.n.y)+mix(vec3(.04),base,metal)*(amb(rf.y)+uSunC*gCS*pow(max(dot(rf,uSunDir),0.),24.)*.6)*gl;}' : '') + 'reflectedLight.indirectDiffuse*=sf.ao;reflectedLight.indirectSpecular*=sf.ao*sf.ao;{vec3 rl=ringLight(vWP);reflectedLight.directDiffuse+=(diffuseColor.rgb*.9+.05)*rl*1.6;}');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEmit;');
    if (kind !== 'terrain') f = 'uniform mat3 normalMatrix;\n' + f;
    s.vertexShader = v; s.fragmentShader = f;
    if (kind === 'terrain') { s.uniforms.uRockTint = m.userData.rock; s.uniforms.uBase = m.userData.base; }
  };
  if (kind === 'terrain') { m.userData.rock = { value: new T.Color(1, 1, 1) }; m.userData.base = { value: 0 }; }
  m.customProgramCacheKey = () => kind + (lite ? 'L' : 'H');
  return m;
}

/** Leaves, grass and flowers: alpha cards with wind, soft normals and light passing through them. */
export function foliage(o = {}) {
  const lite = LOW.value, m = new (lite ? T.MeshLambertMaterial : T.MeshStandardMaterial)({ side: T.DoubleSide, ...(lite ? {} : { roughness: .72, metalness: 0 }), vertexColors: true, ...(o.card === false ? {} : { alphaTest: .42, alphaToCoverage: !!o.a2c }) });
  const card = o.card !== false, sway = (o.sway ?? 1).toFixed(3), grass = !!o.grass;
  const wind = /* glsl */`
    #ifdef USE_INSTANCING
     vec3 ip=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #else
     vec3 ip=(modelMatrix*vec4(transformed,1.)).xyz;
    #endif
    {float W=length(uWind.xz);float g=.5+.5*sin(dot(ip.xz,normalize(uWind.xz+1e-4))*.35-uTime*(.9+W*.7));float amp=${sway}*(.35+W*.9)*(.35+g)*aSway;
     vec3 off=vec3(uWind.x,0.,uWind.z)*amp*.10+vec3(sin(uTime*2.3+ip.x*2.+ip.y),sin(uTime*2.9+ip.z*2.1),cos(uTime*2.1+ip.z*1.7+ip.y))*amp*.035;
     ${grass ? 'vec2 hd=ip.xz-uHero.xz;float hl=length(hd);if(abs(ip.y-uHero.y)<1.2)off.xz+=normalize(hd+1e-4)*smoothstep(.75,.1,hl)*.30*aSway;off.y-=dot(off.xz,off.xz)*1.2;' : ''}
     #ifdef USE_INSTANCING
      transformed+=off*mat3(instanceMatrix)/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-4);
     #else
      transformed+=off;
     #endif
     vWP=ip+off;}`;
  const patchV = v => { v = 'attribute float aSway;varying vec3 vWP;varying vec2 vLf;uniform float uTime;uniform vec3 uWind,uHero;\n' + v; return swap(v, '#include <begin_vertex>', '#include <begin_vertex>\nvLf=uv;' + wind); };
  m.defines = { USE_UV: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, pick('uTime', 'uWind', 'uHero', 'uCut', 'tLeaf', 'uRings', 'uRingY', 'uColA', 'uColB', 'uSunC', 'uSunDir', 'uFrost', 'tN3', 'uCloudShadow'));
    s.vertexShader = patchV(s.vertexShader);
    let f = NOISE + 'varying vec3 vWP;varying vec2 vLf;uniform sampler2D tLeaf;uniform vec3 uSunC;uniform float uFrost;' + CUT + RINGS.replace('uniform sampler3D', 'precision highp sampler3D;uniform sampler3D') + '\n' + s.fragmentShader;
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\ncutaway(vWP,gl_FragCoord.xy);${card ? 'vec4 lf=texture2D(tLeaf,vLf);diffuseColor.rgb*=lf.rgb*1.25;{vec2 tx=vLf*vec2(textureSize(tLeaf,0));vec2 d1=dFdx(tx),d2=dFdy(tx);diffuseColor.a=lf.a*(1.+.34*max(0.,.5*log2(max(max(dot(d1,d1),dot(d2,d2)),1e-6))));}' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,.95),uFrost*.6*step(.0,1.)*fract(dot(floor(vWP*3.),vec3(.37,.61,.17))));`);
    f = swap(f, '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    f = swap(f, '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nfloat cs=cloudShade(vWP);reflectedLight.directDiffuse*=cs;reflectedLight.directSpecular*=cs*.4;');
    if (lite) { Object.assign(s.uniforms, pick(...AMBU)); f = AMB + f; }
    f = swap(f, '#include <aomap_fragment>', `${lite ? 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*amb(inverseTransformDirection(normal,viewMatrix).y);' : ''}{vec3 vd=normalize(vWP-cameraPosition);float th=pow(max(dot(vd,uSunDir),0.),2.5)*.9+.12;reflectedLight.directDiffuse+=diffuseColor.rgb*diffuseColor.rgb*uSunC*th*1.1*cs*(.35+.65*clamp(dot(reflectedLight.directDiffuse,vec3(2.)),0.,1.));reflectedLight.directDiffuse+=diffuseColor.rgb*ringLight(vWP)*1.4;}`);
    f = swap(f, '#include <opaque_fragment>', 'diffuseColor.a=1.;if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<60.))outgoingLight=vec3(.05,.07,.03);\n#include <opaque_fragment>'); // thin leaves can hit undefined normals under multisampling
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'fol' + card + sway + grass + lite;
  const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  d.defines = { USE_UV: 1 };
  d.onBeforeCompile = s => { Object.assign(s.uniforms, pick('uTime', 'uWind', 'uHero', 'tLeaf')); s.vertexShader = patchV(s.vertexShader); if (card) s.fragmentShader = 'varying vec2 vLf;uniform sampler2D tLeaf;\n' + swap(s.fragmentShader, '#include <alphatest_fragment>', 'if(texture2D(tLeaf,vLf).a<.42)discard;'); };
  d.customProgramCacheKey = () => 'fold' + card + sway + grass;
  m.userData.depth = d; return m;
}
/** Plain coloured or glowing surface: the hero's clothes, lamps, crystals. The light settings swap in the cheap version. */
export function plain(o) {
  if (!LOW.value) return new T.MeshStandardMaterial(o); const { roughness, metalness, ...rest } = o; return soft(rest);
}
export function soft(o) {
  const m = new T.MeshLambertMaterial(o); m.onBeforeCompile = s => { Object.assign(s.uniforms, pick(...AMBU)); s.fragmentShader = AMB + swap(s.fragmentShader, '#include <aomap_fragment>', 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*amb(inverseTransformDirection(normal,viewMatrix).y);'); };
  m.customProgramCacheKey = () => 'soft'; return m;
}
/** Shadow pass for dynamic tiles, so a missing floor casts no shadow. */
export function tileDepth() {
  const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  d.onBeforeCompile = s => { s.uniforms.uShow = U.uShow; s.vertexShader = 'attribute vec3 aTile;flat varying float vK;uniform sampler2D uShow;\n' + swap(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvK=texelFetch(uShow,ivec2(int(aTile.x+.5),0),0).x;'); s.fragmentShader = 'flat varying float vK;\n' + swap(s.fragmentShader, '#include <alphatest_fragment>', 'if(vK<.5)discard;'); };
  return d;
}
