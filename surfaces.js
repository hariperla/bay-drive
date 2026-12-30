// Surface textures made in code: asphalt, bark, bridge paint, concrete, soil, grass, rock, sand and water ripples.
// Each kind is two tiling pictures: color (square root of linear light) + height, and slope (xy) + roughness + cavity.
import * as THREE from 'three';
import { draw, FULL, PHONE } from './sky.js';

const NOISE = /* glsl */`
float h1(vec2 p,float P){p=mod(p,P);return fract(sin(dot(p,vec2(127.1,311.7))+P)*43758.5453);}
vec2 h2(vec2 p,float P){p=mod(p,P);return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+P)*43758.5453);}
float vn(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  #define H(a,b) fract(sin(dot(mod(i+vec2(a,b),P),vec2(127.1,311.7))+P.x)*43758.5453)
  return mix(mix(H(0,0),H(1,0),f.x),mix(H(0,1),H(1,1),f.x),f.y);}
float fb(vec2 p,vec2 P,int o){float a=.5,s=0.,t=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*vn(p*P+float(i)*3.7,P);t+=a;P*=2.;a*=.52;}return s/t;}
float rid(vec2 p,vec2 P,int o){float a=.5,s=0.,t=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*(1.-abs(vn(p*P+float(i)*5.1,P)*2.-1.));t+=a;P*=2.;a*=.55;}return s/t;}
vec3 cell(vec2 p,float P){p*=P;vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=h2(i+g,P);float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(i+g+.5,P);}else if(d<b)b=d;}return vec3(a,b,id);}
`;
// height(p) and color(p, h, out roughness); p runs 0..1 over one tile
const KIND = {
  asphalt: [1.6, `float height(vec2 p){vec3 a=cell(p,96.),b=cell(p+.37,44.);return .55*smoothstep(.62,.12,a.x)*(.55+.45*a.z)+.35*smoothstep(.55,.1,b.x)*step(.45,b.z)+.14*fb(p,vec2(9.),5);}`,
    `vec3 a=cell(p,96.);vec3 b=cell(p+.37,44.);float m=fb(p,vec2(5.),5);c=mix(vec3(.060),vec3(.190,.178,.162),h*.95);c+=vec3(.07,.062,.052)*step(.88,a.z)*smoothstep(.5,.2,a.x)*.6;c*=.78+.5*m;r=.93-.16*h;`, 2.2],
  bark: [1, `float height(vec2 p){float w=(fb(p,vec2(4.,3.),4)-.5)*.09;vec2 q=vec2(p.x+w,p.y);float f=rid(q,vec2(11.,1.),3),g=rid(q+.3,vec2(28.,2.),3),k=fb(p,vec2(60.,10.),3);return pow(f,1.7)*.72+g*.2*f+k*.12;}`,
    `c=mix(vec3(.035,.017,.011),vec3(.215,.102,.060),smoothstep(.18,.72,h));c=mix(c,vec3(.24,.19,.155),smoothstep(.5,.85,fb(p+.2,vec2(6.,2.),4))*.42*smoothstep(.4,.7,h));r=.94;`, 5.5],
  paint: [4, `float height(vec2 p){float s=smoothstep(.60,.86,fb(p+.13,vec2(5.),7));return .5+.10*fb(p,vec2(40.),3)-.28*s*fb(p,vec2(30.),4);}`,
    `float s=smoothstep(.60,.86,fb(p+.13,vec2(5.),7)),st=smoothstep(.55,.8,fb(vec2(p.x,p.y),vec2(34.,2.),4)),m=fb(p+.6,vec2(3.),5);c=mix(vec3(.43,.052,.024),vec3(.53,.095,.050),m);c=mix(c,vec3(.23,.050,.026),st*.45);c=mix(c,mix(vec3(.10,.034,.014),vec3(.23,.085,.030),fb(p,vec2(28.),4)),s*.75);r=mix(.50+.16*m,.93,s);`, 1.8],
  concrete: [4, `float height(vec2 p){vec3 a=cell(p,46.);return .6+.16*fb(p,vec2(8.),6)-.34*smoothstep(.16,.05,a.x)*step(.72,a.z)-.18*smoothstep(.006,.0,abs(fract(p.y*2.)-.5)/2.);}`,
    `float m=fb(p,vec2(4.),6),st=smoothstep(.5,.85,fb(p+.4,vec2(22.,1.),4));c=mix(vec3(.24,.225,.20),vec3(.40,.375,.335),m);c*=1.-.42*st;c*=.8+.35*h;r=.86;`, 1.6],
  soil: [3, `float height(vec2 p){vec3 a=cell(p,26.),b=cell(p+.2,64.);return .5*fb(p,vec2(6.),6)+.34*smoothstep(.5,.1,a.x)*step(.62,a.z)+.16*smoothstep(.5,.1,b.x);}`,
    `float m=fb(p+.7,vec2(5.),5),n=vn(p*vec2(150.,40.),vec2(150.,40.));c=mix(vec3(.050,.030,.018),vec3(.165,.105,.062),h*1.1);c=mix(c,vec3(.23,.12,.055),smoothstep(.62,.9,n)*.5*m);r=.95;`, 3.5],
  grass: [3.2, `float height(vec2 p){float w=fb(p,vec2(5.),4)*.12;return .55*rid(p+w,vec2(48.,14.),3)*(.4+.6*fb(p,vec2(9.),4))+.45*rid(p.yx+w,vec2(40.,17.),3)*fb(p+.4,vec2(7.),4);}`,
    `float m=fb(p+.1,vec2(6.),5),k=fb(p+.55,vec2(22.),4);c=mix(vec3(.052,.056,.018),vec3(.235,.185,.075),smoothstep(.22,.62,h));c=mix(c,vec3(.070,.100,.028)*(.55+h),smoothstep(.42,.62,m)*.75);c*=.65+.7*k;r=.96;`, 4],
  rock: [7, `float height(vec2 p){float w=(fb(p,vec2(3.),5)-.5)*.22;float st=rid(vec2(p.x*1.+w*.4,p.y+w),vec2(2.,13.),4),c=rid(p+w,vec2(5.,4.),6);vec3 a=cell(p+w*.3,7.);return .42*st+.38*c+.2*smoothstep(.0,.12,a.y-a.x);}`,
    `float m=fb(p,vec2(4.),6);c=mix(vec3(.050,.040,.032),vec3(.235,.180,.128),smoothstep(.2,.8,h));c=mix(c,vec3(.21,.125,.075),smoothstep(.45,.7,m)*.55);c*=.8+.3*vn(p*vec2(3.,60.),vec2(3.,60.));r=.9;`, 6],
  sand: [3, `float height(vec2 p){float w=fb(p,vec2(4.),4)*.2;return .5+.28*sin((p.y+w)*6.2831853*9.)*fb(p,vec2(4.),3)+.2*fb(p,vec2(60.),3);}`, `c=mix(vec3(.30,.225,.145),vec3(.47,.375,.255),h);r=.9;`, 1.1],
  water: [1, `float wv(vec2 p,vec2 k,float f){return 1.-abs(sin(dot(p,k)*6.2831853+f));}
float height(vec2 p){vec2 q=p+(vec2(fb(p,vec2(4.),4),fb(p+.5,vec2(4.),4))-.5)*.16;return .34*wv(q,vec2(2.,1.),0.)+.24*wv(q,vec2(3.,-2.),1.3)+.17*wv(q,vec2(-1.,5.),2.1)+.13*wv(q,vec2(7.,3.),.4)+.09*wv(q,vec2(5.,-9.),3.)+.10*fb(p,vec2(14.),5);}`, `c=vec3(fb(p,vec2(5.),6));r=0.;`, 1],
};
export function textures(r) {
  const T = {}, S = PHONE ? 512 : 1024;
  for (const [k, [tile, height, color, bump]] of Object.entries(KIND)) {
    const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: PHONE ? 4 : 8 }));
    rt.forEach((t, i) => { const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: FULL, fragmentShader: `varying vec2 v;${NOISE}${height}void main(){vec2 p=v;float h=height(p),r=1.;${i ? `float e=1./${S}.;vec2 g=vec2(height(p+vec2(e,0.))-h,height(p+vec2(0.,e))-h)*${(S * bump / 100).toFixed(3)};vec3 c;${color}vec3 nr=normalize(vec3(-g,1.));gl_FragColor=vec4(nr.xy*.5+.5,r,smoothstep(-.1,.75,h));` : `vec3 c;${color}gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),h);`}}` }); draw(r, m, t); m.dispose(); });
    T[k] = { a: rt[0].texture, b: rt[1].texture, tile };
  }
  return T;
}

