// A weathered red suspension bridge: stepped towers, trussed deck, cables, railings, lamps and concrete piers.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tint, lerp } from './shared/kit.js';
import { V, BRIDGE } from './route.js';
import { shade } from './surfaces.js';

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Q = new THREE.Quaternion();
const beam = (t, a, b, w, c = '#fff') => { const d = b.clone().sub(a), L = d.length(), e = new THREE.Euler().setFromQuaternion(Q.setFromUnitVectors(V(0, 1, 0), d.normalize()), 'YXZ'), m = a.clone().lerp(b, .5); t.add(c, B(w, L, w), m.x, m.y, m.z, e.y, e.x, e.z); };
export const glowing = (color, power, o = {}) => new THREE.MeshStandardMaterial({ color: '#0c0a08', roughness: .5, emissive: color, emissiveIntensity: power, ...o });
export function bridge(scene, T) {
  const { x, z0, z1, deck, towers, top } = BRIDGE, R = new Tint(), C = new Tint(), W = '#ffffff', mid = (z0 + z1) / 2, len = z0 - z1;
  // deck: slab, raised walks, side trusses, cross beams and bracing below
  C.add('#c9c6c0', B(12.9, .5, len), x, deck - .42, mid); for (const s of [-1, 1]) C.add('#dedad2', B(1.15, .34, len), x + s * 5.85, deck + .02, mid);
  const P = 5.07, n = Math.round(len / P), lo = deck - 4.1, hi = deck - .55; for (const s of [-1, 1]) { const X = x + s * 6.45; R.add(W, B(.5, .62, len), X, hi, mid).add(W, B(.46, .5, len), X, lo, mid); for (let i = 0; i <= n; i++) { const z = z0 - i * P; R.add(W, B(.3, hi - lo, .3), X, (hi + lo) / 2, z).add(W, B(.42, .9, .9), X, hi - .3, z).add(W, B(.42, .8, .9), X, lo + .25, z); if (i < n) i % 2 ? beam(R, V(X, lo, z), V(X, hi, z - P), .26) : beam(R, V(X, hi, z), V(X, lo, z - P), .26); } }
  for (let i = 0; i <= n; i++) { const z = z0 - i * P; R.add(W, B(12.9, .7, .28), x, hi - .25, z).add(W, B(12.9, .3, .24), x, lo, z); if (i < n) { beam(R, V(x - 6.4, lo, z), V(x + 6.4, lo, z - P), .2); beam(R, V(x + 6.4, lo, z), V(x - 6.4, lo, z - P), .2); } }
  // railings
  for (const s of [-1, 1]) { const X = x + s * 6.42; R.add(W, B(.17, .12, len), X, deck + 1.32, mid).add(W, B(.09, .09, len), X, deck + .42, mid).add(W, B(.1, .1, len), X - s * 1.08, deck + .82, mid); for (let z = z0; z >= z1; z -= 2.53) R.add(W, B(.15, 1.15, .15), X, deck + .75, z).add(W, B(.09, .66, .09), X - s * 1.08, deck + .5, z); for (let z = z0; z >= z1; z -= .23) R.add(W, B(.035, .86, .035), X, deck + .87, z); }
  // towers: legs step in as they rise, with ribs down each face
  for (const z of towers) { for (const s of [-1, 1]) { const X = x + s * 7.5; [[-2, 13.2, 3.3, 4.4], [13.2, 25.4, 2.8, 3.8], [25.4, 36.4, 2.4, 3.2], [36.4, top, 2, 2.7]].forEach(([a, b, w, d]) => { const h = b - a, y = (a + b) / 2; R.add(W, B(w, h, d), X, y, z); for (const k of [-1, 0, 1]) { R.add(W, B(w * .2, h - .5, d + .34), X + k * w * .33, y, z).add(W, B(w + .3, h - .5, d * .18), X, y, z + k * d * .33); } R.add(W, B(w + .42, .5, d + .46), X, b - .25, z).add(W, B(w + .2, .3, d + .24), X, b - .8, z); }); R.add(W, B(1.5, 1.1, 3.6), X, top + .5, z).add(W, new THREE.CylinderGeometry(.75, .75, 1.3, 16), X, top + 1, z, 0, 0, Math.PI / 2); }
    for (const [y, h] of [[24.2, 3], [34.6, 2.7], [44.4, 2.7]]) { R.add(W, B(13, h, 1.7), x, y, z).add(W, B(13.2, .4, 2.3), x, y + h / 2, z).add(W, B(13.2, .4, 2.3), x, y - h / 2, z); for (let i = -6; i <= 6; i++) R.add(W, B(.42, h - .5, 2.05), x + i * .92, y, z); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) R.add(W, B(1.9 - i * .45, .42, 1.6), x + s * (5.6 + i * .2), y - h / 2 - .35 - i * .42, z); }
    for (const s of [-1, 1]) { beam(R, V(x - 6.2, 2, z + s * 1.2), V(x + 6.2, 9, z + s * 1.2), .75); beam(R, V(x + 6.2, 2, z + s * 1.2), V(x - 6.2, 9, z + s * 1.2), .75); } R.add(W, B(13, 1.2, 3), x, 9.4, z);
    // piers stand in the tide
    C.add('#b9b2a6', new RoundedBoxGeometry(25, 6, 11, 5, 2.6), x, -1.2, z).add('#cfc8bb', new RoundedBoxGeometry(22, 2.4, 8.6, 4, 1.1), x, 2.2, z); for (const s of [-1, 1]) C.add('#d8d2c6', B(5.2, 1.4, 6), x + s * 7.5, 3.7, z); }
  // ends of the bridge
  for (const [z, s] of [[z0 + 3.2, 1], [z1 - 3.2, -1]]) { C.add('#cbc4b7', B(15.4, 16, 7), x, deck - 8.6, z); for (const k of [-1, 1]) C.add('#d6d0c3', B(1.5, 5.4, 4.4), x + k * 7.5, deck + 1.9, z).add('#dcd6ca', B(1.8, .5, 4.8), x + k * 7.5, deck + 4.75, z).add('#cbc4b7', B(1.1, .7, 3.4), x + k * 7.5, deck + 5.3, z); }
  // main cables, clamps and hangers
  const cable = z => z > towers[0] ? lerp(top + 1.5, deck + 4.6, ((z - towers[0]) / (z0 + 4 - towers[0])) ** .94) : z < towers[1] ? lerp(top + 1.5, deck + 4.6, ((towers[1] - z) / (towers[1] - z1 + 4)) ** .94) : deck + 3.2 + (top + 1.5 - deck - 3.2) * ((z - (towers[0] + towers[1]) / 2) / ((towers[0] - towers[1]) / 2)) ** 2;
  for (const s of [-1, 1]) { const X = x + s * 7.5, pts = []; for (let z = z0 + 4; z >= z1 - 4; z -= 2) pts.push(V(X, cable(z), z)); R.add(W, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, .33, 10)); for (let z = z0 - 1; z >= z1; z -= 5.07) { const h = cable(z) - deck + .4; if (h < 1.6 || towers.some(t => Math.abs(t - z) < 2)) continue; for (const k of [-.16, .16]) R.add('#d8d0cc', new THREE.CylinderGeometry(.045, .045, h, 5), X, deck - .4 + h / 2, z + k); R.add(W, new THREE.CylinderGeometry(.42, .42, .55, 10), X, cable(z), z, 0, Math.PI / 2).add(W, B(1.2, .3, .5), x + s * 7, deck - .5, z); } }
  const red = shade({ s: T.paint }, `t=tri(sA,sB,W,N,3.1,.9);vec4 far=vec4(q3(W.xz*.11+W.y*.07),q3(vec2(W.x+W.z,W.y*.12)*1.4),0.,0.);t.c*=tint*(.70+.55*far.x);
    float run=smoothstep(.55,.8,far.y)*(1.-abs(N.y));t.c=mix(t.c,vec3(.165,.050,.022),run*.45);float low=smoothstep(9.,2.5,W.y);t.c=mix(t.c,vec3(.12,.05,.028),low*.55*q3(W.xz+W.y));t.r=mix(t.r,.9,low*.6);`);
  const grey = shade({ s: T.concrete }, `t=tri(sA,sB,W,N,3.6,.9);t.c*=tint*(.72+.5*q3(W.xz*.12+W.y*.1));float wet=smoothstep(2.9,1.9,W.y+q2(W.xz*.8)*.5);t.c=mix(t.c,vec3(.040,.043,.026)*(.6+q3(W.xz*2.+W.y*3.)),wet*.85);t.r=mix(t.r,.32,wet);`);
  const a = R.mesh(red), b = C.mesh(grey); for (const m of [a, b]) { m.layers.enable(2); scene.add(m); }
  // lamps
  const L = new Tint(), G = new Tint(); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = z0 - 9 - i * 22.4 - (s > 0 ? 11.2 : 0); if (z < z1 + 3) continue; const X = x + s * 6.35; L.add(W, new THREE.CylinderGeometry(.075, .13, 6.4, 10), X, deck + 3.4, z).add(W, B(.34, .5, .34), X, deck + .45, z); beam(L, V(X, deck + 6.5, z), V(X - s * 1.5, deck + 7, z), .1); L.add('#8a8a8a', B(.78, .16, .34), X - s * 1.75, deck + 7.02, z); G.add(W, B(.6, .05, .24), X - s * 1.75, deck + 6.92, z); }
  scene.add(L.mesh(red)); for (const z of towers) for (const s of [-1, 1]) G.add('#ff2a12', new THREE.SphereGeometry(.24, 12, 8), x + s * 7.5, top + 2.1, z);
  const lm = G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(16, 9.5, 4.6) })); lm.castShadow = false; scene.add(lm); return { red, grey };
}
