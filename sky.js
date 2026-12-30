// Golden hour: one sun direction drives the sky, the light, the shadows, the fog and the reflections.
import * as THREE from 'three';
import { smoothstep } from './shared/kit.js';

export const SUN = new THREE.Vector3(.93, .21, .28).normalize();
export const PHONE = Math.min(innerWidth, innerHeight) < 700 && matchMedia('(pointer:coarse)').matches || innerWidth < 700;
const v3 = v => `vec3(${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)})`;
export const SUNLIGHT = new THREE.Color(1, .68, .40), POWER = 11.5;

// sky color without clouds, in linear light. Fog uses it too, so far hills melt into the right part of the sky
export const ATMOS = /* glsl */`
#define SUN ${v3(SUN)}
vec3 atmos(vec3 d){
  float h=max(d.y,0.),mu=dot(normalize(vec3(d.x,h,d.z)),SUN),side=.5+.5*dot(normalize(d.xz+1e-5),normalize(SUN.xz));
  vec3 low=mix(vec3(.86,.64,.46),vec3(1.75,1.0,.44),pow(side,1.7)),mid=mix(vec3(.44,.50,.58),vec3(.88,.72,.52),pow(side,2.6)),top=vec3(.105,.215,.43);
  vec3 c=mix(low,mid,1.-exp(-h*8.));c=mix(c,top,1.-exp(-h*1.75));
  float g=max(mu,0.);c+=vec3(1.,.55,.22)*(pow(g,7.)*.32+pow(g,40.)*.8+pow(g,400.)*2.4)*exp(-h*1.2);return c;}
`;
// height fog: thin haze everywhere, a thick marine layer close to the water
export const FOG = /* glsl */`
float slab(float a,float b,float y0,float dy,float L){float k=b*dy;return a*exp(-b*max(y0,-2.))*L*(abs(k)<1e-3?1.:(1.-exp(-clamp(k,-30.,30.)))/k);}
vec3 airlight(vec3 v){vec3 q=normalize(vec3(v.x,abs(v.y)*.25+.035,v.z));return atmos(q)*.86;}
vec3 haze(vec3 c,vec3 w,vec3 eye,float marine){vec3 r=w-eye;float L=length(r),t=slab(.00085,.0085,eye.y,r.y,L)+slab(marine,.15,eye.y-1.,r.y,L);t*=smoothstep(4.,60.,L);return mix(c,airlight(r/L),1.-exp(-t));}
`;
const L = THREE.ShaderChunk;
L.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
L.fog_vertex = '#ifdef USE_FOG\nvFogW = cameraPosition + mvPosition.xyz * mat3( viewMatrix );\n#endif';
L.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor; uniform float fogNear; varying vec3 vFogW;\n${ATMOS}${FOG}\n#endif`;
L.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = haze( gl_FragColor.rgb, vFogW, cameraPosition, fogNear );\n#endif'; // fogNear carries the thickness of the marine layer

// ── shadows: nested squares around the car, sharp near a contact and softer further from it (PCSS) ──
const DEPTH = 700, SX = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), SY = SUN.clone().cross(SX).normalize();
export const SHADOW = /* glsl */`
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return r*vec2(cos(t),sin(t));}
float cascade(sampler2D m,vec3 c,float perMetre,float bias,vec2 slope){ // slope: how fast the surface itself recedes from the sun, so a low sun doesn't make flat ground shade itself
  float a=ign(gl_FragCoord.xy)*6.2831853;c.z+=bias;
  ${PHONE ? `float s=0.;for(int i=0;i<6;i++){vec2 o=vogel(i,6.,a)*.09;s+=step(c.z+dot(o,slope),unpackRGBAToDepth(texture2D(m,c.xy+o*perMetre)));}return s/6.;`
    : `float b=0.,n=0.;for(int i=0;i<8;i++){vec2 o=vogel(i,8.,a)*.55;float d=unpackRGBAToDepth(texture2D(m,c.xy+o*perMetre))-dot(o,slope);if(d<c.z){b+=d;n+=1.;}}
  if(n<.5)return 1.;float w=clamp((c.z-b/n)*${DEPTH.toFixed(1)}*.022,.025,.55),s=0.;
  for(int i=0;i<16;i++){vec2 o=vogel(i,16.,a)*w;s+=step(c.z+dot(o,slope),unpackRGBAToDepth(texture2D(m,c.xy+o*perMetre)));}return s/16.;`}
}
float inset(vec3 c){vec2 q=abs(c.xy-.5)*2.;return smoothstep(1.,.9,max(q.x,q.y))*step(c.z,1.);}
`;
L.shadowmap_pars_fragment = L.shadowmap_pars_fragment.replace(/#endif\s*$/, `
#if NUM_DIR_LIGHT_SHADOWS > 0
${SHADOW}
float sunShadow(vec3 n){float s=1.,k;
#ifdef LEAF
vec2 slope=vec2(0.);
#else
vec2 slope=vec2(dot(n,${v3(SX)}),dot(n,${v3(SY)}))/(max(dot(n,${v3(SUN)}),.10)*${DEPTH.toFixed(1)});slope=clamp(slope,-.014,.014);
#endif
${[2, 1, 0].map(i => `#if NUM_DIR_LIGHT_SHADOWS > ${i}
k=inset(vDirectionalShadowCoord[${i}].xyz);if(k>0.)s=mix(s,cascade(directionalShadowMap[${i}],vDirectionalShadowCoord[${i}].xyz,directionalLightShadows[${i}].shadowRadius,directionalLightShadows[${i}].shadowBias,slope),k);
#endif`).join('\n')}
return s;}
#endif
#endif`);
// only the first light shines; the others just carry shadow maps. Leaves also let some sun through
const a = L.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = L.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
L.lights_fragment_begin = L.lights_fragment_begin.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) directLight.color *= sunShadow( normalize( vNormal * mat3( viewMatrix ) * ( gl_FrontFacing ? 1. : -1. ) ) );
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef LEAF
    reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3( 1.1, 1.0, .35 ) * ( .10 + .55 * pow( saturate( dot( geometryViewDir, - directLight.direction ) ), 3. ) );
  #endif
