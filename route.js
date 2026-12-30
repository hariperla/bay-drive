// The route and the shape of the land. ground() reads the same grid the terrain mesh is made from, so nothing floats.
import * as THREE from 'three';
import { smoothstep, lerp, clamp } from './shared/kit.js';
import { PHONE } from './sky.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = [[52, 14, 0], [32, 14, 0], [15, 14, -16], [10, 14, -46], [10, 14, -84], [10, 14, -155], [10, 14, -226], [6, 13, -262], [-26, 12, -312], [-76, 10, -346], [-130, 9, -354], [-186, 9, -334], [-226, 9, -286], [-242, 10, -222], [-238, 11, -160], [-216, 12, -104], [-176, 14, -62], [-128, 17, -34], [-92, 19, 8], [-54, 19, 52], [-6, 17, 78], [44, 13, 84], [92, 8, 72], [128, 5.2, 62], [150, 5, 60]];
export const path = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'); path.arcLengthDivisions = 1200;
export const LEN = path.getLength();
export const N = 900, S = [...Array(N + 1)].map((_, i) => path.getPointAt(i / N));
const near = (x, z) => { let b = 0, d = 1e9; for (let i = 0; i <= N; i++) { const q = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (q < d) { d = q; b = i; } } return b / N * LEN; };
export const STOPS = { top: 9, rivian: near(4, -266), year2026: near(-62, -339), tools: near(-118, -354), lanes: near(-226, -286), patent: near(-240, -180), cat: near(-190, -72), own: near(-112, -20), skills: near(-60, 46), fun: near(12, 82), contact: near(128, 62) };
export function at(s, fwd = 0, right = 0, up = 0) { // a spot beside the road, in the car's own directions
  const u = clamp(s / LEN, 0, 1), p = path.getPointAt(u), t = path.getTangentAt(u), h = Math.atan2(-t.z, t.x); return { p: V(p.x + Math.cos(h) * fwd + Math.sin(h) * right, p.y + up, p.z - Math.sin(h) * fwd + Math.cos(h) * right), h, t };
}
export const LIGHT = 66, CROSS = 77, CONES = [166, 204], NARROW = innerWidth / innerHeight < .8;
export const lane = s => 2 - 4 * (smoothstep(s, 146, 163) - smoothstep(s, 207, 224)); // where in the road the car drives
export const X = at(CROSS);
export const BRIDGE = { x: 10, z0: -80, z1: -232, deck: 14, towers: [-112, -200], top: 47 };

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = fade(x - a), v = fade(y - b); return lerp(lerp(hash(a, b), hash(a + 1, b), u), lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v); };
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); const t = x * .8 - y * .6; y = (x * .6 + y * .8) * 2.03 + 5.3; x = t * 2.03 + 1.7; a *= .5; } return s; };
const ridge = (x, y, o) => { let s = 0, a = .5, w = 1; for (let i = 0; i < o; i++) { const n = (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2 * w; s += a * n; w = clamp(n * 1.6, 0, 1); const t = x * .8 - y * .6; y = (x * .6 + y * .8) * 2.03 + 5.3; x = t * 2.03 + 1.7; a *= .5; } return s; };

// how far a spot is from the road, and how high the road is there (the bridge deck doesn't count)
function road(x, z) { let d = 1e9, y = 0; for (let i = 0; i <= N; i += 3) { const p = S[i]; if (p.z < BRIDGE.z0 && p.z > BRIDGE.z1 && p.x > 0) continue; const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; y = p.y; } } if (x > 52 && x < 118 && z * z < d) { d = z * z; y = 14; } return [Math.sqrt(d), y]; }
// a shore: sea floor, a strip of beach, then an eroded bluff up to the land. k = 0 deep water .. 1 inland
function shore(n, k, x, z) { const g = ridge(x / 15, z / 15, 3), q = k + (fbm(x / 26, z / 26, 3) - .44) * .28 + (g - .3) * .10; if (q < .34) return lerp(-9, .7, smoothstep(q, -.05, .34)); const b = lerp(.7, 2.2, smoothstep(q, .34, .46)), c = smoothstep(q, .455, .56), step = c + Math.sin(c * 19) * .022; return lerp(b, n, step); }
function height(x, z) {
  const [d, y] = road(x, z), wild = smoothstep(d, 15, 52); let n = 4 + 15 * noise(x / 46 + 9, z / 46) + 6 * noise(x / 17, z / 17 + 4);
  n += wild * (ridge(x / 74 + 3, z / 74, 5) * 15 - 3.5) + (fbm(x / 9, z / 9, 4) - .47) * 2.6 * smoothstep(d, 11, 26);
  const bay = smoothstep(Math.hypot((x - 25) / 185, (z + 155) / 66), .90, 1.24); n = shore(n, bay, x, z);
  const c = 1 - smoothstep(Math.hypot((x + 60) / 1.15, z + 140), 212, 262); if (c < 1) n = Math.min(n, shore(n, c, x, z)); const e = 1 - smoothstep(x + z * .2, 116, 158); if (e < 1) n = Math.min(n, shore(n, e, x, z));
  n = lerp(n, Math.min(n, 12.6 + (n - 12.6) * .12), smoothstep(x, 30, 52) * smoothstep(z, -20, -6) * (1 - smoothstep(z, 58, 78))); // keep the low sun on the opening view
  let g = lerp(y - .16, n, smoothstep(d, 8, 30)); if (d < 8) g -= .02;
  const dx = x - X.p.x, dz = z - X.p.z, along = dx * Math.cos(X.h) - dz * Math.sin(X.h), across = dx * Math.sin(X.h) + dz * Math.cos(X.h);
  return Math.abs(across) < 85 ? lerp(X.p.y - .16, g, Math.max(smoothstep(Math.abs(along), 6, 17), smoothstep(Math.abs(across), 62, 85))) : g;
}
// level ground under each landmark, blended into the slope around it and kept off the road
export const PADS = {}; for (const [k, id, f, r, R] of [['tools', 'tools', 34, -18, 6], ['patent', 'patent', 40, -20, 11], ['cat', 'cat', 27, 19, 7], ['heap', 'cat', 36, 25, 6], ['own', 'own', 27, -17, 8], ['skills', 'skills', 30, 18, 12], ['fun', 'fun', 34, -20, 9], ['camera', 'fun', 36, 15, 4.5], ['contact', 'contact', 19, 9, 3]]) { const q = at(STOPS[id], f, r), [d, y] = road(q.p.x, q.p.z), raw = height(q.p.x, q.p.z); PADS[k] = { x: q.p.x, z: q.p.z, h: q.h, R, y: Math.max(3.4, clamp(raw, y - 1.2, y + 1)), d }; }
function level(x, z, g) { for (const k in PADS) { const p = PADS[k], d = Math.hypot(x - p.x, z - p.z); if (d < p.R + 10) g = lerp(g, p.y, (1 - smoothstep(d, p.R, p.R + 10)) * smoothstep(road(x, z)[0], 7, 11)); } return g; }
export const LAND = { x: -370, z: -450, size: 620, n: PHONE ? 310 : 496 };
const G = LAND.n + 1, cell = LAND.size / LAND.n, H = new Float32Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = LAND.x + i * cell, z = LAND.z + j * cell; H[j * G + i] = level(x, z, height(x, z)); }
LAND.H = H; LAND.G = G; LAND.cell = cell;
export function ground(x, z) { const u = clamp((x - LAND.x) / cell, 0, LAND.n - 1e-4), v = clamp((z - LAND.z) / cell, 0, LAND.n - 1e-4), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G + i, A = H[k], B = H[k + G], C = H[k + G + 1], D = H[k + 1]; return a + b < 1 ? A + a * (D - A) + b * (B - A) : C + (1 - a) * (B - C) + (1 - b) * (D - C); }
export const steep = (x, z) => Math.hypot(ground(x + 1.5, z) - ground(x - 1.5, z), ground(x, z + 1.5) - ground(x, z - 1.5)) / 3;
export const clear = (x, z, m) => { for (let i = 0; i <= N; i += 5) if ((S[i].x - x) ** 2 + (S[i].z - z) ** 2 < m * m) return false; return true; };
export { ridge, fbm };
