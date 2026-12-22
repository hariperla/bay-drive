// Shared page behaviour: renderer, draw loop, chapter flow, menu, 3D lettering.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import fredoka from './fredoka.js';
import { shown, card, modeSwitch, person } from './content.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const { clamp, lerp, smoothstep, smootherstep, degToRad: rad } = THREE.MathUtils;
export const $ = s => document.querySelector(s);
const still = location.search.includes('still');

export function renderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
export function sun(scene, dir, { color = '#fff1dc', power = 2.4, size = 9, map = 2048 } = {}) {
  const l = new THREE.DirectionalLight(color, power), d = new THREE.Vector3(...dir).normalize(); l.castShadow = true; l.shadow.mapSize.set(map, map);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 220 }); l.shadow.bias = -.0004; l.shadow.normalBias = .03; l.shadow.radius = 5;
  scene.add(l, l.target); l.follow = p => { l.target.position.copy(p); l.position.copy(p).addScaledVector(d, 100); }; l.follow(new THREE.Vector3()); return l;
}
// draws every frame while visible; lowers sharpness if the device can't keep up
export function loop(r, cam, scene, step) {
  let dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.75 : 2), last = 0, t = 0, slow = 0, n = 0;
  const size = () => { const w = innerWidth, h = r.domElement.clientHeight || innerHeight; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  addEventListener('resize', size); size();
  const draw = dt => { t += dt; step(dt, t); if (!window.__skip) r.render(scene, cam); };
  if (still) { window.__draw = dt => { draw(dt); }; window.__ready = 1; window.__info = r.info; return; }
  const tick = now => { requestAnimationFrame(tick); if (document.hidden) { last = now; return; } const ms = now - last; last = now; draw(Math.min(ms, 50) / 1000); if (++n > 40 && ms < 200) { slow = slow * .95 + ms * .05; if (slow > 27 && dpr > 1) { dpr = Math.max(1, dpr - .25); slow = 16; n = 0; size(); } } };
  requestAnimationFrame(tick);
}

export const side = id => ['rivian', 'lanes', 'cat', 'skills', 'contact'].includes(id) ? 'left' : 'right';
// ── chapters laid out down the page; read() says where the reader is ──
export function flow(main, { onMode, onLayout } = {}) {
  let mode = 'rolled', list = [], marks = [];
  const layout = () => { const vh = innerHeight; marks = [...document.querySelectorAll('[data-stop]')].map((el, i) => { const b = el.getBoundingClientRect(), top = b.top + scrollY; return i ? [top - vh * .55, Math.max(top - vh * .5, top + b.height - vh * .55)] : [0, vh * .12]; }); onLayout?.(marks); };
  const render = () => {
    list = shown(mode); main.querySelectorAll('section.ch').forEach(s => s.remove());
    main.insertAdjacentHTML('beforeend', list.map((c, i) => `<section class="ch ${side(c.id)}" id="${c.id}"><div class="card" data-stop tabindex="-1">${card(c, mode)}${c.id === 'rivian' ? modeSwitch : ''}</div></section>`).join(''));
    document.querySelectorAll('input[name=mode]').forEach(e => e.checked = e.value === mode);
    layout(); onMode?.(mode, list);
  };
  const setMode = m => { if (m === mode) return; mode = m; const el = $('#rivian .card'), before = el?.getBoundingClientRect().top; render(); if (before !== undefined && scrollY > 10) scrollBy({ top: $('#rivian .card').getBoundingClientRect().top - before, behavior: 'instant' }); };
  document.addEventListener('change', e => { if (e.target.name === 'mode') { const inCard = e.target.closest('.card'); setMode(e.target.value); if (inCard) $(`#rivian input[value=${mode}]`)?.focus({ preventScroll: true }); } });
  render(); addEventListener('resize', layout); new ResizeObserver(layout).observe(main); document.fonts?.ready.then(layout);
  const read = (y = scrollY) => { let i = 0; while (i < marks.length - 1 && y >= marks[i + 1][0]) i++; const [a, b] = marks[i]; if (y <= b || i === marks.length - 1) return { i, f: 0, hold: clamp((y - a) / (b - a || 1), 0, 1) }; return { i, f: clamp((y - b) / (marks[i + 1][0] - b), 0, 1), hold: 1 }; };
  const go = id => { const el = id === 'top' ? null : $('#' + id + ' .card'); scrollTo({ top: el ? el.getBoundingClientRect().top + scrollY - Math.max(innerHeight * .16, (innerHeight - el.offsetHeight) / 2) : 0, behavior: calm ? 'instant' : 'smooth' }); el?.focus({ preventScroll: true }); };
  return { read, go, layout, get mode() { return mode; }, get list() { return list; } };
}

// menu with every chapter
export function menu({ go, list, extra = '' }) {
  const d = document.createElement('dialog'); d.id = 'menu'; d.setAttribute('aria-label', 'Chapters'); document.body.append(d);
  const open = () => { d.innerHTML = `<button class="close" data-close>Close</button><nav>${[{ id: 'top', nav: 'Start' }, ...list()].map(c => `<button data-go="${c.id}">${c.nav}</button>`).join('')}</nav>${extra}<p class="small">${person.email}</p>`; d.querySelectorAll('input[name=mode]').forEach(e => e.name = 'mode'); d.showModal(); };
  $('#menuBtn').addEventListener('click', open);
  d.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { d.close(); go(g.dataset.go); } else if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  return d;
}

// ── 3D lettering ──
const font = new FontLoader().parse(fredoka);
export function word(text, size, { depth = .25, flat = false, center = true, curve = 5 } = {}) {
  const shapes = font.generateShapes(text, size);
  const g = flat ? new THREE.ShapeGeometry(shapes, curve) : new THREE.ExtrudeGeometry(shapes, { depth: size * depth, curveSegments: curve, bevelEnabled: true, bevelSize: size * .018, bevelThickness: size * .025, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(center ? -(b.min.x + b.max.x) / 2 : -b.min.x, 0, -(b.min.z + b.max.z) / 2); return g;
}
// merges tinted shapes into a single mesh
export class Tint {
  constructor() { this.g = []; }
  add(color, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const sc = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...sc)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(g); return this;
  }
  mesh(o = {}) { const m = new THREE.Mesh(mergeGeometries(this.g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, ...o })); m.castShadow = m.receiveShadow = true; this.g = []; return m; }
}
export const rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function label(lines, { w = 512, h = 256, bg = '#fff7f2', fg = '#2b2340', big = 120, small = 44 } = {}) { // text painted on a sign
  const c = document.createElement('canvas'), draw = () => { c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach(([t, y, k = small, wt = 600]) => { let s = k; do { x.font = `${wt} ${s}px Fredoka, sans-serif`; s -= 2; } while (x.measureText(t).width > w * .88 && s > 12); x.fillText(t, w / 2, y * h); }); };
  draw(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; document.fonts?.load('600 40px Fredoka').then(() => { draw(); t.needsUpdate = true; }); return t;
}
