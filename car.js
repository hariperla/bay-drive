// Hari's car: one body and one wheel used four times, so the wheels can turn and steer.
import * as THREE from 'three';
import { parts, data, scale, radius, centers, color, normal, rough } from './car-model.js';

const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0));
// values are stored as differences, low bytes first, then high bytes
const un = v => v >>> 1 ^ -(v & 1);
function read16(at, n, step, Out) { const a = new Out(n), m = n / step; for (let i = 0; i < n; i++) { const k = at + (i % step) * m + (i / step | 0); a[i] = un(raw[k] | raw[k + n] << 8) + (i >= step ? a[i - step] : 0); } return a; }
function read8(at, n, step) { const a = new Int8Array(n), m = n / step; for (let i = 0; i < n; i++) a[i] = un(raw[at + (i % step) * m + (i / step | 0)]) + (i >= step ? a[i - step] : 0); return a; }
function geometry(p) {
  const g = new THREE.BufferGeometry(), q = read16(p.p, p.v * 3, 3, Int16Array), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] / 32767 * scale;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(read8(p.n, p.v * 3, 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(read16(p.u, p.v * 2, 2, Uint16Array), 2, true)); g.setIndex(new THREE.BufferAttribute(read16(p.x, p.i, 1, Uint16Array), 1)); return g;
}
const own = '#2c6048'; // the paint already in the model
export async function createCar({ paint = own } = {}) {
  const load = async (src, srgb) => { const t = await new THREE.TextureLoader().loadAsync(src); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [map, normalMap, mr] = await Promise.all([load(color, true), load(normal), load(rough)]);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: .35, envMapIntensity: 1.15, side: THREE.DoubleSide }), u = { tint: { value: new THREE.Color(paint) }, swap: { value: 0 } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 tint; uniform float swap;\nvoid main() {')
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 k = diffuseColor.rgb; float green = smoothstep(.2, .5, (k.g - max(k.r, k.b)) / max(k.g, .002)); diffuseColor.rgb = mix(k * mix(1.15, 1.45, green), tint * clamp(k.g / .095, 0., 1.7), green * swap);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat tail = step(.12, k.r) * smoothstep(.55, .75, (k.r - max(k.g, k.b)) / max(k.r, .002)), head = step(.2, k.r) * (1. - step(.4, k.b / k.r)) * step(.25, k.g / k.r); totalEmissiveRadiance += k * (tail * 16. + head * 14.);'); };
  const group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.add(body);
  const add = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  add(geometry(parts.body), mat, body); const wheel = geometry(parts.w2), black = new THREE.MeshStandardMaterial({ color: '#0d1210', roughness: 1 }), hub = new THREE.CylinderGeometry(.4, .4, .06, 32).rotateX(Math.PI / 2);
  centers.forEach(([x, y, z], i) => { const back = add(hub, black, group); back.position.set(x, y + .02, z - Math.sign(z) * .17); const steer = new THREE.Group(), spin = new THREE.Group(), w = add(wheel, mat, spin); if (z > 0) w.rotation.y = Math.PI; steer.position.set(x, y, z); steer.add(spin); group.add(steer); wheels.push({ steer, spin, front: i < 2 }); });
  // the car keeps skylight off the road beneath it, so it sits on the ground even in shade: a soft pool, darkest at each tyre
  const L = 6.4, D = 3.6, under = new THREE.Mesh(new THREE.PlaneGeometry(L, D).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { tyres: { value: centers.map(([x, , z]) => new THREE.Vector2(x, z)) } }, vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec2 tyres[${centers.length}];varying vec2 q;void main(){vec2 d=abs(q)-vec2(1.75,.55);float a=.74*(1.-smoothstep(0.,.95,length(max(d,0.))));for(int i=0;i<${centers.length};i++)a=max(a,.9*(1.-smoothstep(.12,.62,length((q-tyres[i])*vec2(.85,1.25)))));gl_FragColor=vec4(0.,0.,0.,a);}` }));
  under.position.y = .025; under.renderOrder = 1; group.add(under);
  return { group, body, wheels, radius, setPaint: h => { u.tint.value.set(h); u.swap.value = h === own ? 0 : 1; }, roll: d => wheels.forEach(w => { w.spin.rotation.z -= d / radius; }), steer: a => wheels.forEach(w => { if (w.front) w.steer.rotation.y = a; }) };
}
