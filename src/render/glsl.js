// Shared shader chunks. Every pass that needs sky or fog colour uses the same functions, so layers always agree.
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const SKY = /* glsl */`
uniform vec3 uZenith,uHorizon,uGroundC,uSunC,uSunDir;uniform float uSunGlow,uStars,uCirrus,uTime;
vec3 skyBase(vec3 d){
  float y=d.y,m=max(dot(d,uSunDir),0.);
  vec3 c=mix(uHorizon,uZenith,pow(clamp(y*1.15,0.,1.),.40));                       // Rayleigh-like falloff
  c=mix(c,uGroundC,smoothstep(.0,-.45,y));
  float hz=exp(-abs(y)*7.);
  c+=uSunC*(.10*pow(m,4.)+.22*pow(m,28.))*uSunGlow*(.45+hz);                    // Mie forward scatter, stronger in the haze
  return c;
}`;
export const FOG = /* glsl */`
uniform float uFogD,uFogY,uFogK;uniform vec3 uFogC;
float fogAmt(vec3 ro,vec3 p){float d=length(p-ro),k=uFogK;ro.y=max(ro.y,uFogY);p.y=max(p.y,uFogY);float dy=p.y-ro.y;float a=exp(-(ro.y-uFogY)*k),f=abs(dy)<.01?1.:(1.-exp(-dy*k))/(dy*k);return 1.-exp(-min(uFogD*d*a*f,6.));}
vec3 applyFog(vec3 c,vec3 ro,vec3 p){float f=fogAmt(ro,p);vec3 d=normalize(p-ro);return mix(c,uFogC+uSunC*.16*pow(max(dot(d,uSunDir),0.),6.),f);}
`;
export const DEPTH = /* glsl */`
uniform sampler2D tDepth;uniform vec2 uNF;uniform mat4 uProj,uInvProj,uInvView;
float linD(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
vec3 viewAt(vec2 uv,float z){vec4 p=uInvProj*vec4(vec3(uv,z)*2.-1.,1.);return p.xyz/p.w;}
`;
export const FSQ = /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
