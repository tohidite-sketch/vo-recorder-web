// The effects, textures, ready-made looks and own looks as small pictures of the person's own item.
import { A, emit } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render, geom } from '../render/frame.js';
import { setEnv } from '../pack/env.js';
import { h, icon } from './dom.js';
import { moving, mini } from './motion.js';
import { own } from './transview.js';
import { under } from './airview.js';
export const READY = { 'Printed photo': [['color', { sat: 0.6, con: 1.15 }], ['halftone', { cell: 7 }, 'source-over', 0.6], ['grain', { amt: 0.3 }]], 'Old film': [['color', { sat: 0.35, sep: 0.45, con: 1.1 }], ['grain', { amt: 0.45 }], ['ovscratch', { n: 5 }], ['ovdust', {}], ['vig', { a: 0.55 }]], 'Screen glow': [['glow', { r: 80, i: 1 }], ['rgb', { d: 3 }, 'source-over', 0.7]], 'Paper cut-out': [['stroke', { w: 12, col: '#ffffff' }], ['shadow', { d: 14, soft: 22 }]], 'Duotone poster': [['duo', { c1: '#1b1464', c2: '#ffc23d', con: 1.35 }], ['halftone', { cell: 7, mode: 'ink', ink: '#0d0a3a' }, 'multiply', 0.38]], 'Glitch': [['rgb', { d: 14 }], ['wave', { amp: 6, len: 60, sp: 6 }]] };
export const build = (R) => R.map(([type, f, blend, amt]) => ({ id: D.uid('f'), type, on: true, blend: blend || D.FXT2[type].b || 'source-over', amt: amt ?? 1, f: { ...D.fxDefaults(type), ...(type === 'tex' ? { fix: 1 } : {}), ...f } }));
/* a little stronger in the small pictures, so that each one can be seen */
const SHOW = { color: { sat: 1.6, con: 1.25, hue: 60 }, halftone: { cell: 15, mode: 'ink', paper: '#ffffff' }, grain: { amt: 1, size: 3 }, pixel: { s: 24 }, rgb: { d: 14 }, wave: { amp: 14 }, shadow: { d: 26, soft: 22 }, stroke: { w: 12 }, blur: { r: 14 } };
export const TEX = { ...Object.fromEntries(Object.entries(D.RTX).map(([k, v]) => ['r:' + k, v[0]])), 'r:dust_dark': 'Dark film dust', 'r:dust_light': 'Light film dust', 'b:canvas': 'Canvas weave', 'b:newsprint': 'Newsprint', 'b:dots': 'Dot pattern', 'b:grunge': 'Grunge', 'b:dust': 'Dust' };
/** a texture as an effect; dust with light specks has to lighten, all others darken */
export const texFx = (k) => ['tex', { k }, k.startsWith('r:') && D.RTX[k.slice(2)] ? D.RTX[k.slice(2)][1] : 'multiply', 0.8];
/* ---- the item itself, alone in a small project ---- */
let frame = null, last = null;
/** the picture a video shows now */
function shot(it) { const a = A.media.get(it.media), v = a && a.el; if (!v || !v.videoWidth || v.readyState < 2) return null; const k = Math.min(1, 420 / v.videoWidth), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch { return null; } return c; }
function base(it) {
  if (it.type === 'adj') { own.pics['prev:v'] = under(); return { ...M.mkItem('image', 0, 12, { media: 'prev:v', space: 'screen', depth: 0 }), size: 300 }; }
  const a = it.media && A.media.get(it.media), key = it.id + (a && a.kind); if (frame && last === key) return frame; last = key; queueMicrotask(() => { frame = last = null; });
  if (it.type === 'image' && a && a.kind === 'video' && !it.who) { const c = shot(it); if (c) { own.pics['prev:v'] = c; return (frame = { ...M.mkItem('image', 0, 12, { media: 'prev:v', space: 'screen', depth: 0 }), a: { ...M.mkItem('image', 0, 1).a }, size: 300 * Math.min(1, (260 * c.width) / c.height / 300) }); } }
  return (frame = it);
}
/** maps, charts, drawings, models: the thing itself, brought to the middle and made to fit */
const plainKind = (it) => it.type === 'adj' || it.type === 'group' || (it.type === 'text' && !it.caps) || (it.type === 'image' && !it.m3) || (it.type === 'shape' && it.sh && it.shape !== 'line' && it.shape !== 'pen') || it.who || it.caps;
function itself(it, L) {
  const [w, hh] = A.P.size, len = it.end - it.start, u = Math.max(Math.min(A.t, it.end) - it.start, len * 0.7), P = M.mkProject({ size: [w, w * 104 / 168], scenes: [M.mkScene({ dur: 12, bg: '#2b2d32' })] }), n = { ...it, id: 'mini', parent: null, fo: null, fp: null, lp: null, on: null, stick: null, k: {}, hl: null, start: 0, end: 12, trim: (it.trim || 0) + u, space: 'screen', depth: 0, in: { k: 'none', d: 0.3 }, out: { k: 'none', d: 0.3 }, a: { ...M.valuesAt(it, it.start + u), x: 0.5, y: 0.5, op: 1, rot: 0, sc: 1 }, look: { ...it.look, glow: 0 }, layers: L.map((x) => ({ ...x, f: Object.fromEntries(Object.entries(x.f).map(([k, v]) => { const r = D.FXT2[x.type].p.find((q) => q[0] === k); return [k, r && r[7] === 'px' ? v * (w / 480) : v]; })) })) };
  P.items = [n]; setEnv({ P, st: M.starts(P) }); const G = geom(P, n, 0.4, A.media); n.a.sc = G && G.hw > 1 ? Math.min((w * 0.42) / G.hw, (P.size[1] * 0.42) / G.hh) : 1; void hh; setEnv({ P: A.P, st: M.starts(A.P) }); return P;
}
function little(it, L) {
  if (!plainKind(it)) return itself(it, L);
  const P = mini(base(it), () => ({ layers: L })), n = P.items.find((x) => x.id === 'mini'); n.a = { ...n.a, x: 0.5, y: 0.5 }; if (n.look && it.type !== 'group') n.look = { ...n.look, glow: 0, half: 0, tex: undefined, rough: undefined }; return P;
}
const MOVES = { has: (k) => k === 'grain' || k === 'wave' || !!(D.FXT2[k] && D.FXT2[k].move) };
/** one picture. L: the effects to show on the item */
export function fxPic(it, L) {
  const P = little(it, L.map((x) => ({ ...x, on: true, w: undefined }))), alive = L.some((x) => MOVES.has(x.type) || (x.type === 'tex' && x.f && x.f.boil > 0)), e = moving((g, t) => { own.P = P; render(g, P, 0.5 + t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; }, 8, 0.4); if (!alive) e._x.gap = 900; return e;
}
const isPic = (it) => it.type === 'image' || it.type === 'adj' || it.type === 'map';
/* ---- choosing one ---- */
let open = false, cat = 'fx';
export const picking = () => open; export const setPicking = (v) => { open = v; };
/** add: (effects, name) puts them on the item. mine: own looks. pickPic: opens the list of the person's pictures */
export function picker(it, { add, mine, pickPic, tools }) {
  const tile = (n, L, f, real) => h('div.mvt', null, h('button', { type: 'button', title: n, onclick: f || (() => add(real || L, n)) }, L ? fxPic(it, L) : h('i.mv0', null, icon('img')), h('span', null, n)));
  const T = { fx: ['Effects', () => Object.entries(D.FXT2).filter(([k]) => k !== 'tex').map(([k, v]) => tile(v.n, build([[k, SHOW[k] || {}, isPic(it) && v.bi]]), null, build([[k, {}, isPic(it) && v.bi, v.a]])))], tex: ['Textures', () => [...Object.entries(TEX).map(([k, n]) => { const [t, p, b] = texFx(k); return tile(n, build([[t, { ...p, sc: 2.2 }, b, 1]]), null, build([texFx(k)])); }), tile('Use my own picture', null, pickPic)]], look: ['Ready looks', () => Object.entries(READY).map(([n, R]) => tile(n, build(R)))], ...(mine.length ? { mine: ['My own', () => mine.map((p) => tile(p.name, p.L.map((x) => ({ ...structuredClone(x), id: D.uid('f') }))))] } : {}) };
  if (!T[cat]) cat = 'fx'; return h('div.fxpick', null, h('div.cats', null, Object.entries(T).map(([k, [n]]) => h('button', { type: 'button', cls: k === cat ? 'on' : '', onclick: () => { cat = k; emit('sel'); } }, n))), h('div.mvg.tr', null, T[cat][1]()), cat === 'mine' && tools);
}
