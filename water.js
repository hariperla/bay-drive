// The bay: two wave layers, the sky and bridge mirrored in it, foam at the shore and around the bridge piers.
import * as THREE from 'three';
import { ATMOS, FOG, SUNLIGHT, POWER, PHONE } from './sky.js';
import { LAND, BRIDGE } from './route.js';
import { NOISE2, clock } from './surfaces.js';

export const LEVEL = 1;
export function water(scene, T, sky) {
  // depth of the water, from the same grid as the land
  const g = LAND.G, d = new Uint16Array(g * g); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(LAND.H[i]); const depth = new THREE.DataTexture(d, g, g, THREE.RedFormat, THREE.HalfFloatType); depth.magFilter = depth.minFilter = THREE.LinearFilter; depth.needsUpdate = true;
  const u = { ripple: { value: T.water.b }, sky: { value: sky.map }, land: { value: depth }, clock, marine: { value: .004 }, mirror: { value: null }, mirrorVP: { value: new THREE.Matrix4() }, hasMirror: { value: 0 } }, [p0, p1] = BRIDGE.towers;
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `
varying vec3 w;uniform sampler2D ripple,sky,land,mirror;uniform float clock,marine,hasMirror;uniform mat4 mirrorVP;${ATMOS}${FOG}${NOISE2}${sky.look}
vec2 wave(vec2 p){return texture2D(ripple,p).xy*2.-1.;}
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float t=clock;
  // the tide runs along x; around the piers it bends, piles up and trails foam
  vec2 a=p-vec2(${BRIDGE.x.toFixed(1)},${p0.toFixed(1)}),b=p-vec2(${BRIDGE.x.toFixed(1)},${p1.toFixed(1)});vec2 c=abs(a.y)<abs(b.y)?a:b;float pier=box(c,vec2(12.6,5.6)),foam=0.;vec2 flow=vec2(1.,0.);
  if(pier<34.){float k=exp(-max(pier,0.)*.22);vec2 e=vec2(.5,0.),n=normalize(vec2(box(c+e.xy,vec2(12.6,5.6))-box(c-e.xy,vec2(12.6,5.6)),box(c+e.yx,vec2(12.6,5.6))-box(c-e.yx,vec2(12.6,5.6)))+1e-5);flow=normalize(flow-n*dot(flow,n)*k*.95+1e-4);
    float wake=smoothstep(1.,4.,c.x)*exp(-max(c.x-12.,0.)*.045)*smoothstep(3.4,.4,abs(abs(c.y)-5.6-max(c.x-12.,0.)*.10));foam=max(exp(-max(pier,0.)*1.5)*.95,wake*.62);}
  float near=1.-smoothstep(20.,110.,D),mid=1.-smoothstep(120.,520.,D);
  float f0=fract(t*.12),f1=fract(t*.12+.5),fw=abs(f0*2.-1.);vec2 g=wave(p/52.+vec2(t*.011,t*.006))*.9+wave(p.yx/31.+vec2(-t*.013,t*.009))*.6;
  g+=(mix(wave((p-flow*f0*7.)/8.7),wave((p-flow*f1*7.)/8.7+.37),fw)*1.1)*mid;g+=wave((p-flow*t*.9)/2.9+g*.02)*.8*near;float gust=q3(p*.018+t*.01);g*=.45+.9*gust;
  float bend=mix(.055,.17,mid);vec3 N=normalize(vec3(g.x*bend,1.,g.y*bend));
  float nv=clamp(dot(N,V),0.,1.),F=.02+.98*pow(1.-nv,5.);F*=mix(.72,1.,near);
  vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;R=normalize(R);vec3 s=textureLod(sky,sph(R),mix(5.2,3.2,near)).rgb;
  if(hasMirror>.5){vec4 q=mirrorVP*vec4(w.x,${LEVEL.toFixed(1)},w.z,1.);vec2 uv=q.xy/q.w*.5+.5+N.xz*vec2(.16,.42)*mix(.35,1.,near);vec4 k=vec4(0.);for(int i=0;i<4;i++)k+=texture2D(mirror,clamp(uv+vec2(0.,(float(i)-1.5)*.011),.001,.999))*.25;s=mix(s,k.rgb/max(k.a,.001),k.a);}
  vec2 lu=(p-vec2(${LAND.x}.,${LAND.z}.))/${LAND.size}.;float inside=step(0.,lu.x)*step(lu.x,1.)*step(0.,lu.y)*step(lu.y,1.),dp=mix(12.,max(${LEVEL.toFixed(1)}-texture2D(land,lu*${((LAND.G - 1) / LAND.G).toFixed(5)}+${(.5 / LAND.G).toFixed(5)}).r,0.),inside);
  vec3 body=mix(vec3(.115,.125,.075),vec3(.020,.072,.072),1.-exp(-dp*.55));body=mix(body,vec3(.008,.034,.044),1.-exp(-dp*.16));body*=.75+.5*gust;
  vec3 col=mix(body,s,F);
  vec3 H=normalize(V+SUN);float gl=pow(max(dot(N,H),0.),mix(160.,900.,near));col+=vec3(${SUNLIGHT.r},${SUNLIGHT.g},${SUNLIGHT.b})*min(gl*mix(1.2,4.5,near),2.4);
  // shoreline: wet sheen, then lace that slides up and back
  float sway=sin(t*.55+q2(p*.07)*6.)*.22,l=dp+sway,lace=q3(p*1.3+vec2(t*.12,-t*.09)),band=smoothstep(.95,.05,l)*smoothstep(.34,.62,lace+(.55-l)*.35)+smoothstep(.16,.0,abs(l-1.35-lace*.5))*smoothstep(.45,.7,lace)*.55;foam=max(foam*smoothstep(.30,.62,lace+foam*.32),band*inside);
  col=mix(col,vec3(.62,.55,.48)*(.75+.35*lace),clamp(foam,0.,1.)*.88);
  gl_FragColor=vec4(haze(col,w,cameraPosition,marine),1.);}` });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(2400, 64).rotateX(-Math.PI / 2), m); mesh.position.set(-60, LEVEL, -140); mesh.renderOrder = -1; scene.add(mesh);
  if (PHONE) return { u, reflect() {} };
  // a camera mirrored below the surface; it copies the real projection every frame, including the shift that makes room for the cards
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), v = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), plane = new THREE.Plane(), q = new THREE.Vector4(), clip = new THREE.Vector4(), n = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(0, LEVEL - .05, 0); v.matrixAutoUpdate = false; u.mirror.value = rt.texture; v.layers.set(2);
  return { u, reflect(r, cam) {
    r.getDrawingBufferSize(size); const w = Math.ceil(size.x / 2), h = Math.ceil(size.y / 2); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.matrixWorld.extractBasis(X, Y, Z); for (const a of [Y, Z]) a.y *= -1; X.crossVectors(Y, Z); v.matrixWorld.makeBasis(X, Y, Z).setPosition(cam.matrixWorld.elements[12], 2 * LEVEL - cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.matrixWorldAutoUpdate = false;
    const P = v.projectionMatrix.copy(cam.projectionMatrix), e = P.elements; e[8] *= -1; u.mirrorVP.value.copy(P).multiply(v.matrixWorldInverse);
    // clip everything under the surface by tilting the near plane onto it
    plane.setFromNormalAndCoplanarPoint(n, o).applyMatrix4(v.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; v.projectionMatrixInverse.copy(P).invert();
    const old = r.getRenderTarget(), a = r.getClearAlpha(), sh = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(scene, v); r.setRenderTarget(old); r.setClearAlpha(a); r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = sh; u.hasMirror.value = 1;
  } };
}
