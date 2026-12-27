// The mask layer: an area marked on the picture, with a row of its own on the timeline. What is chosen for it changes only what lies inside.
import { A, on, emit, commit, newSpan, select } from './state.js';
import * as M from '../core/model.js';
import { START, putShape, keyHere, keyShape, tidy } from '../core/mask.js';
import { btn, h, menu, toast } from './dom.js';
import { hint, gap } from './controls.js';
import { editNodes, flat } from './nodes.js';
import { put } from './make.js';
const r4 = (v) => Math.round(v * 1e4) / 1e4, now = () => M.frame(A.P, A.t); let waits = null;
const WAYS = [['ellipse', 'Oval', 'oval', {}], ['rect', 'Box', 'rect', {}], ['lasso', 'Draw around it', 'pen', { by: 'draw' }], ['lasso', 'Point by point', 'path', { by: 'points' }]];
const start = (it, w) => { waits = it.ar && it.ar.k ? null : it.id; emit('mode', { k: 'region', id: it.id, how: w[0], ar: 1, ...w[3] }); };
/** a mask that is not drawn goes away again */
on('mode', (m) => { if (!waits || (m && m.id === waits)) return; const id = waits; waits = null; setTimeout(() => { const it = M.byId(A.P, id); if (!it || (it.ar && it.ar.k) || (it.layers || []).length) return; A.P.items = A.P.items.filter((x) => x !== it); select([]); commit('No mask'); }, 0); });
/** a new mask: first what shape, then it is drawn on the picture */
export function newMask(w) { const [a, b] = newSpan(), it = M.mkItem('adj', a, b, { name: 'Mask', space: 'screen', size: Math.round(A.P.size[1] * 0.6), ar: null, layers: [] }); it.in = { k: 'none', d: 0.3 }; it.out = { k: 'none', d: 0.3 }; put(it, 'Added a mask'); const C = A.P.items.filter((x) => x.caps); if (C.length) A.P.items = [...A.P.items.filter((x) => !x.caps), ...C]; start(it, w); return it; }
export const maskMenu = (p) => menu(p, WAYS.map((w) => ({ t: w[1], i: w[2], f: () => newMask(w) })));
export const maskTiles = (tile) => [tile('Mask an area', () => maskMenu({ x: innerWidth / 2 - 90, y: innerHeight / 3 }), null, 'mask')];
/** the area that was drawn, in the item's own pixels; B: { G, to } of the item */
export function maskTo(it, reg, B) {
  const [W, H] = A.P.size, old = it.ar || {}, moves = Object.keys(it.k).some((q) => q[0] !== '~'), N = reg.kind === 'path' ? reg.nodes : null; let b;
  if (N) { const L = flat(N), X = L.map((p) => p[0]), Y = L.map((p) => p[1]); b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; } else b = [reg.x, reg.y, reg.x + reg.w, reg.y + reg.h]; const w = Math.max(4, b[2] - b[0]), hh = Math.max(4, b[3] - b[1]), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], k = N ? 'free' : reg.k === 'rect' ? 'box' : 'oval', stay = old.k && (moves || (it.k['~ar.m'] || []).length);
  it.ar = { asp: 1, soft: 0.12, ...old, k }; const m = stay ? [0, 0, B.G.hw, B.G.hh] : [...c, w / 2, hh / 2]; if (!stay) { const q = B.to(...c); Object.assign(it.a, { x: r4(q[0] / W), y: r4(q[1] / H), sc: 1, rot: 0, sx: 1, sy: 1 }); it.size = Math.round(w * B.G.sc); it.ar.asp = r4(hh / w); }
  if (N) { if (!it.ar.sh) it.ar.sh = [START.oval()]; putShape(it, now(), N.map((n) => ({ x: (n.x - m[0]) / m[2], y: (n.y - m[1]) / m[3], ix: n.ix / m[2], iy: n.iy / m[3], ox: n.ox / m[2], oy: n.oy / m[3] }))); }
  waits = null; emit('mode', null); commit('Marked the area'); select([it.id]); emit('tab', 'look'); if (!(it.layers || []).length && it.type === 'adj') toast('Now choose what happens inside it: a ready look, or effects one by one.', 5200);
}
/** what the panel shows for a shape of one's own */
export function shapeSec(it) {
  const T = it.k['~ar.m'] || [], k = keyHere(it, now()), again = (e) => menu(e.currentTarget, WAYS.slice(2).map((w) => ({ t: w[1], i: w[2], f: () => start(it, w) })));
  return [gap(), h('div.row', null, btn('Edit its points', () => editNodes(it.id, 'ar'), '', 'path'), btn('Draw it again', again, 'ghost', 'pen')), h('div.row', { style: { marginTop: '8px' } }, btn(k ? 'Remove this shape keyframe' : 'Keyframe its shape here', () => { if (A.t < it.start || A.t > it.end) return toast('Move the playhead onto the mask first.'); keyShape(it, now()); commit(k ? 'Removed a keyframe' : 'Keyframe of the shape'); }, k ? 'key' : 'ghost', 'key')), hint(T.length ? `Its shape has ${T.length} keyframe${T.length > 1 ? 's' : ''}. Go to another moment and edit its points: that makes the next one, and the shape glides over.` : 'To follow something that changes its form: keyframe the shape here, go on in time and edit its points.')];
}
/** from an oval or a box to a shape of one's own that begins the same */
export const toFree = (it) => { const o = it.ar || {}; it.ar = { asp: 1, soft: 0.25, ...o, k: 'free', sh: o.sh && o.sh.length ? o.sh : [START[o.k === 'box' ? 'box' : 'oval']()], m: o.m || 0 }; };
on('change', () => { for (const x of A.P.items) if (x.ar && x.ar.sh) tidy(x); });
