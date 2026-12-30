// Finishing passes: contact shading, sunlit fog, glow from real lights, then one tone map at the very end.
import * as THREE from 'three';
import { SUN, draw, FULL, PHONE, ATMOS, FOG, SHADOW, SUNLIGHT, POWER } from './sky.js';
import { NOISE2, clock } from './surfaces.js';
import { calm } from './shared/kit.js';

// motion blur: how long the shutter stays open, in seconds, and the longest streak as a share of the picture's height. Raise both for more
const SHUTTER = 1 / 100, STREAK = .016, TAPS = PHONE ? 5 : 9;

const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const pass = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: FULL, fragmentShader: 'varying vec2 v;\n' + fragmentShader, depthTest: false, depthWrite: false });
const VIEW = 'uniform sampler2D depth;uniform mat4 invP;vec3 eyeAt(vec2 u){vec4 p=invP*vec4(vec3(u,texture2D(depth,u).x)*2.-1.,1.);return p.xyz/p.w;}';
export function finisher(r, scene, cam, sun, water, fx = {}) {
  const main = target({ depthBuffer: true, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const size = new THREE.Vector2(), cu = { depth: { value: main.depthTexture }, invP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, camW: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() } };
  const ao = target(), fog = target(), glow = [2, 4, 8, 16, 32].map(k => Object.assign(target(), { k })), back = glow.slice(0, -1).map(t => Object.assign(target(), { k: t.k }));

  // contact shading: how much of the sky each point sees, from the depth picture (GTAO)
  const AO = pass(cu, `${VIEW}uniform mat4 P;uniform vec2 px;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){float z0=texture2D(depth,v).x;if(z0>.99999){gl_FragColor=vec4(1.);return;}vec3 p=eyeAt(v);if(-p.z>90.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}vec2 e=px*2.;
    vec3 a=eyeAt(v+vec2(e.x,0.))-p,b=p-eyeAt(v-vec2(e.x,0.)),c=eyeAt(v+vec2(0.,e.y))-p,d=p-eyeAt(v-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)),V=normalize(-p);
    float R=1.5,rad=clamp(R*P[1][1]*.5/-p.z,.004,.16),j=ign(gl_FragCoord.xy),k=ign(gl_FragCoord.yx+17.),sum=0.;float asp=px.x/px.y;
    for(int s=0;s<3;s++){float f=(float(s)+j)*1.0471976;vec2 w=vec2(cos(f),sin(f));vec3 dir=vec3(w,0.),ax=normalize(cross(dir,V)),pn=n-ax*dot(n,ax);float len=length(pn)+1e-5,cn=clamp(dot(pn,V)/len,-1.,1.),g=sign(dot(pn,dir-V*dot(dir,V)))*acos(cn);vec2 h=vec2(-1.);
      for(int q=0;q<2;q++){float sg=q==0?1.:-1.;for(int i=0;i<5;i++){float t=(float(i)+k)/5.;vec2 u=v+sg*w*vec2(asp,1.)*(t*t*rad+px.y*1.5);vec3 o=eyeAt(u)-p;float l=length(o),cs=mix(-1.,dot(o/l,V),clamp(1.-l*l/(R*R),0.,1.));if(q==0)h.x=max(h.x,cs);else h.y=max(h.y,cs);}}
      float h1=acos(clamp(h.x,-1.,1.)),h2=-acos(clamp(h.y,-1.,1.));h1=g+min(h1-g,1.5708);h2=g+max(h2-g,-1.5708);float A1=.25*(-cos(2.*h1-g)+cn+2.*h1*sin(g)),A2=.25*(-cos(2.*h2-g)+cn+2.*h2*sin(g));sum+=len*(A1+A2);}
    gl_FragColor=vec4(clamp(sum/3.,0.,1.),-p.z,0.,1.);}`);

  // low marine fog and light shafts: walk along each view ray and ask the shadow maps whether the sun gets there
  const maps = sun.lights.slice(1), VOL = pass({ ...cu, clock, sA: { value: null }, sB: { value: null }, mA: { value: maps[0]?.shadow.matrix }, mB: { value: (maps[1] || maps[0]).shadow.matrix }, marine: { value: .004 } }, `#include <packing>
  ${VIEW}uniform mat4 camW,mA,mB;uniform vec3 eye;uniform sampler2D sA,sB;uniform float clock,marine;${ATMOS}${FOG}${NOISE2}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float lit(vec3 p){vec3 c=(mA*vec4(p,1.)).xyz;vec2 q=abs(c.xy-.5);if(max(q.x,q.y)<.49)return step(c.z-.0006,unpackRGBAToDepth(texture2D(sA,c.xy)));c=(mB*vec4(p,1.)).xyz;q=abs(c.xy-.5);if(max(q.x,q.y)<.49)return step(c.z-.0012,unpackRGBAToDepth(texture2D(sB,c.xy)));return 1.;}
  void main(){vec3 p=eyeAt(v);float L=length(p);vec3 d=mat3(camW)*(p/L);L=min(L,210.);float j=ign(gl_FragCoord.xy),T=1.;vec3 S=vec3(0.),amb=airlight(d)*.55;float mu=dot(d,SUN),ph=.055+.60*pow(max(mu*.5+.5,0.),7.);
    for(int i=0;i<18;i++){float a=(float(i)+j)/18.,b=a*a*L,ds=2.*a*L/18.;vec3 q=eye+d*b;float y=q.y-1.,n=q3(q.xz*.028+vec2(clock*.02,clock*.007)+y*.03);float dn=marine*4.5*exp(-max(y,0.)*.13)*smoothstep(.34,.72,n)+.00055*exp(-max(y-8.,0.)*.03)*(.5+n);float tr=exp(-dn*ds);S+=T*(1.-tr)*(amb+vec3(${SUNLIGHT.r},${SUNLIGHT.g},${SUNLIGHT.b})*${(POWER).toFixed(1)}*ph*lit(q));T*=tr;}
    gl_FragColor=vec4(S,T);}`);

  // glow: only what is far brighter than sunlit paint gets through
  const s1 = { m: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, DOWN = pass(s1, `uniform sampler2D m;uniform vec2 px;uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(m,v+o*px).rgb,vec3(60.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(3.4,6.5,l);c/=1.+l*.03;}return c;}void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`);
  const s2 = { m: { value: null }, n: { value: null }, px: { value: new THREE.Vector2() } }, GROW = pass(s2, 'uniform sampler2D m,n;uniform vec2 px;void main(){vec3 c=texture2D(m,v).rgb*.25;for(int y=-1;y<2;y+=2)for(int x=-1;x<2;x+=2)c+=texture2D(m,v+vec2(x,y)*px).rgb*.125;for(int i=-1;i<2;i+=2)c+=(texture2D(m,v+vec2(i,0)*px).rgb+texture2D(m,v+vec2(0,i)*px).rgb)*.0625;gl_FragColor=vec4(texture2D(n,v).rgb+c*.85,1.);}');

  const f = { ...cu, c: { value: main.texture }, ao: { value: ao.texture }, fog: { value: fog.texture }, glow: { value: back[0].texture }, apx: { value: new THREE.Vector2() }, seed: { value: 0 }, toneMappingExposure: { value: 1.12 }, was: { value: new THREE.Matrix4() }, carIn: { value: new THREE.Matrix4() }, open: { value: 0 }, keep: { value: new THREE.Vector4() } };
  const END = pass(f, `#include <common>
  #include <tonemapping_pars_fragment>
  uniform sampler2D c,ao,fog,glow,depth;uniform mat4 invP;uniform vec2 apx,px;uniform float seed;float lz(vec2 u){vec4 p=invP*vec4(0.,0.,texture2D(depth,u).x*2.-1.,1.);return -p.z/p.w;}
  // motion blur: where each point was a moment ago, from the depth picture. The car and the number board (keep) stay sharp while the road streams by
  uniform mat4 camW,was,carIn;uniform float open;uniform vec4 keep;
  bool held(vec2 u){vec2 q=abs(u-keep.xy);return q.x<keep.z&&q.y<keep.w;}
  bool onCar(vec4 w){vec3 q=(carIn*w).xyz;return abs(q.x)<2.75&&abs(q.z)<1.35&&q.y>.07&&q.y<2.4;}
  vec4 spot(vec2 u){vec4 p=invP*vec4(vec3(u,texture2D(depth,u).x)*2.-1.,1.);return camW*vec4(p.xyz/p.w,1.);}
  vec3 moving(){vec3 k=texture2D(c,v).rgb;if(open<=0.||held(v))return k;vec4 w=spot(v);if(onCar(w))return k;vec4 q=was*w;if(q.w<.01)return k;vec2 d=(v-(q.xy/q.w*.5+.5))*open;float asp=px.y/px.x,l=length(d*vec2(asp,1.));if(l<px.y*.6)return k;d*=min(1.,${STREAK}/l);
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,n=1.;for(int i=0;i<${TAPS};i++){vec2 u=v+d*((float(i)+.5+j)/${TAPS}.-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||held(u)||onCar(spot(u)))continue;k+=min(texture2D(c,u).rgb,vec3(12.));n++;}return k/n;}
  void main(){vec3 k=moving();float z=lz(v);
  #ifdef FULLFX
    float s=0.,w=0.;vec4 F=vec4(0.);float fwt=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 u=(floor(v/apx-.5)+vec2(x,y)+.5)*apx;vec2 a=texture2D(ao,u).xy;float t=exp(-abs(a.y-z)/(z*.03+.05))+1e-4;s+=a.x*t;w+=t;}float A=mix(1.,s/w,.78*(1.-smoothstep(35.,90.,z)));k*=mix(vec3(A),vec3(1.),A*.25);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 u=v+vec2(x,y)*apx*1.7;float t=exp(-abs(min(lz(u),210.)-min(z,210.))/(z*.12+.5))+1e-3;F+=texture2D(fog,u)*t;fwt+=t;}F/=fwt;k=k*F.a+F.rgb;
  #endif
    k+=texture2D(glow,v).rgb*.16;
    k=ACESFilmicToneMapping(k);k=mix(vec3(dot(k,vec3(.2126,.7152,.0722))),k,1.06);k=clamp(k,0.,1.);k*=vec3(1.035,1.,.955);k=mix(k*12.92,1.055*pow(max(k,1e-5),vec3(1./2.4))-.055,step(.0031308,k));
    k=mix(k,k*k*(3.-2.*k),.34);vec2 q=v-.5;k*=1.-dot(q,q)*.20;k+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(k,1.);}`, PHONE ? {} : { FULLFX: '' });

  const now = new THREE.Matrix4(), at0 = new THREE.Vector3(1e9, 0, 0);
  const face = new THREE.Vector3(); // like an eye, the picture closes down when it faces the sun
  return { main, f, render(dt, t) {
    r.getDrawingBufferSize(size); if (main.width !== size.x || main.height !== size.y) { main.setSize(size.x, size.y); const at = (o, k) => o.setSize(Math.max(1, Math.ceil(size.x / k)), Math.max(1, Math.ceil(size.y / k))); at(ao, 2); at(fog, 3); glow.concat(back).forEach(o => at(o, o.k)); f.apx.value.set(1 / ao.width, 1 / ao.height); cu.px.value.set(1 / size.x, 1 / size.y); }
    cam.getWorldDirection(face); f.toneMappingExposure.value = 1.12 * (1 - .46 * Math.max(0, face.dot(SUN)) ** 3); water.reflect(r, cam); r.setRenderTarget(main); r.clear(); r.render(scene, cam); r.setRenderTarget(null);
    // the camera's window shifts to make room for the cards, so its matrices are read every frame
    cu.invP.value.copy(cam.projectionMatrixInverse); cu.P.value.copy(cam.projectionMatrix); cu.camW.value.copy(cam.matrixWorld); cu.eye.value.setFromMatrixPosition(cam.matrixWorld);
    // compare with the frame before; a jump to another chapter is a cut, not a movement
    now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!calm && fx.car) { const moved = at0.distanceTo(cu.eye.value); f.open.value = moved < 12 && dt > .001 ? Math.min(SHUTTER / dt, 1) : 0; f.carIn.value.copy(fx.car.matrixWorld).invert(); f.keep.value.copy(fx.keep()); }
    if (!PHONE) { draw(r, AO, ao); VOL.uniforms.sA.value = maps[0].shadow.map?.texture; VOL.uniforms.sB.value = (maps[1] || maps[0]).shadow.map?.texture; VOL.uniforms.marine.value = scene.fog.near; draw(r, VOL, fog); }
    glow.forEach((o, i) => { const from = i ? glow[i - 1] : main; s1.m.value = from.texture; s1.first.value = i ? 0 : 1; s1.px.value.set(1 / from.width, 1 / from.height); draw(r, DOWN, o); });
    for (let i = back.length - 1; i >= 0; i--) { const from = i === back.length - 1 ? glow[i + 1] : back[i + 1]; s2.m.value = from.texture; s2.n.value = glow[i].texture; s2.px.value.set(1 / from.width, 1 / from.height); draw(r, GROW, back[i]); }
    f.seed.value = t * 60 % 100; draw(r, END, null); f.was.value.copy(now); at0.copy(cu.eye.value);
  } };
}
