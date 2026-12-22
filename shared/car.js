// The car: an original electric adventure vehicle. Curved panels come from car-mesh.js; wheels,
// cabin, battery platform and roof rack are built here. Metres; x forward, y up, z to the car's right.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parts, data, scale } from './car-mesh.js';

export const PAINTS = [
  { id: 'mint', name: 'Mint', hex: '#8fd9b8' }, { id: 'butter', name: 'Butter', hex: '#ffd65c' },
  { id: 'peach', name: 'Peach', hex: '#ff9f80' }, { id: 'lavender', name: 'Lavender', hex: '#b3a2fb' },
  { id: 'heart', name: 'Heart', hex: '#c2185b' }, { id: 'pearl', name: 'Pearl', hex: '#f6efe8' },
];
export const AXLE = 1.5, RADIUS = .42, TRACK = .84;

const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer;
const geos = {};
function panel(name) {
  if (geos[name]) return geos[name];
  const p = parts[name], g = new THREE.BufferGeometry();
  const q = new Int16Array(raw, p.p, p.v * 3), pos = new Float32Array(p.v * 3);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] / 32767 * scale;
  const n4 = new Int8Array(raw, p.n, p.v * 4), nor = new Float32Array(p.v * 3);
  for (let i = 0; i < p.v; i++) for (let a = 0; a < 3; a++) nor[i * 3 + a] = n4[i * 4 + a] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, p.x, p.i), 1));
  return geos[name] = g;
}
const mirrored = g => { const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, x = Array.from(g.index.array); for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; m.setIndex(x); return m; };

// collects simple shapes per material, then merges each set into one mesh
export class Bag {
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(mat, w, h, d, r, ...at) { return this.add(mat, new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > .5 ? 3 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), ...at); }
  cyl(mat, r, h, ...at) { return this.add(mat, new THREE.CylinderGeometry(r, r, h, 28), ...at); }
  build(parent = new THREE.Group(), shadow = true) { for (const [mat, gs] of this.m) { const o = new THREE.Mesh(mergeGeometries(gs), mat); o.castShadow = o.receiveShadow = shadow; parent.add(o); } return parent; }
}

