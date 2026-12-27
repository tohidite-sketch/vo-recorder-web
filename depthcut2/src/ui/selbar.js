// The bar near what is selected, choosing several things with a finger or a box, and the helpers that a keyboard gives: straight, steps, from the middle.
import { pairOf, putTogether, takeOut } from './extras.js';
import { KEY } from './look.js';
import { A, on, emit, select, commit, item, items, copySel, paste, clipped, duplicate, removeSel, groupSel, sceneI, redraw, inside } from './state.js';
import { target, pickAt, openGroup } from './groups.js';
import * as M from '../core/model.js';
import { geom, hit } from '../render/frame.js';
import { h, fill, cap, icon, ib, menu, toast, finger, touch, drag, enter } from './dom.js';
import { addNull, followMenu } from './link.js';
import { keepPlace, rehome } from './order.js';
import { nameOf, iconOf } from './panels.js';
import { dropMenu } from './ground.js';
import { canMorph } from './motion.js';
import { isReal } from '../render/stage3.js';
/** helpers that stay on until they are pressed again */
export const aid = (A.aid = { line: false, step: false, mid: false, snap: true });
let bar, more = false, box = null, V = null, chip = false, away = false;
export function mountSel(o) { V = o; bar = h('div.selb', { style: { display: 'none' } }); return bar; }

/* ---- fixed on the screen, or free in the scene ---- */
const canFix = (i) => !i.bh && !i.caps && !i.who && !i.on && !i.plate && i.type !== 'fx' && i.type !== 'adj' && !i.ins && i.type !== 'group' && i.type !== 'legacy' && !(i.lt && i.lt.full);
export const fixable = (L) => L.flatMap((i) => (i.type === 'group' ? inside(i.id) : [i])).filter(canFix);
export const isFixed = (L) => { const Q = fixable(L); return Q.length > 0 && Q.every((i) => i.space === 'screen'); };
export function setFixed(L, v) { const Q = fixable(L); if (!Q.length) return; for (const i of Q) if ((i.space === 'screen') !== v) keepPlace(i, () => { i.space = v ? 'screen' : 'world'; if (v) i.depth = 0; }); commit(v ? 'Fixed on the screen' : 'Free in the scene'); toast(v ? 'Fixed on screen: the camera never moves it.' : 'Free: the camera can move past it.'); emit('sel'); }
/** something new stands free in the scene, just where it was put on the screen */
export function setFree(i) { if (canFix(i) && i.space === 'screen' && !i.stick) keepPlace(i, () => { i.space = 'world'; }); }

export function ungroup(g) { const L = A.P.items.filter((k) => k.parent === g.id); L.forEach((k) => rehome(k, g.parent || null)); A.P.items = A.P.items.filter((k) => k !== g); select(L.map((k) => k.id)); commit('Ungrouped'); } on('ungroup', ungroup);
/* ---- choosing several ---- */
export function setMany(v) { A.many = v; if (v && A.tool !== 'pick') A.tool = 'pick'; if (v) toast('Tap everything you want, or drag a box around it.'); emit('tools'); drawSel(); }
export const allHere = () => { const i = sceneI(); select(A.P.items.filter((x) => (x.parent || null) === (A.inG || null) && M.homeOf(A.P, x) === i && !x.locked && !x.caps && !x.who && x.type !== 'fx' && !x.plate && !x.main).map((x) => x.id)); };
/** drags a box; everything it touches is selected */
export function boxSelect(e, x, y, add) {
  const had = add ? [...A.sel] : []; let on_ = false; drag(e, { slop: 6, move: (dx, dy) => { on_ = true; const k = V.S(); box = [Math.min(x, x + dx / k), Math.min(y, y + dy / k), Math.max(x, x + dx / k), Math.max(y, y + dy / k)]; redraw(); }, cancel: () => { box = null; redraw(); }, up: () => { const b = box; box = null; if (!on_ || !b) { if (!add) select([], true); return redraw(); } const L = A.P.items.filter((i) => !i.locked && !i.hidden && !i.caps && !i.who && !i.on && !i.plate && !i.main && i.type !== 'fx' && i.type !== 'group' && A.t >= i.start && A.t < i.end).filter((i) => { const G = geom(A.P, i, A.t, A.media), r = (G.rot * Math.PI) / 180, w = Math.abs(G.hw * G.sc * Math.cos(r)) + Math.abs(G.hh * G.sc * Math.sin(r)), q = Math.abs(G.hw * G.sc * Math.sin(r)) + Math.abs(G.hh * G.sc * Math.cos(r)); return G.X + w > b[0] && G.X - w < b[2] && G.Y + q > b[1] && G.Y - q < b[3]; }).map((i) => (target(i) || {}).id).filter(Boolean); select([...new Set([...had, ...L])], !L.length && !had.length); redraw(); } });
}
/** a second finger that only taps while the first one holds something: that is added */
export function addTap(x, y) { const o = pickAt(x, y), id = o && o.id; if (!id || A.sel.includes(id)) return false; select([...A.sel, id]); return true; }
export function drawBox(g) { if (!box) return; const a = V.px(box[0], box[1]), b = V.px(box[2], box[3]); g.fillStyle = KEY + '22'; g.strokeStyle = KEY; g.lineWidth = 1.5; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }

