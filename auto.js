// Self-driving: scrolls the page from start to end, stops at each card long enough to read it,
// hands over when the visitor scrolls or taps, and carries on once they stop.
import { $, clamp, lerp } from './shared/kit.js';

const roll = (u, a) => { const v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) ** 2 / (2 * a) : v * (u - a / 2); }; // set off, cruise, brake
export function autopilot() {
  let segs = [], k = 0, u = 0, rate = 0, state = 'off', wait = 0, seen = 0, expect = 0, touching = false, told = 0, lock;
  const btn = $('#auto'), top = () => scrollY, end = () => document.documentElement.scrollHeight - innerHeight;
  const plan = () => { const vh = innerHeight, H = end(); let y = 0; segs = [{ d: .3, a: 0, b: 0 }];
    document.querySelectorAll('.card').forEach((el, i) => { const b = el.getBoundingClientRect(), t = b.top + scrollY, id = el.parentElement.id, room = vh * .74, tall = b.height > room;
      const a = clamp(t - (tall ? vh * .15 : (vh - b.height) / 2), 0, H), z = tall ? clamp(t + b.height - vh * .9, a, H) : a, words = el.innerText.split(/\s+/).length, read = clamp(words / 4.5, 4, 13);
      segs.push({ d: i === 0 ? 17 : id === 'year2026' ? 19 : 6.5, a: y, b: a, r: i === 0 ? .05 : .12 }); if (tall) segs.push({ d: 1.6, a, b: a }, { d: Math.max(read - 3, (z - a) / (vh * .16)), a, b: z, r: .15 }, { d: 1.6, a: z, b: z }); else segs.push({ d: read, a, b: a }); y = z; }); };
  const locate = y => { for (k = 0; k < segs.length - 1 && y > segs[k].b + 4; k++); const s = segs[k]; u = 0; if (s.b > s.a) { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; lerp(s.a, s.b, roll(m, s.r)) < y ? lo = m : hi = m; } u = lo; } };
  const show = () => { btn.hidden = false; btn.className = state === 'on' ? '' : 'play'; btn.textContent = state === 'on' ? 'Pause' : state === 'done' ? 'Replay' : 'Drive'; };
  const set = s => { if (s === state) return; state = s; show(); if (s === 'on') navigator.wakeLock?.request('screen').then(l => state === 'on' ? lock = l : l.release(), () => {}); else { lock?.release().catch(() => {}); lock = null; } };
  const start = () => { plan(); locate(top()); expect = seen = top(); rate = 0; set('on'); };
  const hold = (secs = 5) => { if (state !== 'on' && state !== 'held') return; if (state === 'on') told = 2.4; wait = Math.max(state === 'held' ? wait : 0, secs); set('held'); };
  const mine = e => e.target.closest?.('#auto');
  btn.addEventListener('click', () => { if (state === 'on') return set('paused'); if (state === 'done') scrollTo({ top: 0, behavior: 'instant' }); start(); });
  addEventListener('wheel', () => hold(), { passive: true });
  addEventListener('touchstart', e => { if (!mine(e)) { touching = true; hold(); } }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { touching = e.touches.length > 0; }, { passive: true });
  addEventListener('pointerdown', e => { if (!mine(e)) hold(e.target.closest?.('.card,dialog') ? 14 : 5); });
  addEventListener('keydown', e => { if (mine(e)) return; if (e.key === 'Tab') { if (state === 'on' || state === 'held') set('paused'); } else if (/^(Arrow|Page|Home|End| )/.test(e.key)) hold(); });
  return {
    start, ready: show, get state() { return state; }, get told() { return told > 0; }, replan: () => { if (segs.length) { const n = segs.length; plan(); if (segs.length !== n) locate(top()); } },
    step(dt) { told -= dt; const y = top();
      if (state === 'held') { if (touching || Math.abs(y - seen) > 1 || $('dialog[open]')) wait = Math.max(wait, 5); seen = y; wait -= dt; if (wait <= 0) y >= end() - 4 ? set('done') : start(); return; }
      if (state !== 'on') return; if ($('dialog[open]') || Math.abs(y - expect) > 60) return hold();
      rate = Math.min(1, rate + dt * 1.2); u += dt * rate / segs[k].d; while (u >= 1) { if (k === segs.length - 1) { u = 1; set('done'); break; } u = (u - 1) * segs[k].d / segs[++k].d; }
      const s = segs[k]; expect = clamp(s.b > s.a ? lerp(s.a, s.b, roll(u, s.r)) : s.b, 0, end()); if (Math.abs(expect - y) >= .5) scrollTo({ top: expect, behavior: 'instant' }); },
    get segs() { return segs; },
  };
}
