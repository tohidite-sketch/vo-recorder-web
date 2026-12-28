// The shelf of text styles: sections on the left, moving previews on the right, the best liked first. Used in the Add tab and on a text that is there already.
import { A, commit, select, emit, newSpan, redraw } from './state.js';
import * as M from '../core/model.js';
import { h, fill, icon, calm, ib, leave, drag, finger } from './dom.js';
import { render } from '../render/frame.js';
import { setEnv } from '../pack/env.js';
import { setFree } from './selbar.js';
import { rolling, quiet } from './motion.js';
import { SECTIONS, STYLES, ranked, topPicks, isStar, star, starredOnes, moveStar, usedStyle, buildStyle, fontsOf, wear, styleById, wordsOf, mainOf } from './textstyles.js';
const none = { get: () => null, dims: () => null, list: () => [], small: () => null }, SIZE0 = [960, 400]; let cat = 'top';
/* ---- the previews move; only those on the screen are drawn, a few in every frame ---- */
const alive = new Set(); let raf = 0, turn = 0, rest1 = 0;
function tick(now) {
  raf = 0; const L = [...alive].filter((x) => { if (!x.e.isConnected) { drop(x); if (x.seen) alive.delete(x); return false; } x.seen = true; return x.on; }); if (!L.length) return; raf = requestAnimationFrame(tick); const roll = rolling(), N = L.filter((x) => x.fresh && x.P); if (N.length) { const t1 = performance.now(); if (roll && t1 < rest1) return; for (const x of N) { x.fresh = false; x.last = -1; paint(x, calm() ? 2.6 : 0); const took = performance.now() - t1; if (took > (roll ? 3 : 7)) { rest1 = t1 + took * 3.5; break; } } settle(); return; } if (roll || quiet()) return; const t0 = performance.now(); let did = 0;
  for (let i = 0; i < L.length && performance.now() - t0 < 5; i++) { const x = L[(turn + i) % L.length]; did = i + 1; if (!x.P || now - x.at < 62) continue; x.at = now; shot(x, calm() ? 2.6 : ((now - x.t0) / 1000) % 4.4); } turn = (turn + did) % Math.max(1, L.length); if (did) settle();
}
/* every style is drawn once from beginning to end, and kept until its words change or it goes out of sight for long. From then on it only has to be shown */
const FPS = 14, FN = 56, COLS = 8, ROOM = () => (finger() ? 9e7 : 2e8); let films = 0; const drop = (x) => { if (!x.F) return; films -= x.F.n; x.F.c.width = x.F.c.height = 0; x.F = null; };
function shot(x, t) { const i = Math.min(FN - 1, Math.floor(t * FPS)), w = x.e.width, hh = x.e.height, X = (i % COLS) * w, Y = Math.floor(i / COLS) * hh; if (x.F && x.F.of !== x.P) drop(x); if (x.F && x.F.have[i]) { if (x.last === i) return; x.last = i; x.g.setTransform(1, 0, 0, 1, 0, 0); x.g.globalAlpha = 1; x.g.globalCompositeOperation = 'source-over'; if ('filter' in x.g) x.g.filter = 'none'; return void x.g.drawImage(x.F.c, X, Y, w, hh, 0, 0, w, hh); }
  if (!x.F) { const n = w * hh * 4 * FN; if (films + n > ROOM()) for (const y of alive) { if ((!y.on || !y.e.isConnected) && y.F) drop(y); if (films + n <= ROOM()) break; } if (films + n <= ROOM()) { const c = document.createElement('canvas'); c.width = w * COLS; c.height = hh * Math.ceil(FN / COLS); films += n; x.F = { c, g: c.getContext('2d', { alpha: false }), n, of: x.P, have: new Uint8Array(FN) }; } }
  x.last = i; paint(x, i / FPS); if (x.F && document.fonts.status === 'loaded') { x.F.g.drawImage(x.e, X, Y); x.F.have[i] = 1; } }
