// The buttons for what is selected (at the top of the right panel; at the lower edge when that panel is hidden), choosing several things with a finger or a box, and the helpers that a keyboard gives: straight, steps, from the middle.
import { pairOf, putTogether, takeOut } from './extras.js';
import { KEY } from './look.js';
import { A, on, emit, select, commit, item, items, copySel, paste, clipped, duplicate, removeSel, groupSel, sceneI, redraw, inside } from './state.js';
import { target, pickAt, openGroup } from './groups.js';
import * as M from '../core/model.js';
import { canRun, isRun, through } from './through.js';
import { geom, hit } from '../render/frame.js';
import { h, fill, cap as capB, cap, icon, ib, menu, toast, finger, touch, drag, enter } from './dom.js';
import { addNull, followMenu } from './link.js';
import { keepPlace, rehome } from './order.js';
import { nameOf, iconOf } from './panels.js';
import { dropMenu } from './ground.js';
import { canMorph } from './motion.js';
import { isReal } from '../render/stage3.js';
import { focusOn, focused } from './camerabar.js';
const canFocus = (i) => i.space === 'world' && !i.who && !i.on && !i.ins && !i.hold && !['adj', 'fx', 'nul', 'light', 'group', 'legacy'].includes(i.type);
/** helpers that stay on until they are pressed again */
export const aid = (A.aid = { line: false, step: false, mid: false, snap: true });
let bar, dock, slot = null, box = null, V = null, chip = false;
export function mountSel(o) { V = o; bar = h('div.selb', { role: 'toolbar', 'aria-label': 'What can be done with the selection' }); dock = h('div.seldk', { style: { display: 'none' } }); setTimeout(() => dock.parentNode && new ResizeObserver(() => drawSel()).observe(dock.parentNode), 0); return dock; }
/** the place for the buttons in the panel, made new with every drawing of it */
export const rowSlot = () => (slot = h('div.sels'));

/* ---- fixed on the screen, or free in the scene ---- */
const canFix = (i) => !i.bh && !i.caps && !i.who && !i.on && i.type !== 'fx' && (i.type !== 'adj' || (hasArea(i) && !i.fo)) && !i.ins && i.type !== 'group' && i.type !== 'legacy' && !(i.lt && i.lt.full);
/** an effect layer that works in an oval, a box or a shape of its own; one on the whole picture never moves anyway */
function hasArea(i) { return !!(i.ar && i.ar.k); }
export const fixable = (L) => L.flatMap((i) => (i.type === 'group' ? inside(i.id) : [i])).filter(canFix);
export const isFixed = (L) => { const Q = fixable(L); return Q.length > 0 && Q.every((i) => i.space === 'screen'); };
export function setFixed(L, v, quiet) { const Q = fixable(L); if (!Q.length) return; for (const i of Q) if ((i.space === 'screen') !== v) keepPlace(i, () => { i.space = v ? 'screen' : 'world'; if (v) i.depth = 0; }); if (quiet) return; commit(v ? 'Fixed on the screen' : 'Free in the scene'); toast(v ? 'Fixed on screen: the camera never moves it.' : 'Free: the camera can move past it.'); emit('sel'); }
/** something new stands free in the scene, just where it was put on the screen */
export function setFree(i) { if (canFix(i) && i.space === 'screen' && !i.stick) keepPlace(i, () => { i.space = 'world'; }); }

export function ungroup(g) { const L = A.P.items.filter((k) => k.parent === g.id); L.forEach((k) => rehome(k, g.parent || null)); A.P.items = A.P.items.filter((k) => k !== g); select(L.map((k) => k.id)); commit('Ungrouped'); } on('ungroup', ungroup);
/* ---- choosing several ---- */
export function setMany(v) { A.many = v; if (v && A.tool !== 'pick') A.tool = 'pick'; if (v) toast('Tap everything you want, or drag a box around it.'); emit('tools'); drawSel(); }
export const allHere = () => { const i = sceneI(); select(A.P.items.filter((x) => (x.parent || null) === (A.inG || null) && M.homeOf(A.P, x) === i && !x.locked && !x.caps && !x.who && x.type !== 'fx' && !x.main).map((x) => x.id)); };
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
const flip = (k, name, ic, tip) => cap(ic, name, () => { aid[k] = !aid[k]; emit('sel'); }, { on: aid[k], tip });

