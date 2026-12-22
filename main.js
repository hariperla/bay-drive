import * as THREE from 'three';
import { createCar, studioLight } from './shared/car.js';
import { $, side as sideOf, renderer, sun, loop, flow, menu, clamp, lerp, smootherstep, smoothstep, rad, calm } from './shared/kit.js';
import { autopilot } from './auto.js';
import { modeSwitch } from './shared/content.js';

const PAINTS = [{ name: 'Forest green', hex: '#2c6048' }, { name: 'Adventure yellow', hex: '#ffb100' }, { name: 'Redwood', hex: '#b04a30' }, { name: 'Sage', hex: '#9cc3a0' }, { name: 'Cream', hex: '#fff4e0' }];
history.scrollRestoration = 'manual'; scrollTo(0, 0); $('#hint').textContent = calm ? 'Scroll to drive' : 'Sit back. It drives itself.';
let view, auto; const page = flow($('main'), { onMode: () => view?.(), onLayout: () => auto?.replan() });
let r; try { r = renderer($('#scene')); } catch { document.body.className = 'nogl'; }
const paints = `<div class="paints"><span>Car color</span>${PAINTS.map(p => `<button data-paint="${p.hex}" aria-label="${p.name}" aria-pressed="${p.hex === '#2c6048'}" style="--c:${p.hex}"></button>`).join('')}</div>`;
let car; const dlg = menu({ go: page.go, list: () => page.list, extra: modeSwitch + paints });
dlg.addEventListener('change', () => { dlg.querySelectorAll('[data-go]').length; const nav = dlg.querySelector('nav'); nav.innerHTML = [{ id: 'top', nav: 'Start' }, ...page.list].map(c => `<button data-go="${c.id}">${c.nav}</button>`).join(''); });
let hex = '#2c6048'; const setPaint = h => { hex = h; car?.mat.paint.color.set(h); };
dlg.addEventListener('click', e => { const b = e.target.closest('[data-paint]'); if (b) { setPaint(b.dataset.paint); dlg.querySelectorAll('[data-paint]').forEach(x => x.setAttribute('aria-pressed', x === b)); } });