/* ---- the menu of an empty place, and what lies under a finger ---- */
/** everything at a point, front first */
export function allAt(x, y) { const L = []; let id; for (let i = 0; i < 14; i++) { const o = hit(A.P, A.t, x, y, A.media, id); if (!o || L.includes(o)) break; L.push(o); id = o.id; } return L; }
export const emptyMenu = (p) => menu(p, [{ t: clipped() > 1 ? `Paste ${clipped()} items` : 'Paste', k: 'Ctrl+V', i: 'paste', off: !clipped(), f: () => paste() }, '-', { t: 'Select everything', k: 'Ctrl+A', i: 'many', f: allHere }, { t: 'Select several', i: 'many', on: A.many, f: () => setMany(!A.many) }, '-', { t: 'Add something', k: 'L', i: 'plus', f: () => emit('library') }, { t: 'Add text', k: 'T', i: 'text', f: () => emit('do', 'text') }, { t: 'Add a null', i: 'nul', f: () => addNull() }]);
/** the things that lie on top of each other, to choose the one behind */
export const behindItems = (L) => (L.length > 1 ? [...L.slice(0, 8).map((o) => ({ t: nameOf(o), i: iconOf(o), on: A.sel.includes(o.id), f: () => select([o.id]) })), '-'] : []);

/* ---- small steps ---- */
export function nudge(dx, dy) { const L = items(); if (!L.length) return; L.forEach((i) => { const v = M.valuesAt(i, A.t), t = M.frame(A.P, Math.max(i.start, Math.min(i.end, A.t))); if (dx) M.setProp(i, 'x', t, v.x + dx / A.P.size[0], { auto: A.auto, start: i.start }); if (dy) M.setProp(i, 'y', t, v.y + dy / A.P.size[1], { auto: A.auto, start: i.start }); }); redraw(); clearTimeout(nudge.t); nudge.t = setTimeout(() => commit('Nudged'), 450); emit('live'); }
const step = (ic, name, dx, dy) => { const b = ib(ic, name, () => nudge(dx, dy)); b.addEventListener('pointerdown', () => { let n = 0; const t = setInterval(() => { if (++n > 5) nudge(dx, dy); }, 70), off = () => { clearInterval(t); removeEventListener('pointerup', off, true); removeEventListener('pointercancel', off, true); }; addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true); }); return b; };
const flip = (k, name, ic, tip) => cap(ic, name, () => { aid[k] = !aid[k]; drawSel(); }, { on: aid[k], tip });