/* ---- the buttons ---- */
let sig = '';
export function drawSel(force) {
  if (!bar) return; const L = items(), n = L.length, out = !slot || !slot.isConnected || !slot.getClientRects().length && !slot.parentNode.getClientRects().length, busy = out && (A.playing || !!A.mode || A.tool !== 'pick'), show = A.P && !A.deck && !busy && !A.camOver && !A.brush && (n > 0 || A.many || (chip && clipped() > 0)), at = out ? dock : slot; if (bar.parentNode !== at) at.append(bar);
  dock.style.display = show && out ? '' : 'none'; bar.style.display = show ? '' : 'none'; if (!show) { sig = ''; return; }
  const s = [A.sel.join(), isRun(L), A.many, chip, isFixed(L), n === 1 && focused(L[0]), L.map((i) => (i.fo ? i.fo.id : '') + i.locked + !!i.mo + !!i.hold + !!i.ins + hasArea(i)).join(), clipped(), touch(), out].join('|'); if (s !== sig || force) { const fresh = !sig; sig = s; fill(bar, ...content(L, n, out)); if (fresh) enter(bar, 'rise'); } if (out) placeIt();
}
function content(L, n, out) {
  const head = A.many && h('div.sbh', null, h('b', null, n ? `${n} selected` : finger() ? 'Tap what you want' : 'Click what you want'), h('button.btn', { type: 'button', cls: 'ghost', onclick: allHere }, 'Everything'), h('button.btn.key', { type: 'button', onclick: () => setMany(false) }, 'Done'));
  if (!n) return [head, clipped() > 0 && h('div.sbr', null, cap('paste', 'Paste', () => { chip = false; paste(); }, { short: clipped() > 1 ? `Paste ${clipped()}` : 'Paste' }), !A.many && cap('x', 'Hide', () => { chip = false; drawSel(); }))];
  /* each button first as a description: the ones used most stand in one row, the others wait behind More */ const cap = (ic, name, f, o = {}) => ({ ic, name, f, o });
  const F = fixable(L), fx = isFixed(L), it = n === 1 ? L[0] : null, free = L.some((i) => !i.who && !i.caps), open = it && (it.type === 'group' || it.hold), row = [];
  if (open) row.push(cap(it.hold ? 'layers' : 'group', 'Open', () => openGroup(it), { tip: it.hold ? 'Work on what is inside (double-click)' : 'Open the group: work on its parts (double-click)' }));
  if (it && it.type === 'adj' && hasArea(it) && it.fo) row.push(cap('fix', 'Fixed on screen', () => toast('This layer follows an object. Turn the link off first.'), { short: 'Fixed', tip: 'This layer follows an object. Turn the link off first' }));
  if (F.length) row.push(cap('fix', 'Fixed on screen', () => setFixed(L, !fx), { on: fx, short: 'Fixed', tip: 'Fixed on screen: the camera never moves it, like a subtitle' }));
  if (canRun(L)) { const r9 = isRun(L); row.push(cap('runall9', r9 ? 'Only in this scene' : 'Run through all scenes', () => through(L, !r9), { on: r9, short: 'All scenes', tip: r9 ? 'It runs through all scenes. Press to keep it only in this one' : 'Its bar runs through every scene, and it has its own place in each' })); }
  if (n > 1) row.push(cap('group', 'Group', () => groupSel() || toast('Pick at least two things that can be together.'), { tip: 'Group: make these one item (Ctrl+G)' }), cap('nul', 'Null', () => addNull(L), { tip: 'Null: move these together, keep them separate' }), cap('stair', 'One by one', () => emit('onebyone'), { short: '1 by 1', tip: 'They start one after another' }));
  else if (it && free && !open && it.type !== 'fx' && it.type !== 'adj' && it.type !== 'part' && !it.ins && !it.main) row.push(cap('link', it.fo ? 'Following' : 'Follow', (e) => followMenu(e.currentTarget, L), { on: it.fo ? true : null, short: 'Follow', tip: it.fo ? 'It goes along with something. Press to change that' : 'Go along with a null or another item' }));
  if (it && canFocus(it)) row.push(cap('target', 'Focus', () => focusOn(it), { on: focused(it), tip: focused(it) ? 'It is in focus. Press for Focus off from here on' : 'The camera focuses on this from the playhead on. Everything nearer or farther goes soft' }));
  if (n === 2 && pairOf(L)) row.push(cap('layers', 'Inside', putTogether, { tip: 'Put one inside the other: the picture shows only in the words or the shape' }));
  if (it && it.ins) row.push(cap('out', 'Take out', () => takeOut(it), { tip: 'Take it out again, in the same place' }));
  if (it && it.type === 'group') row.push(cap('ungroup', 'Ungroup', () => ungroup(it), { tip: 'Take the group apart. Everything stays where it is' }));
  if (canMorph(it)) row.push(cap('morph', 'Change shape', (e) => emit('reshape', e.currentTarget, it), { on: it.mo ? true : null, short: 'Change', tip: 'Change shape: this shape turns into another one' }));
  if (it && isReal(it)) row.push(cap('ground', 'To ground', (e) => dropMenu(e.currentTarget, it), { short: 'Ground', tip: 'Down to the ground, at once or with a fall' }));
  if (free) row.push(!(it && (it.main || it.caps || it.who)) && cap('cut', 'Split', () => emit('split9'), { tip: 'Split this element at the playhead (Q). Its movement goes on without a jump' }), cap('copy', 'Copy', () => { if (copySel()) { chip = true; toast('Copied. Paste stands here when nothing is selected.'); } }, { tip: 'Copy (Ctrl+C)' }), cap('trash', 'Delete', removeSel, { tip: 'Delete (Del)' }));
  const K = row.filter(Boolean), real = (q) => capB(q.ic, q.name, q.f, q.o); if (out) { K.push(cap('dots', 'More', (e) => { const r = e.currentTarget.getBoundingClientRect(); emit('menu', { x: r.left, y: r.top - 8 }); })); return [head, h('div.sbr', { style: { '--n': String(Math.max(4, K.length)) } }, K.map(real))]; }
  /* the panel: at most six in one row */ const FIRST = ['Open', 'Fixed on screen', 'Group', 'Ungroup', 'Null', 'Inside', 'Take out', 'Follow', 'Following', 'Split', 'Copy', 'Delete'], most = 6, over = K.length > most || K.some((q) => !FIRST.includes(q.name)), main = over ? K.filter((q) => FIRST.includes(q.name)).slice(0, most - 1) : K; if (over) { const D = K.find((q) => q.name === 'Delete'); if (D && !main.includes(D)) main[main.length - 1] = D; } const rest = K.filter((q) => !main.includes(q)), B = main.map(real);
  if (rest.length) B.push(capB('dots', 'More', (e) => { const b = e.currentTarget; menu(b, rest.map((q) => ({ t: q.name, i: q.ic, on: q.o.on, f: () => setTimeout(() => q.f({ currentTarget: b.isConnected ? b : slot }), 0) }))); }, { on: rest.some((q) => q.o.on) ? true : null, tip: 'More: ' + rest.map((q) => q.name).join(', ') }));
  return [head, B.length > 0 && h('div.sbr.one', { style: { '--n': String(Math.max(4, B.length)) } }, B)];
}
/** small steps with a finger, and the helpers of a keyboard: at the top of the Move tab */
export const preciseSec = () => (finger() && !A.space ? h('section.sec.prc', null, h('h4', null, 'Precise'), h('div.sbr', { style: { '--n': '4' } }, step('prev', 'Left a little', -2, 0), step('next', 'Right a little', 2, 0), step('up', 'Up a little', 0, -2), step('down', 'Down a little', 0, 2)), h('div.sbr', { style: { '--n': '4' } }, flip('line', 'Straight', 'minus', 'Moves only across or only up and down'), flip('step', 'Steps', 'stair', 'Turns in steps of 15°'), flip('mid', 'Middle', 'center', 'Grows from its middle'), flip('snap', 'Snap', 'magnet', 'Holds on to the middle of the picture'))) : null);
/** at the lower edge, beside the bar under the picture */
function placeIt() { const st = dock.parentNode, vb = st && st.querySelector('.vb'); if (!st) return; const W = st.clientWidth, used = vb && vb.getClientRects().length ? vb.offsetLeft + vb.offsetWidth : 0; dock.classList.remove('mini'); dock.style.bottom = '10px'; dock.style.right = '12px'; dock.style.left = 'auto'; if (A.space) { dock.style.right = 'auto'; dock.style.left = '12px'; dock.style.bottom = (vb ? vb.offsetHeight : 0) + 20 + 'px'; return; } if (used + dock.offsetWidth + 24 > W) dock.classList.add('mini'); }
for (const n of ['sel', 'change', 'tools', 'space', 'play', 'open', 'mode']) on(n, () => { if (n === 'sel' && A.sel.length === 0 && !clipped()) chip = false; drawSel(); }); on('clip', () => { chip = true; }); on('open', () => { A.many = false; chip = false; });
void icon;
