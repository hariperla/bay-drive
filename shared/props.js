// Landmarks shared by the designs. Each returns { o: group, tick(dt, t, visible) }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tint, lerp } from './kit.js';

export const C = { road: '#8d7fa6', edge: '#fff4ea', peach: '#ffb49a', coral: '#ff8a70', lav: '#c3b4ff', deepLav: '#9c89e6', mint: '#8edab8', leaf: '#5fb892', butter: '#ffd75e', pink: '#ffc4cf', cream: '#fff1e4', ink: '#4b3f66', heart: '#d8416f', win: '#8a79b8', wheel: '#8f7fb5' };
export const box = (w, h, d, r = .12) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const V = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4();

// a billboard with moving bars
export function dashboard() {
  const tick = [];
  const o = new THREE.Group(), W = new Tint(); W.add(C.ink, box(.8, 10, 15, .4), 0, 8.5, 0).add(C.cream, box(2, 4, 5, .3), .2, 2, 0); o.add(W.mesh()); const scr = new THREE.Mesh(box(.2, 9, 14, .2), new THREE.MeshStandardMaterial({ color: C.cream, emissive: '#fff1e4', emissiveIntensity: .35 })); scr.position.set(-.42, 8.5, 0); o.add(scr);
  const bars = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.24, 1, 1.15).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: [C.coral, C.lav, C.mint, C.butter][i % 4], roughness: .5 })); b.position.set(-.55, 4.9, -5.1 + i * 1.7); o.add(b); bars.push(b); } tick.push((dt, t) => bars.forEach((b, i) => b.scale.y = 3.4 + 2.6 * Math.sin(t * .9 + i * 1.3)));
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// continuously variable transmission: the belt climbs one pulley while it sinks into the other
export function cvt() {
  const tick = [];
  const o = new THREE.Group(); const spin = [], W = new Tint(); W.add(C.cream, box(30, 1.4, 11, .5), 0, .3, 0).add(C.ink, box(1.6, 9, 1.6), -7.5, 5, 0 - 4.6).add(C.ink, box(1.6, 9, 1.6), 7.5, 5, -4.6); o.add(W.mesh());
  const cone = (x, big, k) => { const g = new THREE.Group(), t = new Tint(); for (const s of [-1, 1]) t.add(k, new THREE.CylinderGeometry(s > 0 ? 1.2 : 6, s > 0 ? 6 : 1.2, 1.7, 48), 0, 0, s * 1.55, 0, Math.PI / 2 * 1, 0); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) t.add('#fff7f2', new THREE.CylinderGeometry(.34, .34, .3, 14), Math.cos(i * .785) * 4.4, Math.sin(i * .785) * 4.4, s * 2.45, 0, Math.PI / 2); t.add(C.ink, new THREE.CylinderGeometry(.9, .9, 8, 24), 0, 0, 0, 0, Math.PI / 2); g.add(t.mesh({ roughness: .35, metalness: .15 })); g.position.set(x, 8, 0); o.add(g); spin.push([g, big]); }; cone(-7.5, 1, C.lav); cone(7.5, -1, C.peach);
  // the belt climbs one pulley while it sinks into the other
  const n = 84, link = new THREE.InstancedMesh(box(.62, .62, 1.7, .12), new THREE.MeshStandardMaterial({ color: C.heart, roughness: .4 }), n); link.castShadow = true; link.frustumCulled = false; o.add(link); const Q = new THREE.Quaternion(), Z = V(0, 0, 1), one = V(1, 1, 1);
  tick.push((dt, t) => { const k = Math.sin(t * .5), r1 = 3.9 + k * 1.3, r2 = 3.9 - k * 1.3, d = 15, b = Math.asin((r1 - r2) / d), L = d * Math.cos(b), a1 = Math.PI + 2 * b, a2 = Math.PI - 2 * b, tot = r1 * a1 + r2 * a2 + 2 * L; spin[0][0].rotation.z -= dt * 2.2 / r1 * 3; spin[1][0].rotation.z -= dt * 2.2 / r2 * 3;
  for (let i = 0; i < n; i++) { let u = ((i / n * tot + t * 2.2 * 3) % tot), x, y, a; const up = Math.PI / 2 - b; if (u < L) { const px = -7.5 + r1 * Math.cos(up), py = r1 * Math.sin(up), qx = 7.5 + r2 * Math.cos(up), qy = r2 * Math.sin(up); x = lerp(px, qx, u / L); y = lerp(py, qy, u / L); a = Math.atan2(qy - py, qx - px); } else if ((u -= L) < r2 * a2) { const w = up - u / r2; x = 7.5 + r2 * Math.cos(w); y = r2 * Math.sin(w); a = w - Math.PI / 2; } else if ((u -= r2 * a2) < L) { const px = 7.5 + r2 * Math.cos(up), py = -r2 * Math.sin(up), qx = -7.5 + r1 * Math.cos(up), qy = -r1 * Math.sin(up); x = lerp(px, qx, u / L); y = lerp(py, qy, u / L); a = Math.atan2(qy - py, qx - px); } else { u -= L; const w = -up - u / r1; x = -7.5 + r1 * Math.cos(w); y = r1 * Math.sin(w); a = w - Math.PI / 2; } M.compose(V(x, y + 8, 0), Q.setFromAxisAngle(Z, a), one); link.setMatrixAt(i, M); } link.instanceMatrix.needsUpdate = true; });
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// a working digger
export function digger() {
  const tick = [];
  const o = new THREE.Group(), W = new Tint(); for (const z of [-1.9, 1.9]) { W.add(C.ink, box(7, 1.7, 1.3, .8), 0, .9, z); for (let i = 0; i < 5; i++) W.add(C.wheel, new THREE.CylinderGeometry(.5, .5, 1.4, 16), -2.4 + i * 1.2, .85, z, 0, Math.PI / 2); } o.add(W.mesh());
  const top = new THREE.Group(); top.position.y = 1.9; o.add(top); const H = new Tint(); H.add(C.butter, box(6, 2.2, 4.4, .4), -1, 1.4, 0).add(C.butter, box(2.3, 2.7, 1.8, .3), 1.5, 2.6, -1.3).add(C.win, box(2.35, 1.5, 1.5, .2), 1.55, 3, -1.3).add(C.ink, box(2.4, 1, 4.2, .3), -3.2, 1.2, 0); top.add(H.mesh({ roughness: .45 }));
  const seg = (parent, x, y, len, w) => { const g = new THREE.Group(); g.position.set(x, y, 0); const t = new Tint(); t.add(C.butter, box(len, w, .8, .3), len / 2, 0, 0).add(C.ink, new THREE.CylinderGeometry(w * .45, w * .45, 1, 16), 0, 0, 0, 0, Math.PI / 2); g.add(t.mesh({ roughness: .45 })); parent.add(g); return g; }; const boom = seg(top, 1.8, 2, 6.8, 1), stick = seg(boom, 6.6, 0, 4.4, .8), bk = new THREE.Group(); bk.position.set(4.3, 0, 0); stick.add(bk); bk.add(new Tint().add(C.ink, box(1.7, 1.5, 1.9, .35), .4, -.4, 0).mesh());
  tick.push((dt, t) => { const k = Math.sin(t * .8), q = Math.sin(t * .8 + 1.1); top.rotation.y = .5 * Math.sin(t * .4); boom.rotation.z = .62 + k * .16; stick.rotation.z = -1.55 + q * .35; bk.rotation.z = -.5 - k * .6; });
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// a garage with a robot arm
export function garage() {
  const tick = [];
  const o = new THREE.Group(), W = new Tint(); W.add(C.lav, box(9, 6.4, .5, .15), 0, 3.2, -5.5).add(C.lav, box(9, 6.4, .5, .15), 0, 3.2, 5.5).add(C.deepLav, box(.5, 6.4, 11, .15), 4.3, 3.2, 0).add(C.heart, box(10.4, .7, 12.4, .3), 0, 6.6, 0).add(C.cream, box(9, .3, 11, .1), 0, .1, 0).add(C.cream, box(.5, 1.5, 11, .15), -4.3, 5.7, 0).add(C.butter, box(1.6, .2, 7, .08), 3, 2.1, 0); for (const z of [-3, 3]) W.add(C.ink, box(1.2, 2, .2), 3, 1.1, z); for (let i = 0; i < 5; i++) W.add([C.coral, C.mint, C.butter, C.peach, C.pink][i], box(.6, .8 + (i % 3) * .3, .8, .1), 3.2, 2.6 + (i % 3) * .1, -2.6 + i * 1.3); W.add(C.ink, box(.15, 1.8, 3, .08), 3.9, 4.4, 0); o.add(W.mesh()); const s = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshBasicMaterial({ color: '#c8f5df' })); s.rotation.y = -Math.PI / 2; s.position.set(3.8, 4.4, 0); o.add(s);
  const arm = new THREE.Group(), a2 = new THREE.Group(); arm.position.set(-1, .3, -2.6); a2.position.y = 2.2; arm.add(new Tint().add(C.coral, new THREE.CylinderGeometry(.6, .8, .5, 20), 0, .2, 0).add(C.coral, box(.45, 2.3, .45), 0, 1.2, 0).mesh(), a2); a2.add(new Tint().add(C.coral, box(.4, 2, .4), 0, .9, 0).add(C.ink, new THREE.SphereGeometry(.34, 14, 10), 0, 0, 0).add(C.ink, box(.5, .3, .7), 0, 2, 0).mesh()); o.add(arm); tick.push((dt, t) => { arm.rotation.y = Math.sin(t * .7) * 1.1; a2.rotation.z = -1.3 + Math.sin(t * 1.4) * .35; });
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// a campus clock tower
export function tower() {
  const tick = [];
  const o = new THREE.Group(), W = new Tint(); W.add(C.peach, box(4, 17, 4, .2), 0, 8.5, 0).add(C.cream, box(4.6, .8, 4.6, .15), 0, 13, 0).add(C.cream, box(4.6, .8, 4.6, .15), 0, 17, 0).add(C.heart, new THREE.ConeGeometry(3.3, 5, 4), 0, 19.8, 0, Math.PI / 4).add('#fff', new THREE.CylinderGeometry(1.5, 1.5, .2, 32), -2.05, 15, 0, 0, 0, Math.PI / 2).add(C.ink, box(.1, 1.1, .16), -2.2, 15.4, 0).add(C.ink, box(.1, .16, .9), -2.2, 15, .35).add(C.peach, box(4, 7, 16, .2), 1, 3.5, 9).add(C.heart, box(5, .7, 17, .2), 1, 7.2, 9); for (let i = 0; i < 5; i++) W.add(C.win, box(.2, 3, 1.4), -1.05, 3.6, 4 + i * 2.8); o.add(W.mesh());
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// a drive-in screen counting down
export function movie() {
  document.fonts?.load('600 190px Fredoka', '123');
  const tick = [];
  const o = new THREE.Group(), W = new Tint(); W.add(C.ink, box(.8, 10, 17, .3), 0, 8, 0).add(C.heart, box(1.4, 1, 18, .3), 0, 13.4, 0); for (const z of [-6, 6]) W.add(C.ink, box(.8, 5, .8), .3, 1.5, z); o.add(W.mesh()); const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 8.6), new THREE.MeshBasicMaterial({ map: tx })); s.rotation.y = -Math.PI / 2; s.position.set(-.5, 8, 0); o.add(s); let acc = 1;
  tick.push((dt, t, near) => { acc += dt; if (acc < .06 || !near()) return; acc = 0; const n = 3 - Math.floor(t % 3), a = (t % 1) * Math.PI * 2; x.fillStyle = '#fff1c2'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#ffd3a8'; x.beginPath(); x.moveTo(320, 180); x.arc(320, 180, 420, -Math.PI / 2, -Math.PI / 2 + a); x.fill(); x.strokeStyle = '#2b2340'; x.lineWidth = 5; for (const r of [120, 145]) { x.beginPath(); x.arc(320, 180, r, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(0, 180); x.lineTo(640, 180); x.moveTo(320, 0); x.lineTo(320, 360); x.stroke(); x.fillStyle = C.count || '#c2185b'; x.font = '600 190px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 320, 192); tx.needsUpdate = true; });
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}

// a giant camera
export function camera() {
  const tick = [];
  const o = new THREE.Group(), K = new Tint(); K.add(C.lav, box(3.6, 5.4, 9, .7), 0, 3.2, 0).add(C.cream, box(3.7, 1.7, 9.05, .5), 0, 5.4, 0).add(C.ink, new THREE.CylinderGeometry(2.3, 2.3, 1.8, 40), -2.2, 3, 0, 0, 0, Math.PI / 2).add(C.butter, new THREE.TorusGeometry(2.2, .18, 10, 48), -3.1, 3, 0, Math.PI / 2).add('#b8d9ff', new THREE.SphereGeometry(1.75, 30, 18), -2.35, 3, 0).add(C.cream, box(2, 1.2, 2.6, .3), 0, 6.6, 0).add(C.heart, new THREE.CylinderGeometry(.5, .5, .5, 20), 0, 6.3, -3.2); o.add(K.mesh({ roughness: .35 }));
  return { o, tick: (dt, t, near = () => true) => tick.forEach(f => f(dt, t, near)) };
}
