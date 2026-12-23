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
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: .35, envMapIntensity: 1.5, side: THREE.DoubleSide }), u = { tint: { value: new THREE.Color(paint) }, swap: { value: 0 } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 tint; uniform float swap;\nvoid main() {')
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 k = diffuseColor.rgb; float green = smoothstep(.2, .5, (k.g - max(k.r, k.b)) / max(k.g, .002)); diffuseColor.rgb = mix(k * mix(1.15, 1.45, green), tint * clamp(k.g / .095, 0., 1.7), green * swap);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat tail = step(.12, k.r) * smoothstep(.55, .75, (k.r - max(k.g, k.b)) / max(k.r, .002)), head = step(.2, k.r) * (1. - step(.4, k.b / k.r)) * step(.25, k.g / k.r); totalEmissiveRadiance += k * (tail * 1.6 + head * 1.1);'); };
  const group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.add(body);
  const add = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  add(geometry(parts.body), mat, body); const wheel = geometry(parts.w2), black = new THREE.MeshStandardMaterial({ color: '#0d1210', roughness: 1 }), hub = new THREE.CylinderGeometry(.4, .4, .06, 32).rotateX(Math.PI / 2);
  centers.forEach(([x, y, z], i) => { const back = add(hub, black, group); back.position.set(x, y + .02, z - Math.sign(z) * .17); const steer = new THREE.Group(), spin = new THREE.Group(), w = add(wheel, mat, spin); if (z > 0) w.rotation.y = Math.PI; steer.position.set(x, y, z); steer.add(spin); group.add(steer); wheels.push({ steer, spin, front: i < 2 }); });
  return { group, body, wheels, radius, setPaint: h => { u.tint.value.set(h); u.swap.value = h === own ? 0 : 1; }, roll: d => wheels.forEach(w => { w.spin.rotation.z -= d / radius; }), steer: a => wheels.forEach(w => { if (w.front) w.steer.rotation.y = a; }) };
}

// soft studio light for reflections: bright boxes in a tinted room
export function studioLight(renderer, { room = '#fff1e8', floor = '#f0e2dc', boxes = [['#ffffff', 9, 0, 6, 0, 7, .1, 3], ['#ffe9d6', 5, 7, 3, 3, .1, 4, 6], ['#e6dcff', 5, -7, 3, -3, .1, 4, 6], ['#ffffff', 4, 0, 3, 8, 8, 2, .1]] } = {}) {
  const s = new THREE.Scene(), b = new THREE.BoxGeometry();
  const wall = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
  const n = wall.geometry.attributes.position, col = [], A = new THREE.Color(floor), B = new THREE.Color(room), t = new THREE.Color();
  for (let i = 0; i < n.count; i++) { t.copy(A).lerp(B, THREE.MathUtils.smoothstep(n.getY(i), -3, 2)); col.push(t.r, t.g, t.b); }
  wall.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(wall);
  for (const [c, k, x, y, z, w, h, d] of boxes) { const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .03); pm.dispose(); return rt.texture;
}