/* ---- the bar ---- */
let sig = '';
export function drawSel(force) {
  if (!bar) return; const L = items(), n = L.length, show = A.P && !A.playing && !A.mode && !A.deck && A.tool === 'pick' && (n > 0 || A.many || (chip && clipped() > 0)); if (!show) { bar.style.display = 'none'; sig = ''; return; }
  const s = [A.sel.join(), A.many, more, chip, isFixed(L), JSON.stringify(aid), L.map((i) => (i.fo ? i.fo.id : '') + i.locked + !!i.mo).join(), A.space, clipped(), touch()].join('|'); if (s !== sig || force) { const fresh = !sig; sig = s; fill(bar, ...content(L, n)); if (fresh) enter(bar, 'rise'); } bar.style.display = ''; placeIt(L);
}
function content(L, n) {
  if (!n) return [h('div.sbr', null, A.many ? [h('span.sbt', null, finger() ? 'Tap what you want' : 'Click what you want'), cap('many', 'Everything', allHere)] : null, clipped() > 0 && cap('paste', 'Paste', () => { chip = false; paste(); }), A.many ? cap('check', 'Done', () => setMany(false)) : cap('x', 'Hide', () => { chip = false; drawSel(); }))];
  const F = fixable(L), fx = isFixed(L), it = n === 1 ? L[0] : null, free = L.some((i) => !i.who && !i.caps), out = [];
  const row = [n > 1 && h('span.sbt', null, `${n} selected`), F.length > 0 && cap('fix', 'Fixed on screen', () => setFixed(L, !fx), { on: fx, short: 'Fixed', tip: 'Fixed on screen: the camera never moves it, like a subtitle' })];
  if (n > 1) row.push(cap('group', 'Group', () => groupSel() || toast('Pick at least two things that are not backdrops.'), { tip: 'Group: make these one item (Ctrl+G)' }), cap('nul', 'Null', () => addNull(L), { tip: 'Null: move these together, keep them separate' }), cap('stair', 'One by one', () => emit('onebyone'), { tip: 'They start one after another' }));
  else if (it && free && it.type !== 'fx' && it.type !== 'adj' && it.type !== 'part' && !it.ins && !it.main && !it.plate) row.push(cap('link', it.fo ? 'Following' : 'Follow', (e) => followMenu(e.currentTarget, L), { on: it.fo ? true : null, tip: 'Go along with a null or another item' }));
  if (n === 2 && pairOf(L)) row.push(cap('layers', 'Inside', putTogether, { tip: 'Put one inside the other: the picture shows only in the words or the shape' }));
  if (it && it.hold) row.push(cap('layers', 'Open', () => openGroup(it), { tip: 'Work on what is inside (double-click)' })); if (it && it.ins) row.push(cap('out', 'Take out', () => takeOut(it), { tip: 'Take it out again, in the same place' }));
  if (it && it.type === 'group') row.push(cap('group', 'Open', () => openGroup(it), { tip: 'Open the group: work on its parts (double-click)' }), cap('ungroup', 'Ungroup', () => ungroup(it), { tip: 'Take the group apart. Everything stays where it is' }));
  if (canMorph(it)) row.push(cap('morph', 'Change shape', (e) => emit('reshape', e.currentTarget, it), { on: it.mo ? true : null, short: 'Change', tip: 'Change shape: this shape turns into another one' }));
  if (it && isReal(it)) row.push(cap('ground', 'To ground', (e) => dropMenu(e.currentTarget, it), { tip: 'Down to the ground, at once or with a fall' }));
  if (free) row.push(cap('copy', 'Copy', () => { if (copySel()) { chip = true; toast('Copied. Paste is in this bar, or hold an empty place.'); } }, { tip: 'Copy (Ctrl+C)' }), finger() && cap('dup', 'Duplicate', duplicate, { short: 'Double' }), cap('trash', 'Delete', removeSel, { tip: 'Delete (Del)' }));
  row.push(finger() && !A.space && cap('aim', 'Precise', () => { more = !more; drawSel(); }, { on: more, tip: 'Small steps, and help to move straight' }), cap('dots', 'More', (e) => { const r = e.currentTarget.getBoundingClientRect(); emit('menu', { x: r.left, y: r.bottom + 4 }); }), A.many && cap('check', 'Done', () => setMany(false)));
  out.push(h('div.sbr', null, row)); if (more && finger() && !A.space) out.push(h('div.sbr', null, step('prev', 'Left a little', -2, 0), step('next', 'Right a little', 2, 0), step('up', 'Up a little', 0, -2), step('down', 'Down a little', 0, 2), h('i.bsep'), flip('line', 'Straight', 'minus', 'Moves only across or only up and down'), flip('step', 'Steps', 'stair', 'Turns in steps of 15°'), flip('mid', 'From middle', 'center', 'Grows from its middle'), flip('snap', 'Snap', 'magnet', 'Holds on to the middle of the picture'))); return out;
}
/** under the selection, or over it, or at the edge when there is no room */
function placeIt(L) {
  const st = bar.parentNode; if (!st) return; const W = st.clientWidth, H = st.clientHeight, w = bar.offsetWidth, hh = bar.offsetHeight, vb = st.querySelector('.vb'), low = H - (vb ? vb.offsetHeight + 18 : 12); bar.classList.toggle('away', away); let x = (W - w) / 2, y = 12;
  if (A.space) { x = 8; y = low - hh - 4; } else if (!A.many) { const B = V.around(); if (B) { x = (B[0] + B[2]) / 2 - w / 2; const top = V.camOpen() ? 74 : 8; y = B[3] + 16 + hh < low ? B[3] + 16 : B[1] - hh - 46 > top ? B[1] - hh - 46 : B[1] - 8 > low - B[3] ? 8 : low - hh - 4; } } bar.style.left = Math.max(8, Math.min(W - w - 8, x)) + 'px'; bar.style.top = Math.max(8, y) + 'px';
}
/** out of the way while something is being moved */
export const selAway = (v) => { away = v; if (bar) bar.classList.toggle('away', v); };
for (const n of ['sel', 'change', 'tools', 'space', 'play', 'open']) on(n, () => { if (n === 'sel' && A.sel.length === 0 && !clipped()) chip = false; drawSel(); }); on('clip', () => { chip = true; }); on('open', () => { A.many = false; more = false; chip = false; });
void icon;