export const clock = { value: 0 };
export const NOISE2 = /* glsl */`float q1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float q2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q1(i),q1(i+vec2(1,0)),f.x),mix(q1(i+vec2(0,1)),q1(i+vec2(1,1)),f.x),f.y);}float q3(vec2 p){return (q2(p)*.55+q2(p*2.1+4.)*.3+q2(p*4.3+9.)*.15);}`;
// samples one kind from the side a surface faces, so merged shapes need no texture coordinates
export const TRI = /* glsl */`
struct Tex{vec3 c;float h;vec3 n;float r;float o;};
void one(sampler2D A,sampler2D B,vec2 u,vec2 dx,vec2 dy,out vec4 a,out vec4 b){a=textureGrad(A,u,dx,dy);b=textureGrad(B,u,dx,dy);b.xy=b.xy*2.-1.;}
Tex tri(sampler2D A,sampler2D B,vec3 p,vec3 n,float s,float k){p/=s;vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec3 dx=dFdx(p),dy=dFdy(p);vec4 a,b,ca=vec4(0.),cb=vec4(0.);vec3 g=vec3(0.);
  if(w.x>.03){one(A,B,p.zy,dx.zy,dy.zy,a,b);ca+=a*w.x;cb+=b*w.x;g+=w.x*vec3(0.,b.y,b.x);}
  if(w.y>.03){one(A,B,p.xz,dx.xz,dy.xz,a,b);ca+=a*w.y;cb+=b*w.y;g+=w.y*vec3(b.x,0.,b.y);}
  if(w.z>.03){one(A,B,p.xy,dx.xy,dy.xy,a,b);ca+=a*w.z;cb+=b*w.z;g+=w.z*vec3(b.x,b.y,0.);}
  return Tex(ca.rgb*ca.rgb,ca.a,normalize(n+g*k),cb.b,cb.a);}
Tex top(sampler2D A,sampler2D B,vec2 u,vec3 n,float k){vec4 a=texture2D(A,u),b=texture2D(B,u);b.xy=b.xy*2.-1.;return Tex(a.rgb*a.rgb,a.a,normalize(n+vec3(b.x,0.,b.y)*k),b.b,b.a);}
`;
// a standard material whose color, roughness and normal come from a GLSL snippet working in world space:
// it sees W (position), N (normal), and sets `t` (a Tex)
export function shade(maps, code, { pars = '', vert = '', vpars = '', leaf = false, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...o }), u = {}; for (const [k, t] of Object.entries(maps)) { u[k + 'A'] = { value: t.a }; u[k + 'B'] = { value: t.b }; } if (leaf) m.defines = { ...m.defines, LEAF: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { clock }, m.userData.u);
    s.vertexShader = s.vertexShader.replace('void main() {', `varying vec3 vW,vN;uniform float clock;${vpars}\nvoid main() {`).replace('#include <project_vertex>', `${vert}\n#include <project_vertex>\nvW=cameraPosition+mvPosition.xyz*mat3(viewMatrix);vN=normalize(transformedNormal*mat3(viewMatrix));`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('void main() {', `varying vec3 vW,vN;uniform float clock;${Object.keys(maps).map(k => `uniform sampler2D ${k}A,${k}B;`).join('')}${NOISE2}${TRI}${pars}\nTex t;float glow=0.;\nvoid main() {`)
      .replace('#include <color_fragment>', `vec3 W=vW,N=normalize(vN);${leaf ? '' : 'if(!gl_FrontFacing)N=-N;'}vec3 tint=vec3(1.);\n#ifdef USE_COLOR\ntint=vColor.rgb;\n#endif\n#ifdef USE_INSTANCING_COLOR\ntint=vColor.rgb;\n#endif\n${code}\ndiffuseColor.rgb*=t.c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(t.r,.04,1.);').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(t.n,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=t.o;reflectedLight.indirectSpecular*=t.o;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=t.c*glow;'); };
  m.customProgramCacheKey = () => code + pars + vert + leaf; return m;
}
export const solid = (T, kind, { k = 1, size = 1, tinted = false, ...o } = {}) => shade({ s: T[kind] }, `t=tri(sA,sB,W,N,${(T[kind].tile * size).toFixed(2)},${k.toFixed(2)});float big=q3(W.xz*.13+W.y*.17);t.c*=(.74+.52*big)${tinted ? '*tint' : ''};`, o);