export function createCar({ paint = '#8fd9b8', cargo = true } = {}) {
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...o });
  const mat = {
    paint: new THREE.MeshPhysicalMaterial({ color: paint, roughness: .34, metalness: .12, clearcoat: 1, clearcoatRoughness: .05 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#2a2745', roughness: .04, metalness: .1, transparent: true, opacity: .68, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }),
    dark: S('#3a3550', { roughness: .72 }), black: S('#26223a', { roughness: .85 }), tyre: S('#2f2b40', { roughness: .92 }),
    gloss: S('#2b2742', { roughness: .22 }),
    metal: S('#cfcbe0', { roughness: .28, metalness: .85 }), white: S('#fffaf5', { roughness: .5 }),
    seat: S('#f3e3d3', { roughness: .8 }), wood: S('#c98d63', { roughness: .7 }),
    front: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.5, roughness: .3 }),
    rear: new THREE.MeshStandardMaterial({ color: '#e5484d', emissive: '#e5304a', emissiveIntensity: .9, roughness: .3 }),
    screen: new THREE.MeshStandardMaterial({ color: '#c9bcff', emissive: '#a994ff', emissiveIntensity: .8, roughness: .3 }),
    cell: S('#9fe3c4', { roughness: .4 }), cell2: S('#ffe07a', { roughness: .4 }), copper: S('#ff9f1c', { roughness: .35, metalness: .4 }),
    pack: S('#efeaf8', { roughness: .4, metalness: .3 }), peach: S('#ffb49a'), lav: S('#c9bcff'),
  };
  const car = new THREE.Group(), body = new THREE.Group(), base = new THREE.Group(); car.add(base, body);
  const mesh = (name, m, parent, geo = panel(name)) => { const o = new THREE.Mesh(geo, m); o.castShadow = m !== mat.glass; o.receiveShadow = m !== mat.glass; if (m === mat.glass) o.renderOrder = 3; parent.add(o); return o; };
  // a panel that turns about a hinge: contents keep car coordinates
  const hinge = (x, y, z) => { const g = new THREE.Group(), i = new THREE.Group(); g.position.set(x, y, z); i.position.set(-x, -y, -z); g.add(i); g.home = g.position.clone(); body.add(g); return [g, i]; };

  const shell = new THREE.Group(); body.add(shell);
  mesh('shell', mat.paint, shell); mesh('cladding', mat.dark, shell); mesh('grille', mat.black, shell); mesh('trimS', mat.gloss, shell);
  mesh('lampFront', mat.front, shell); mesh('gShield', mat.glass, shell); mesh('gQuarter', mat.glass, shell);
  const roof = new THREE.Group(); body.add(roof); mesh('gRoof', mat.glass, roof);
  const lampR = mesh('lampRear', mat.rear, shell);

  const [hood, hoodI] = hinge(1.2, 1.24, 0); mesh('hood', mat.paint, hoodI);
  const [gate, gateI] = hinge(-2.02, 1.8, 0); mesh('gate', mat.paint, gateI); mesh('gGate', mat.glass, gateI);
  new Bag().box(mat.dark, .02, .1, .46, .01, -2.352, .88, 0).build(gateI);
  const doors = {};
  for (const s of [1, -1]) for (const [k, hx, win] of [['doorF', .92, 'gDoorF'], ['doorR', -.1, 'gDoorR']]) {
    const [g, i] = hinge(hx, 1, s * .97); g.side = s; doors[k + (s > 0 ? 'R' : 'L')] = g;
    mesh(k, mat.paint, i, s > 0 ? panel(k) : mirrored(panel(k))); mesh(win, mat.glass, i, s > 0 ? panel(win) : mirrored(panel(win)));
    const tr = k === 'doorF' ? 'trimF' : 'trimR'; mesh(tr, mat.gloss, i, s > 0 ? panel(tr) : mirrored(panel(tr)));
    const b = new Bag(), front = k === 'doorF';
    b.box(mat.dark, .2, .034, .026, .013, front ? .08 : -.88, 1.125, s * .985);          // handle
    if (front) { b.box(mat.dark, .09, .05, .16, .02, .77, 1.27, s * .98); b.box(mat.paint, .13, .17, .2, .05, .745, 1.34, s * 1.09); b.box(mat.metal, .012, .13, .155, .006, .677, 1.34, s * 1.09); }
    b.box(mat.seat, .55, .1, .05, .02, front ? .4 : -.52, 1.0, s * .895);
    b.build(i);
  }

  // cabin
  const cabin = new THREE.Group(); body.add(cabin); mesh('tub', mat.black, cabin);
  const c = new Bag();
  c.box(mat.seat, 2.9, .04, 1.5, .02, -.6, .735, 0);
  for (const z of [.4, -.4]) for (const x of [.05, -.95]) { c.box(mat.seat, .52, .16, .52, .07, x, .87, z).box(mat.seat, .16, .62, .5, .07, x - .3, 1.18, z, 0, 0, .18).box(mat.wood, .03, .4, .3, .01, x - .39, 1.2, z, 0, 0, .18).box(mat.seat, .1, .17, .28, .045, x - .38, 1.55, z, 0, 0, .1); }
  c.box(mat.seat, .34, .16, 1.62, .07, .92, 1.13, 0).box(mat.wood, .02, .07, 1.5, .01, .745, 1.12, 0).box(mat.dark, .025, .24, .44, .012, .7, 1.27, .02, 0, 0, -.12).box(mat.screen, .012, .21, .41, .005, .684, 1.268, .02, 0, 0, -.12);
  c.box(mat.wood, .7, .12, .2, .04, .1, .92, 0);
  c.add(mat.dark, new THREE.TorusGeometry(.165, .018, 10, 36), .52, 1.2, -.4, 0, Math.PI / 2, 0).cyl(mat.dark, .03, .2, .61, 1.19, -.4, 0, 0, Math.PI / 2).box(mat.dark, .02, .05, .3, .01, .525, 1.2, -.4);
  c.box(mat.dark, .62, .28, 1.2, .06, 1.72, .93, 0);
  const well = new THREE.CylinderGeometry(.535, .535, .42, 30, 1, true, -Math.PI / 2, Math.PI); mat.well = S('#26223a', { roughness: .95, side: THREE.DoubleSide });
  for (const x of [AXLE, -AXLE]) for (const z of [.71, -.71]) { const w = new THREE.Mesh(well, mat.well); w.rotation.set(-Math.PI / 2, 0, 0); w.position.set(x, .41, z); cabin.add(w); }
  c.build(cabin);

  // battery platform
  const pack = new THREE.Group(); base.add(pack);
  const p = new Bag(); p.box(mat.pack, 1.86, .05, 1.42, .025, 0, .45, 0);
  for (const z of [.7, -.7]) p.box(mat.pack, 1.86, .15, .05, .02, 0, .5, z); for (const x of [.91, -.91]) p.box(mat.pack, .05, .15, 1.42, .02, x, .5, 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) p.box((i + j) % 2 ? mat.cell : mat.cell2, .27, .09, .3, .025, -.725 + i * .29, .525, -.49 + j * .327);
  p.build(pack);
  const lid = new Bag().box(mat.pack, 1.86, .03, 1.42, .014, 0, .59, 0).box(mat.lav, 1.3, .012, .1, .005, 0, .607, .3).box(mat.lav, 1.3, .012, .1, .005, 0, .607, -.3).build(); pack.add(lid);
  const drives = [];
  for (const s of [1, -1]) {
    const g = new THREE.Group(); base.add(g); g.home = s * AXLE; g.position.x = s * AXLE; drives.push(g);
    const b = new Bag();
    for (const z of [.2, -.2]) b.cyl(mat.metal, .15, .26, 0, .44, z, Math.PI / 2).cyl(mat.copper, .156, .08, 0, .44, z, Math.PI / 2).cyl(mat.dark, .04, .5, 0, .43, z * 2.2, Math.PI / 2);
    b.box(mat.pack, .3, .2, .14, .05, 0, .47, 0).box(mat.dark, .1, .08, 1.0, .03, .2, .4, 0).box(mat.dark, .1, .08, 1.0, .03, -.2, .4, 0);
    for (const z of [.5, -.5]) { b.cyl(mat.dark, .035, .34, .1, .62, z, z > 0 ? -.2 : .2); b.add(mat.copper, new THREE.TorusGeometry(.055, .013, 8, 20), .1, .6, z, Math.PI / 2).add(mat.copper, new THREE.TorusGeometry(.055, .013, 8, 20), .1, .66, z, Math.PI / 2).add(mat.copper, new THREE.TorusGeometry(.055, .013, 8, 20), .1, .54, z, Math.PI / 2); }
    b.build(g);
  }

  // wheels
  const wb = new Bag(), prof = [[.26, -.115], [.33, -.135], [.39, -.13], [.413, -.1], [.413, .1], [.39, .13], [.33, .135], [.26, .115]].map(([x, y]) => new THREE.Vector2(x, y));
  wb.add(mat.tyre, new THREE.LatheGeometry(prof, 64), 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 34; i++) for (const k of [-1, 0, 1]) { const a = (i + (k ? .5 : 0)) / 34 * Math.PI * 2; wb.add(mat.tyre, new THREE.BoxGeometry(.045, .022, k ? .075 : .07), Math.cos(a) * .414, Math.sin(a) * .414, k * .085, 0, 0, a + Math.PI / 2); }
  wb.add(mat.metal, new THREE.TorusGeometry(.262, .014, 12, 64), 0, 0, .118).add(mat.dark, new THREE.LatheGeometry([[.03, 0], [.2, -.012], [.262, .03], [.262, .12]].map(v => new THREE.Vector2(...v)), 48), 0, 0, .02, Math.PI / 2);
  const sp = new THREE.Shape(); sp.moveTo(-.03, .05); sp.lineTo(-.062, .245); sp.quadraticCurveTo(0, .262, .062, .245); sp.lineTo(.03, .05); sp.closePath();
  const spoke = new THREE.ExtrudeGeometry(sp, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 });
  for (let i = 0; i < 6; i++) wb.add(mat.white, spoke, 0, 0, .062, 0, 0, i * Math.PI / 3);
  wb.cyl(mat.white, .07, .05, 0, 0, .085, Math.PI / 2).cyl(mat.peach, .036, .06, 0, 0, .087, Math.PI / 2).cyl(mat.metal, .2, .015, 0, 0, .0, Math.PI / 2);
  const proto = wb.build(), wheels = [];
  for (const x of [AXLE, -AXLE]) for (const z of [1, -1]) {
    const steer = new THREE.Group(), spin = new THREE.Group(), w = proto.clone(); if (z < 0) w.rotation.y = Math.PI;
    spin.add(w); steer.add(spin); steer.position.set(x, RADIUS, z * TRACK); steer.home = steer.position.clone(); steer.spin = spin; steer.front = x > 0; steer.s = z; base.add(steer); wheels.push(steer);
  }

  // roof rack
  const rack = new THREE.Group(); body.add(rack);
  const r = new Bag(); for (const z of [.69, -.69]) { r.box(mat.dark, 2.0, .035, .04, .015, -.78, 1.945, z); for (const x of [.12, -.75, -1.65]) r.box(mat.dark, .09, .09, .035, .012, x, 1.895, z); }
  for (const x of [.05, -.5, -1.05, -1.6]) r.box(mat.dark, .06, .025, 1.4, .012, x, 1.955, 0);
  if (cargo) { r.box(mat.white, .82, .24, .62, .07, -1.2, 2.09, .3).box(mat.dark, .84, .02, .64, .01, -1.2, 2.1, .3).cyl(mat.peach, .11, .78, -1.2, 2.08, -.22, 0, 0, Math.PI / 2).cyl(mat.dark, .114, .03, -.98, 2.08, -.22, 0, 0, Math.PI / 2).cyl(mat.dark, .114, .03, -1.42, 2.08, -.22, 0, 0, Math.PI / 2).box(mat.wood, .7, .035, .32, .015, -1.2, 1.985, -.22); }
  r.build(rack);

  const setOpen = (o = {}) => { // 0 closed, 1 open
    for (const [k, g] of Object.entries(doors)) g.rotation.y = g.side * (o.doors || 0) * (k.startsWith('doorF') ? 1.05 : .95);
    hood.rotation.z = (o.hood || 0) * .95; gate.rotation.z = -(o.gate || 0) * 1.35;
  };
  const setLift = t => { // 0 whole, 1 fully separated, bottom to top
    const e = (a, b) => THREE.MathUtils.smootherstep(t, a, b);
    shell.position.y = e(0, .8) * 1.55; cabin.position.y = e(.1, .8) * .75; roof.position.y = e(.2, 1) * 2.05; rack.position.y = e(.25, 1) * 2.4;
    hood.position.set(hood.home.x + e(.2, 1) * .35, hood.home.y + e(.15, .95) * 2.0, 0); gate.position.set(gate.home.x - e(.15, .95) * .75, gate.home.y + e(0, .8) * 1.4, 0);
    for (const g of Object.values(doors)) g.position.set(g.home.x, g.home.y + e(0, .8) * 1.2, g.home.z + g.side * e(.1, .9) * .8);
    lid.position.y = e(.3, 1) * .32; drives.forEach(g => g.position.x = g.home + Math.sign(g.home) * e(.2, .9) * .28);
    wheels.forEach(w => { w.position.z = w.home.z + w.s * e(.15, .9) * .5; w.position.x = w.home.x + Math.sign(w.home.x) * e(.2, .9) * .28; });
  };
  const roll = d => wheels.forEach(w => { w.spin.rotation.z -= d / RADIUS; });
  const steer = a => wheels.forEach(w => { if (w.front) w.rotation.y = a; });
  return { group: car, body, base, shell, cabin, roof, rack, hood, gate, doors, wheels, pack, lid, drives, lampR, mat, setOpen, setLift, roll, steer };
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
