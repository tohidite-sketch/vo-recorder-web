// Fingers on the window and on the timeline. The window never moves. One finger works only on what it touches; two fingers scroll and zoom.
import { killDrags } from './dom.js';
let settle = () => {}; /** puts the page back where it belongs when nobody is typing */ export const settlePage = () => settle();
/* where the glass is touched and where Safari says it was: after the keyboard these two can differ. The difference is measured while nothing was typed yet */
const still0 = new Map(); let typed = false; addEventListener('focusin', () => { if (typing()) typed = true; }); addEventListener('orientationchange', () => { still0.clear(); typed = false; });
let last = 0; /** the finger and the pencil are measured apart, as they need not report the same place */
export function glass(e) {
  const kind = e.pointerType === 'pen' ? 'pen' : 'touch', k = kind + innerWidth + 'x' + innerHeight, d = e.screenY - e.clientY; if (!isFinite(d) || e.pointerType === 'mouse' || document.documentElement.dataset.os !== 'ios') return 0; if (!typed) { still0.set(k, d); return 0; } if (typing()) return 0; let a = still0.get(k);
  if (a == null) { /* this one never touched the screen before the first typing: it counts only when it tells the same as the other */ const b = still0.get((kind === 'pen' ? 'touch' : 'pen') + innerWidth + 'x' + innerHeight), o = b == null ? 0 : d - b; if (last && Math.abs(o - last) < 3) return last; if (!last) still0.set(k, d); return 0; }
  const o = d - a, r = Math.abs(o) > 1 && Math.abs(o) < 400 ? o : 0; last = r; return r;
}
addEventListener('pointerdown', (e) => { if (!typed) glass(e); }, true);
const LINES = '.tv,.strip,.rvw', FIXED = 'input[type=range],.nf,.sw,.seg', PRESS = '.insp .scr button';
const rolls = (e, y) => { const s = getComputedStyle(e), o = y ? s.overflowY : s.overflowX; return (o === 'auto' || o === 'scroll') && (y ? e.scrollHeight > e.clientHeight + 1 : e.scrollWidth > e.clientWidth + 1); };
const typing = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(range|checkbox|radio|button|color|file)$/.test(a.type))); };
/** Safari pulls the whole page along with a finger wherever nothing else scrolls. Only lists may move, along their own direction, and never past their end */
export function lockWindow() {
  let x0 = 0, y0 = 0, way = null, box = null, no = false, list = null, top = 0;
  addEventListener('touchstart', (e) => { if (e.touches.length > 1) { no = true; return; } const t = e.touches[0], el = e.target.closest ? e.target : null; x0 = t.clientX; y0 = t.clientY; way = null; box = el; no = !!(el && el.closest(LINES)) || !!(el && el.closest(FIXED)); list = !no && el && el.closest(PRESS) ? el.closest('.scr') : null; if (list) top = list.scrollTop; }, { passive: true, capture: true });
  addEventListener('touchmove', (e) => {
    if (!e.cancelable) return; const f = e.target.closest ? e.target : null; if (f && f.closest('input[type=range],iframe,.maplibregl-map')) return; if (no || !box) return e.preventDefault();
    if (list) { /* a slip on a button moves nothing, a clear swipe does */ e.preventDefault(); const d = e.touches[0].clientY - y0; if (Math.abs(d) > 20) list.scrollTop = top - d + Math.sign(d) * 20; return; }
    if (!way) { const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0, up = Math.abs(dy) >= Math.abs(dx); if (Math.abs(dx) + Math.abs(dy) < 2) return e.preventDefault(); let q = box; while (q && q !== document.body && !(rolls(q, up) && (up ? (dy > 0 ? q.scrollTop > 0 : q.scrollTop + q.clientHeight < q.scrollHeight - 1) : dx > 0 ? q.scrollLeft > 0 : q.scrollLeft + q.clientWidth < q.scrollWidth - 1))) q = q.parentElement; way = q && q !== document.body ? 'list' : 'no'; }
    if (way === 'no') e.preventDefault();
  }, { passive: false, capture: true });
  for (const n of ['gesturestart', 'gesturechange']) addEventListener(n, (e) => e.preventDefault(), { passive: false });
  /* the keyboard pushes the page up, and Safari does not always bring it back */
  const vv = window.visualViewport, off = () => !!vv && vv.scale < 1.01 && (Math.abs(vv.offsetTop) > 0.5 || Math.abs(vv.pageTop) > 0.5 || Math.abs(vv.offsetLeft) > 0.5), back = () => { if (typing()) return; if (window.scrollX || window.scrollY || document.documentElement.scrollTop || document.body.scrollTop) { window.scrollTo(0, 0); document.documentElement.scrollTop = document.body.scrollTop = 0; } if (off()) nudge(); };
  /* Safari can go on believing that the page is pushed up after the keyboard has gone: a page that is a little too high for a moment makes it look again */
  let busy = 0; const nudge = () => { if (busy) return; busy = 1; const d = document.documentElement, was = d.style.cssText; d.style.setProperty('height', 'calc(100% + 2px)', 'important'); d.style.setProperty('overflow', 'auto', 'important'); window.scrollTo(0, 1); requestAnimationFrame(() => { window.scrollTo(0, 0); d.style.cssText = was; d.scrollTop = 0; setTimeout(() => (busy = 0), 250); }); };
  settle = back; if (vv) for (const n of ['resize', 'scroll']) vv.addEventListener(n, () => { clearTimeout(vvT); vvT = setTimeout(back, 80); }); let vvT = 0;
  addEventListener('scroll', (e) => { if (e.target === document || e.target === document.body || e.target === document.documentElement) back(); }, true); addEventListener('focusout', () => { setTimeout(back, 60); setTimeout(back, 420); });
}
/** two fingers on el scroll it and zoom it. o: { at(x): the time below x px of el, zoom(f, x, t): f times the first zoom with t at x, on(): it begins } */
export function twoFingers(el, o) {
  const P = new Map(); let g = null, raf = 0, slide = 0, v = [0, 0];
  const now = () => { const [a, b] = [...P.values()], r = el.getBoundingClientRect(); return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const go = () => { raf = 0; if (!g || P.size < 2) return; const m = now(); if (!g.zoom && o.zoom && Math.abs(m.d - g.d) > 26) { g.zoom = true; g.d = m.d; g.t = o.at(m.x); if (o.start) o.start(); } const l = [el.scrollLeft, el.scrollTop]; if (g.zoom) { o.zoom(m.d / g.d, m.x, g.t); el.scrollTop -= m.y - g.y; } else { el.scrollLeft -= m.x - g.x; el.scrollTop -= m.y - g.y; } v = [v[0] * 0.6 + (el.scrollLeft - l[0]) * 0.4, v[1] * 0.6 + (el.scrollTop - l[1]) * 0.4]; g.x = m.x; g.y = m.y; };
  const move = (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (g) { e.stopPropagation(); if (!raf) raf = requestAnimationFrame(go); } };
  const end = (e) => { if (!P.delete(e.pointerId)) return; if (g && P.size < 2) { const z = g.zoom; g = null; if (!z && e.type === 'pointerup') { const t = () => { v = v.map((q) => q * 0.94); if (Math.hypot(...v) < 0.4) return void (slide = 0); el.scrollLeft += v[0]; el.scrollTop += v[1]; slide = requestAnimationFrame(t); }; slide = requestAnimationFrame(t); } } if (!P.size) for (const [n, f] of L) removeEventListener(n, f, true); }, L = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return; cancelAnimationFrame(slide); slide = 0; if (e.isPrimary && !P.has(e.pointerId)) { P.clear(); g = null; } if (P.has(e.pointerId)) return; if (!P.size) for (const [n, f] of L) addEventListener(n, f, true); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size < 2) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (P.size > 2 || document.body.classList.contains('ordering') || killDrags()) return; /* a drag that already moves something goes on */ dispatchEvent(new Event('twofingers')); if (o.on) o.on(); for (const id of P.keys()) try { el.setPointerCapture(id); } catch { /* it was lifted */ } v = [0, 0]; g = { ...now(), zoom: false };
  }, true);
}
/** a finger that starts to move here moves something else, by the function start; one that only presses does not */
export function whenMoved(e, start, slop = 8) { const id = e.pointerId, t0 = performance.now(), off = () => { removeEventListener('pointermove', mv, true); for (const n of ['pointerup', 'pointercancel', 'twofingers']) removeEventListener(n, off, true); }, mv = (q) => { if (q.pointerId !== id || Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < slop) return; off(); if (performance.now() - t0 < 470) start(q); /* longer: the menu is open */ }; addEventListener('pointermove', mv, true); for (const n of ['pointerup', 'pointercancel', 'twofingers']) addEventListener(n, off, true); }
/** small things are hard to hit with a finger: the nearest keyframe or edge in the same row takes the touch. In the middle of a short bar the bar itself does */
export function magnet(el) {
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.button || e.dcNear || !e.target.closest) return; const T = e.target, row = T.closest('.rw,.rrw,.rsw'); if (!row || T.closest('button,.lb,.fd,.mvh')) return; const x = e.clientX, bar = T.closest('.bar2,.pc,.sb,.sg:not(.pz),.cb,.mv,.vgap'); let best = null;
    for (const k of row.querySelectorAll('.k')) { const b = k.getBoundingClientRect(), d = Math.abs(x - b.left - b.width / 2); if (d < (bar ? 16 : 24) && (!best || d < best.d)) best = { d, k }; }
    for (const k of row.querySelectorAll('.hd')) { const b = k.parentNode.getBoundingClientRect(), l = k.classList.contains('l'), out = l ? b.left - x : x - b.right; if (b.width < 3) continue; const d = out >= 0 ? out : -out, lim = out >= 0 ? 24 : Math.min(22, b.width * 0.26); if (d < lim && (!best || d < best.d - (best.k.classList.contains('k') ? 6 : 0))) best = { d, k }; }
    const to = best ? best.k : bar; if (!to || to === T || (!best && !T.classList.contains('hd'))) return; e.stopImmediatePropagation(); e.preventDefault(); const c = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: 'touch', isPrimary: e.isPrimary, clientX: x, clientY: e.clientY, button: 0, buttons: 1, pressure: e.pressure }); c.dcNear = true; to.dispatchEvent(c);
  }, true);
}