#endif
` + L.lights_fragment_begin.slice(b);

// the painted-in-code sky, drawn once into an HDR picture
const CLOUDS = /* glsl */`
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*nn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.3;a*=.5;}return s;}
vec3 sky(vec3 d){
  vec3 c=atmos(d);float h=d.y,g=max(dot(d,SUN),0.);if(h<-.02)return c;
  // high ice clouds, combed by the wind
  vec2 p=d.xz/(h+.16);vec2 q=mat2(.86,.5,-.5,.86)*p;float w=fbm(q*vec2(.9,.9)+3.);float ci=fbm(vec2(q.x*.7,q.y*3.4)+w*1.7);ci=smoothstep(.5,.86,ci)*smoothstep(.35,.62,fbm(p*.55+11.))*smoothstep(.04,.3,h);
  vec3 lit=mix(vec3(1.05,.78,.58),vec3(2.1,1.25,.68),pow(g,3.));c=mix(c,lit,ci*.72);
  // broken stratocumulus low in the sky, lit from the side
  vec2 k=d.xz/(h+.07)*.62;float m=fbm(k+vec2(2.,5.)),e=fbm(k+normalize(SUN.xz)*.16+vec2(2.,5.)),cover=smoothstep(.50,.66,m)*smoothstep(.035,.09,h)*(1.-smoothstep(.22,.5,h));
  vec3 body=mix(vec3(.38,.36,.40),vec3(.62,.46,.40),pow(g,2.)),rim=mix(vec3(1.25,.82,.52),vec3(2.7,1.5,.72),pow(g,4.));c=mix(c,mix(body,rim,clamp((m-e)*5.+.42,0.,1.)),cover*.88);
  // marine bank on the horizon
  float az=atan(d.z,d.x),bank=.018+.030*fbm(vec2(az*5.,1.))+.012*fbm(vec2(az*22.,4.));float s=smoothstep(bank+.012,bank-.006,h);c=mix(c,atmos(vec3(d.x,.03,d.z))*.80,s*.7);
  return c;}
`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
export function draw(r, mat, target) { quad.material = mat; const old = r.getRenderTarget(); r.setRenderTarget(target); r.render(quad, flat); r.setRenderTarget(old); }
export const FULL = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function makeSky(r, scene) {
  const W = PHONE ? 2048 : 4096, rt = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  draw(r, new THREE.ShaderMaterial({ depthTest: false, vertexShader: FULL, fragmentShader: `varying vec2 v;${ATMOS}${CLOUDS}void main(){float a=(v.x-.5)*6.2831853,e=(v.y-.5)*3.14159265;gl_FragColor=vec4(sky(vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a))),1.);}` }), rt);
  const look = 'vec2 sph(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);}';
  const dome = disc => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { map: { value: rt.texture } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform sampler2D map;${ATMOS}${look}void main(){vec3 n=normalize(d);vec3 c=textureLod(map,sph(n),0.).rgb;${disc ? 'c+=vec3(26.,15.,7.)*smoothstep(.99990,.99996,dot(n,SUN));' : 'c=mix(vec3(.17,.135,.085),c,smoothstep(-.06,.02,n.y));'}gl_FragColor=vec4(c,1.);}` });
  // reflections come from this same sky, with warm ground below the horizon
  const room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), dome(false)); room.add(ball); const pm = new THREE.PMREMGenerator(r); scene.environmentIntensity = 1.35; scene.environment = pm.fromScene(room, 0, .1, 100, { size: 256 }).texture; pm.dispose();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 32), dome(true)); mesh.renderOrder = -5; mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, map: rt.texture, look };
}

export function makeSun(scene) {
  const R = PHONE ? [15, 90] : [13, 52, 230], size = PHONE ? 1024 : 2048, lights = R.map((w, i) => {
    const l = new THREE.DirectionalLight(SUNLIGHT, i ? 0 : POWER), c = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(c, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 1 + DEPTH }); c.updateProjectionMatrix();
    l.shadow.radius = 1 / (2 * w); l.shadow.bias = -[.00006, .0002, .0007][i]; l.shadow.normalBias = [.03, .09, .35][i]; l.shadow.autoUpdate = false; scene.add(l, l.target); return l; });
  // each square moves in whole texels, so shadow edges never crawl; wide ones are redrawn only when the car has moved
  const X = SX, Y = SY, q = new THREE.Vector3(), last = R.map(() => new THREE.Vector3(1e9, 0, 0)); let n = 0;
  return { lights, follow(p, ahead, force) { n++; lights.forEach((l, i) => { const w = R[i], step = 2 * w / size; q.copy(p).addScaledVector(ahead, w * [.25, .55, .35][i]); if (i && !force && last[i].distanceTo(q) < w * .06 && (i > 1 || n % 2)) return; last[i].copy(q);
    const x = Math.round(q.dot(X) / step) * step, y = Math.round(q.dot(Y) / step) * step, z = q.dot(SUN); q.copy(X).multiplyScalar(x).addScaledVector(Y, y).addScaledVector(SUN, z); l.target.position.copy(q); l.position.copy(q).addScaledVector(SUN, DEPTH * .55); l.updateMatrixWorld(); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true; }); } };
}
export { smoothstep };