if (r) {
  const { build, at, STOPS, ground, lane, LIGHT } = await import('./world.js');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .3, 1400);
  scene.fog = new THREE.Fog('#eef0d8', 140, 640);
  scene.environment = studioLight(r, { room: '#fdf6e2', floor: '#b9cbb6', boxes: [['#ffffff', 7, 0, 7, 0, 9, .1, 4], ['#ffd9b0', 9, 9, 3, 2, .1, 3, 9], ['#dff2ff', 4, -8, 3, -3, .1, 4, 8]] }); scene.environmentIntensity = .62;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(vec3(1.,.90,.68),vec3(1.,.95,.82),smoothstep(-.02,.12,h));c=mix(c,vec3(.89,.95,.90),smoothstep(.1,.32,h));c=mix(c,vec3(.68,.87,.93),smoothstep(.3,.85,h));float s=dot(n,normalize(vec3(.93,.13,.28)));c=mix(c,vec3(1.,.92,.62),smoothstep(.9,1.,s)*.75);c=mix(c,vec3(1.,.985,.88),smoothstep(.9925,.9935,s));gl_FragColor=vec4(c,1.);}` })); scene.add(sky);
  const light = sun(scene, [.55, .8, .5], { color: '#ffe6c8', power: 2.7, size: innerWidth < 700 ? 34 : 46 });
  const world = build(scene, sky); car = createCar({ paint: hex }); scene.add(car.group); const mover = car.group; mover.rotation.order = 'YZX';
  view = () => world.signs.visible = page.mode === 'separate'; view();

  // camera shots around the car: a = angle from the nose (positive = right), r distance, h height, f = look ahead, up = look height
  const SHOT = { top: { a: -72, r: 13.5, h: 2.4, f: .8, up: 3.5, v: 44 }, rivian: { a: -148, r: 12, h: 3.4, f: 9, up: 2.6, v: 44 }, year2026: { a: 172, r: 12, h: 4.2, f: 12, up: 3.6, v: 48 }, tools: { a: 152, r: 12, h: 2.8, f: 12, up: 4.6, v: 48 }, lanes: { a: -158, r: 11, h: 3.8, f: 10, up: 2.6, v: 44 }, patent: { a: 146, r: 13, h: 2.6, f: 10, up: 4.6, v: 48 }, cat: { a: -150, r: 12, h: 3, f: 10, up: 3, v: 46 }, own: { a: 150, r: 12, h: 3, f: 9, up: 2.8, v: 46 }, skills: { a: -158, r: 13, h: 2.4, f: 14, up: 7.2, v: 52 }, fun: { a: 158, r: 13, h: 3, f: 14, up: 4.8, v: 50 }, contact: { a: 214, r: 11, h: 2.6, f: 5, up: 2.4, v: 44 } };
  const CHASE = [{ a: -176, r: 11, h: 3.6, f: 12, up: 1.6, v: 56 }, { a: 190, r: 10, h: 2.6, f: 12, up: 2, v: 58 }, { a: 168, r: 12, h: 5, f: 14, up: .6, v: 54 }];
  const CROSSING = { a: -177, r: 10.5, h: 4.6, f: 15, up: 1.2, v: 56 };
  const mix = (A, B, k) => { const o = {}; for (const q in A) o[q] = q === 'a' ? A.a + ((((B.a - A.a) % 360) + 540) % 360 - 180) * k : lerp(A[q], B[q], k); return o; };
  let Y = scrollY, pos = STOPS.top, first = true, vel = 0, vx = 0, vy = 0; const look = new THREE.Vector3(), eye = new THREE.Vector3(), prev = new THREE.Vector3();
  const roll = u => { u = clamp(u, 0, 1); const a = .16, v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) ** 2 / (2 * a) : v * (u - a / 2); }; // set off, cruise, brake
  const chip = $('#p2p'), say = $('#p2p span'), touch = matchMedia('(pointer:coarse)').matches;
  // opening flight: high over the bay while the route draws, then down to the car; I = seconds into it
  const FLY = 6.2, HIGH = new THREE.Vector3(), OVER = new THREE.Vector3(), LOW = new THREE.Vector3(), test = new URLSearchParams(location.search); let I = calm || test.has('still') ? FLY : 0, live = false, frames = 0; auto = autopilot();
  const fly = (dt, t) => { world.cloud.visible = I >= 5; if (I >= FLY) { world.route(1, 0, t); document.body.classList.add('landed'); return; } if (live) I += dt * (scrollY > 30 ? 5 : 1); const tall = innerHeight > innerWidth, k = smootherstep(I, 2.9, FLY), j = 1 - k, a = -.5 + I * .075, R = tall ? 330 : 300; world.route(smoothstep(I, .5, 3.1), 1 - smoothstep(I, 4.6, 5.6), t);
    LOW.copy(eye); HIGH.set(-50 + Math.sin(-a) * R, tall ? 430 : 270, -130 + Math.cos(a) * R); OVER.set(56, 96, 66); eye.set(0, 0, 0).addScaledVector(HIGH, j * j).addScaledVector(OVER, 2 * j * k).addScaledVector(LOW, k * k); HIGH.set(-50, 0, tall ? -170 : -110); look.lerp(HIGH, 1 - smootherstep(I, 2.7, 5)); cam.position.copy(eye); cam.fov = lerp(tall ? 58 : 50, cam.fov, k); cam.lookAt(look); scene.fog.near = lerp(700, 140, k); scene.fog.far = lerp(2200, 640, k); if (I >= FLY && auto.state === 'off') auto.start(); };
  const near = id => Math.abs(STOPS[id] - pos) < 110;
  loop(r, cam, scene, (dt, t) => {
    auto.step(dt);
    Y = first || calm ? scrollY : lerp(Y, scrollY, 1 - Math.exp(-dt * (touch ? 3.6 : 5))); const { i, f, hold } = page.read(Y), ids = ['top', ...page.list.map(c => c.id)], A = ids[i], B = ids[Math.min(i + 1, ids.length - 1)];
    const p2p = i === 0, e = smoothstep(f, .03, .97), s = !p2p ? lerp(STOPS[A], STOPS[B], e) : f < .24 ? lerp(STOPS.top, LIGHT - 4.6, smoothstep(f, .02, .22)) : lerp(LIGHT - 4.6, STOPS[B], roll((f - .33) / .65)), ds = first ? 0 : s - pos; pos = s; vel = lerp(vel, ds / Math.max(dt, .001), .2);
    // car on the road
    const q = at(s), q2 = at(s + 4); let turn = q2.h - q.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const side = at(s, 0, lane(s)).p, slide = Math.atan(lane(s + 1.5) - lane(s - 1.5)) / 3 * 1.15; mover.position.copy(side); mover.rotation.set(0, q.h - slide, Math.asin(clamp(q.t.y, -1, 1)));
    car.roll(ds); car.steer(clamp(turn * 1.1 - slide * .8, -.5, .5)); const bob = calm ? 0 : Math.sin(t * 9) * .004 * Math.min(1, Math.abs(vel) / 10); car.body.position.y = bob; car.body.rotation.x = clamp(-turn * vel * .0025, -.05, .05); car.body.rotation.z = clamp(vel * .0006, -.02, .02);
    // camera
    const tall = innerHeight > innerWidth, pick = id => { const o = { ...SHOT[id] }; if (tall && id === 'top') o.f = -.1; else if (tall) o.a = 180 + ((o.a + 720) % 360 - 180) * .45; return o; }; const a = pick(A), b = pick(B), c = p2p ? CROSSING : CHASE[i % 3], k = f < .5 ? smootherstep(f, .0, p2p ? .13 : .34) : smootherstep(f, p2p ? .84 : .62, 1); const shot = f < .5 ? mix(a, c, k) : mix(c, b, k); if (!calm) shot.a += Math.sin(t * .22) * 2.2; if (tall) { shot.r *= 1.38; shot.v += 6; }
    const an = -rad(shot.a), h = q.h; eye.set(Math.cos(h + an) * shot.r, shot.h, -Math.sin(h + an) * shot.r).add(side); eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 1.1, 2.4); look.set(Math.cos(h) * shot.f, shot.up, -Math.sin(h) * shot.f).add(side); cam.position.copy(eye); cam.lookAt(look); cam.fov = shot.v; fly(dt, t);
    // leave room for the text
    const card = f < .5 ? 1 - smoothstep(f, 0, .3) : smoothstep(f, .7, 1), idx = f < .5 ? i : i + 1, dir = idx === 0 ? 0 : sideOf(ids[Math.min(idx, ids.length - 1)]) === 'left' ? 1 : -1, W = innerWidth, H = r.domElement.clientHeight; const wantX = tall ? 0 : dir * card * -.13, wantY = tall ? card * (idx ? .27 : -.1) : idx ? 0 : card * -.1; vx = lerp(vx, wantX, first ? 1 : 1 - Math.exp(-dt * 5)); vy = lerp(vy, wantY, first ? 1 : 1 - Math.exp(-dt * 5)); cam.setViewOffset(W, H, vx * W, vy * H, W, H); cam.updateMatrixWorld(); world.board(cam, f, B === 'year2026');
    light.follow(side); sky.position.copy(eye); world.step(calm ? dt * .15 : dt, t, near, eye);
    const under = p2p ? smoothstep(f, .0, .03) * (1 - smoothstep(f, .97, 1)) : smoothstep(f, .02, .1) * (1 - smoothstep(f, .95, 1)); world.drive({ t, first: p2p, f, s, end: i < ids.length - 1 ? STOPS[B] : STOPS[A], go: under, arrive: smoothstep(s, STOPS[B] - 14, STOPS[B] - 3) });
    const step = !p2p || f < .015 || f > .86 ? '' : f < .1 ? 'Destination set' : f < .3 ? 'Waiting at the light' : f < .43 ? 'Green, moving on' : s < 138 ? 'Following the route' : s < 224 ? 'Moving around roadwork' : 'Almost there'; const words = auto.told ? 'You’re driving' : I < 5 && live ? (I < 3.1 ? 'Planning the route' : 'Route ready') : step; if (words && say.textContent !== words) say.textContent = words; chip.classList.toggle('on', !!words); $('#hint').style.opacity = Y > 40 || live && I < FLY ? 0 : 1; first = false;
    // open the 3D view once it has drawn a few frames and the name has landed
    if (!live && ++frames > 3 && (calm || performance.now() > 2600)) { live = true; document.body.classList.add('on'); setTimeout(() => $('#open').remove(), 1500); if (calm) auto.ready(); }
  });
  window.__bay = { page, cam, auto, fly: v => { I = v; live = true; document.body.classList.add('on'); }, jump: () => { first = true; } };
}