const settle = () => { if (A.P) setEnv({ P: A.P, st: M.starts(A.P) }); };
function paint(x, t) { try { render(x.g, x.P, Math.min(3.95, t), { media: none, draft: false, playing: false, mbl: 0 }); } catch (e) { console.warn('style', x.s.id, e); alive.delete(x); } }
const eye = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((L) => { for (const q of L) { const x = q.target._x; if (!x) continue; x.on = q.isIntersecting; if (x.on) { alive.add(x); x.fresh = !!x.P; wakeUp(x); if (!raf) raf = requestAnimationFrame(tick); } } }, { rootMargin: '60px' });
async function wakeUp(x) { if (x.P || x.busy) return; x.busy = true; const n = x.n, SIZE = x.size || SIZE0; try { await fontsOf(x.s, x.words); if (n !== x.n) return; const P = M.mkProject({ size: SIZE, scenes: [M.mkScene({ dur: 4, bg: x.s.bg || '#24272c' })] }); P.items = buildStyle(x.words ? { ...x.s, parts: [mainOf(x.s)], bar: null, card: null } : x.s, { size: SIZE, a: 0, b: 4, fill: [0.86, 0.74], words: x.words }).items; x.P = P; x.t0 = performance.now(); x.fresh = true; if (!raf) raf = requestAnimationFrame(tick); } catch (e) { console.warn('style', x.s.id, e); } x.busy = false; }
/* ---- the words the ready styles show, until one's own are typed ---- */
let typed = ''; const boxes = new Set(), SECOND = 'Your second line';
/** a style with these words in it: the same ones in every preview, and the ones that are added */
export function dress(s) { const m = mainOf(s), own1 = typed.trim(); return { ...s, parts: s.parts.map((p) => (!p.text ? p : p === m ? { ...p, main: true, text: own1 || (/^count/.test((p.tx || {}).anim || '') ? '1,23,456' : /\*/.test(p.text) ? 'Your *text* here' : 'Your text here') } : { ...p, text: SECOND })) }; }
/** the box to type them in */
export function wordBox() { const e = h('input.nf.wide.wbx', { type: 'text', placeholder: 'Type your words', value: typed, maxlength: 120, 'aria-label': 'Your words, for every style', onkeydown: (q) => q.stopPropagation(), oninput: () => { typed = e.value; clearTimeout(e.t); e.t = setTimeout(() => { for (const b of boxes) if (b !== e && b.isConnected) b.value = typed; else if (!b.isConnected) boxes.delete(b); for (const x of alive) if (x.of) { x.s = dress(x.of); x.P = null; x.busy = false; x.n = (x.n || 0) + 1; if (x.on) wakeUp(x); } }, 180); } }); boxes.add(e); return e; }
/** one style, small and moving, for lists of things to add */
export function stylePic(s) { const c = h('canvas', { width: 264, height: 176, 'aria-hidden': 'true' }), x = { s: dress(s), of: s, e: c, g: c.getContext('2d', { alpha: false }), P: null, at: 0, t0: 0, on: false, words: '', size: [960, 640] }; x.g.fillStyle = s.bg || '#24272c'; x.g.fillRect(0, 0, 264, 176); c._x = x; alive.add(x); if (eye) eye.observe(c); return c; }
/** what the person kept in this project, in the same shape as the ready ones */
const mineOf = () => A.P.styles.map((s, i) => ({ id: 'my' + i, name: s.name, sec: 'my', rate: [5, 5, 5, 5], own: s, parts: [{ text: 'Your title', size: s.size || 110, color: s.color || '#ffffff', tx: s.tx, look: s.look }] }));
/** o: { pick(style), words(): the words the previews show, tall } */
export function shelf(o) {
  if (o.brief) cat = starredOnes().length ? 'fav' : 'top';
  const side = h('div.tss'), list = h('div.tsl'), root = h('div.tshelf', { cls: o.brief ? 'brief' : '' }, !o.brief && side, list), words = (o.words && o.words()) || '';
  const tile = (s, i) => {
    const c = h('canvas', { width: 384, height: 160, 'aria-hidden': 'true' }), x = { s: o.whole ? dress(s) : s, of: o.whole ? s : null, e: c, g: c.getContext('2d', { alpha: false }), P: null, at: 0, t0: 0, on: false, words }; x.g.fillStyle = s.bg || '#24272c'; x.g.fillRect(0, 0, 384, 160); c._x = x; alive.add(x); if (eye) eye.observe(c); else { x.on = true; wakeUp(x); }
    const st = !s.own && h('button.tsx', { type: 'button', 'aria-label': 'Favourite', 'aria-pressed': String(isStar(s.id)), title: isStar(s.id) ? 'Take it out of Favourites' : 'Put it in Favourites', cls: isStar(s.id) ? 'on' : '', onclick: (e) => { e.stopPropagation(); const v = star(s.id); st.classList.toggle('on', v); st.setAttribute('aria-pressed', String(v)); if (cat === 'fav') draw(); else drawSide(); } }, icon('star'));
    const e = h('div.tst', { data: { id: s.id } }, h('button.tsb', { type: 'button', title: s.name, 'aria-label': s.name, onclick: () => { if (!s.own) usedStyle(s.id); o.pick(o.whole ? dress(s) : s); } }, c), h('div.tsn', null, h('span', null, s.name), cat === 'fav' && h('i.tsg', { title: 'Drag to put it in another place' }, icon('grip')), st));
    if (cat === 'fav') { const g = e.querySelector('.tsg'); g.addEventListener('pointerdown', (q) => { if (q.button) return; q.stopPropagation(); q.preventDefault(); let to = i; drag(q, { move: (dx, dy) => { e.style.transform = `translateY(${dy}px)`; e.style.zIndex = 2; const L = [...list.querySelectorAll('.tst')].filter((z) => z !== e), y = e.getBoundingClientRect().top + e.offsetHeight / 2; to = L.filter((z) => z.getBoundingClientRect().top + z.offsetHeight / 2 < y).length; }, up: (on) => { e.style.transform = ''; if (on) { moveStar(s.id, to); draw(); } } }); }); }
    return e;
  };
  const ALL = () => [['fav', 'Favourites'], ['my', 'My styles'], ['top', 'Top picks'], ...SECTIONS].filter(([k]) => k !== 'my' || A.P.styles.length);
  const of = (k) => (k === 'fav' ? starredOnes().map(styleById).filter(Boolean) : k === 'my' ? mineOf() : k === 'top' ? topPicks() : ranked(STYLES.filter((s) => s.sec === k)));
  const drawSide = () => fill(side, ALL().map(([k, n]) => h('button', { type: 'button', cls: (k === cat ? 'on ' : '') + 'k-' + k, onclick: () => { cat = k; draw(); if (o.scroll) o.scroll(); } }, (k === 'fav' || k === 'top') && icon(k === 'fav' ? 'star' : 'up'), h('span', null, n), k === 'fav' && starredOnes().length > 0 && h('small', null, String(starredOnes().length)))));
  const draw = () => { for (const x of alive) if (!x.e.isConnected || list.contains(x.e)) { drop(x); alive.delete(x); if (eye) eye.unobserve(x.e); } if (!ALL().some((x) => x[0] === cat)) cat = 'top'; drawSide(); const L = of(cat); fill(list, L.length ? L.map(tile) : h('div.empty', null, 'Tap the star on a style you like. It is kept here, on this device.')); list.scrollTop = 0; };
  draw(); return root;
}
/** a new text in this style at the playhead */
export async function addStyle(s) {
  try { await Promise.race([fontsOf(s), new Promise((r) => setTimeout(r, 4000))]); } catch { /* the plain font does */ } setEnv({ P: A.P, st: M.starts(A.P) });
  const [a, b] = newSpan(), B = buildStyle(s, { size: A.P.size, a, b }), L = B.items; if (s.own) Object.assign(L[0].look, structuredClone(s.own.look || {})); L.forEach((it) => { it.space = 'screen'; if (it.type === 'text') it.name = ''; });
  if (L.length > 1) { const at = [M.r3(B.at[0] / A.P.size[0]), M.r3(B.at[1] / A.P.size[1])], g = M.mkItem('group', a, b, { name: s.name, pivot: at, stagger: 0, space: 'screen', a: { x: at[0], y: at[1] } }); A.P.items.push(...L, g); L.forEach((i) => (i.parent = g.id)); select([g.id]); A.fresh = { id: g.id, t: A.t }; } else { A.P.items.push(L[0]); select([L[0].id]); A.fresh = { id: L[0].id, t: A.t }; }
  L.forEach(setFree); commit('Added text'); emit('added'); redraw();
}
/** all styles in a window of their own, to add one */
export const allStyles = (at) => open(at, 'Add a text', () => '', (s) => { shut(); addStyle(s); }, true);
let pop = null; const shut = () => { if (!pop) return; const p = pop; pop = null; p.off(); leave(p); };
function open(at, title, words, pick, whole) {
  if (pop) return shut(); if (cat === 'fav' && !starredOnes().length) cat = 'top'; pop = h('div.fpop.spop', { role: 'dialog', 'aria-label': title }, h('div.fhd', null, h('b', null, title), ib('x', 'Close', () => shut())), whole && h('div.wbr', null, wordBox()), shelf({ words, pick, whole }));
  document.getElementById('layer').append(pop); const r = at.getBoundingClientRect(), W = pop.offsetWidth, H = pop.offsetHeight, side = r.left < innerWidth / 2 ? r.right + 14 : r.left - W - 14, x = side >= 8 && side + W <= innerWidth - 8 ? side : Math.max(8, Math.min(innerWidth - W - 8, side)); pop.style.left = x + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.top - 60)) + 'px'; const out = (e) => { if (pop && !pop.contains(e.target) && !at.contains(e.target)) shut(); }, key = (e) => { if (e.key === 'Escape' && pop) { e.stopPropagation(); shut(); } }; addEventListener('pointerdown', out, true); addEventListener('keydown', key, true); pop.off = () => { removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); };
}
export function restyle(at, get) {
  const w = (wordsOf(get()).split(' ').slice(0, get().caps ? 4 : 99).join(' ') || '').replace(/\*/g, '').split('\n').slice(0, 2).join('\n').slice(0, 44);
  open(at, 'Text styles', () => w, async (s) => { const it = get(); if (!it) return; await Promise.race([fontsOf(s, wordsOf(it)), new Promise((r) => setTimeout(r, 4000))]); if (s.own) { it.style = 'custom'; Object.assign(it.tx, structuredClone(s.own.tx)); if (s.own.color) it.color = s.own.color; Object.assign(it.look, structuredClone(s.own.look || {})); } else wear(it, s); commit('Text style'); redraw(); });
}
