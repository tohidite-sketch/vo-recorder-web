// The effects, textures, ready-made looks and own looks as small pictures of a coloured card.
import { A, emit } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import { h, icon } from './dom.js';
import { moving, film } from './motion.js';
import { own } from './cards.js';
export const READY = { 'Printed photo': [['color', { sat: 0.6, con: 1.15 }], ['halftone', { cell: 7 }, 'source-over', 0.6], ['grain', { amt: 0.3 }]], 'Old film': [['color', { sat: 0.35, sep: 0.45, con: 1.1 }], ['grain', { amt: 0.45 }], ['ovscratch', { n: 5 }], ['ovdust', {}], ['vig', { a: 0.55 }]], 'Screen glow': [['glow', { r: 80, i: 1 }], ['rgb', { d: 3 }, 'source-over', 0.7]], 'Paper cut-out': [['stroke', { w: 12, col: '#ffffff' }], ['shadow', { d: 14, soft: 22 }]], 'Duotone poster': [['duo', { c1: '#1b1464', c2: '#ffc23d', con: 1.35 }], ['halftone', { cell: 7, mode: 'ink', ink: '#0d0a3a' }, 'multiply', 0.38]], 'Glitch': [['rgb', { d: 14 }], ['wave', { amp: 6, len: 60, sp: 6 }]] };
export const build = (R) => R.map(([type, f, blend, amt]) => ({ id: D.uid('f'), type, on: true, blend: blend || D.FXT2[type].b || 'source-over', amt: amt ?? 1, f: { ...D.fxDefaults(type), ...(type === 'tex' ? { fix: 1 } : {}), ...f } }));
/* a little stronger in the small pictures, so that each one can be seen */
const SHOW = { color: { sat: 1.6, con: 1.25, hue: 60 }, halftone: { cell: 15, mode: 'ink', paper: '#ffffff' }, grain: { amt: 1, size: 3 }, pixel: { s: 24 }, rgb: { d: 14 }, wave: { amp: 14 }, shadow: { d: 26, soft: 22 }, stroke: { w: 12 }, blur: { r: 14 }, heat: { s: 30, up: 0 }, rings: { s: 60, w: 120, ev: 1, sp: 300 }, cctv: { z: 2.4 }, ovdust: { n: 140, size: 0.45, hair: 9 }, ovscratch: { n: 7 } };
export const TEX = { ...Object.fromEntries(Object.entries(D.RTX).map(([k, v]) => ['r:' + k, v[0]])), 'r:dust_dark': 'Dark film dust', 'r:dust_light': 'Light film dust', 'b:canvas': 'Canvas weave', 'b:newsprint': 'Newsprint', 'b:dots': 'Dot pattern', 'b:grunge': 'Grunge', 'b:dust': 'Dust' };
/** a texture as an effect; dust with light specks has to lighten, all others darken */
export const texFx = (k) => ['tex', { k }, k.startsWith('r:') && D.RTX[k.slice(2)] ? D.RTX[k.slice(2)][1] : 'multiply', 0.8];
/* ---- the card with the effects on it. What works on edges gets a smaller card on a plain ground; what works on colours is shown beside the card without it ---- */
const EDGE = { shadow: '#cfd4da', stroke: '#5a626e', glow: '#1c2026' }, HALF = new Set(['color']), PAPER = new Set(['ovdust']), CD = (L) => (L.some((x) => PAPER.has(x.type) || (x.type === 'tex' && L.every((y) => y.type === 'tex') && x.blend !== 'screen')) ? 'p' : L.length === 1 && (L[0].type === 'tex' || L[0].type === 'cctv') ? 'n' : 'a');
function little(L, cd = 'a') {
  const edge = L.map((x) => EDGE[x.type]).find(Boolean), P = M.mkProject({ size: [480, 297], scenes: [M.mkScene({ dur: 12, bg: edge || '#1b1c1f' })] }), one = (o) => M.mkItem('image', 0, 12, { id: 'mini', media: 'cd:' + cd, space: 'screen', size: edge ? 330 : 484, in: { k: 'none', d: 0.3 }, out: { k: 'none', d: 0.3 }, ...o });
  P.items = [one({ layers: L })]; return P;
}
const work = document.createElement('canvas'), MOVES = { has: (k) => k === 'grain' || k === 'wave' || ['heat', 'water', 'rings', 'memory'].includes(k) || !!(D.FXT2[k] && D.FXT2[k].move) };
/** one picture. L: the effects to show on the item */
export function fxPic(L, id) { if (id) return film(id, () => fx1(L)); const e = fx1(L); e._x.fk = 'fx' + JSON.stringify(L.map((x) => ({ ...x, id: 0 }))); return e; }
function fx1(L) {
  const P = little(L.map((x) => ({ ...x, on: true, w: undefined })), CD(L)), half = L.some((x) => HALF.has(x.type)) && L.length === 1, Q = half && little([]), alive = L.some((x) => MOVES.has(x.type) || (x.type === 'tex' && x.f && x.f.boil > 0)), e = moving((g, t) => { const go = (p) => { own.P = p; render(g, p, 0.5 + t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; }; go(P); if (Q) { const w = g.canvas.width, hh = g.canvas.height, c = work; c.width = w; c.height = hh; c.getContext('2d').drawImage(g.canvas, 0, 0); go(Q); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(c, w / 2, 0, w / 2, hh, w / 2, 0, w / 2, hh); g.fillStyle = '#fff'; g.fillRect(w / 2 - 1, 0, 2, hh); } }, alive ? 3 : 1, 0.4); e._x.cd = CD(L); if (!alive) e._x.gap = 900; return e;
}
const FXK = () => Object.entries(D.FXT2).filter(([k]) => k !== 'tex'), texShow = (k) => { const [t, p, b] = texFx(k); return build([[t, { ...p, sc: 2.2 }, b, 1], [t, { ...p, sc: 2.2 }, b, 1]]); };
export const fxFilms = () => [...FXK().map(([k, v]) => ['fx:' + k, () => fx1(build([[k, SHOW[k] || {}, v.bi]]))]), ...Object.keys(TEX).map((k) => ['tex:' + k, () => fx1(texShow(k))]), ...Object.entries(READY).map(([n, R]) => ['ready:' + n, () => fx1(build(R))])];
const isPic = (it) => it.type === 'image' || it.type === 'adj' || it.type === 'map';
/* ---- choosing one ---- */
let open = false, cat = 'fx';
export const picking = () => open; export const setPicking = (v) => { open = v; };
/** add: (effects, name) puts them on the item. mine: own looks. pickPic: opens the list of the person's pictures */
export function picker(it, { add, mine, pickPic, tools }) {
  const tile = (n, L, f, real, id) => h('div.mvt', null, h('button', { type: 'button', title: n, onclick: f || (() => add(real || L, n)) }, L ? fxPic(L, id) : h('i.mv0', null, icon('img')), h('span', null, n)));
  const T = { fx: ['Effects', () => FXK().map(([k, v]) => tile(v.n, build([[k, SHOW[k] || {}, v.bi]]), null, build([[k, {}, isPic(it) && v.bi, v.a]]), 'fx:' + k))], tex: ['Textures', () => [...Object.entries(TEX).map(([k, n]) => tile(n, texShow(k), null, build([texFx(k)]), 'tex:' + k)), tile('Use my own picture', null, pickPic)]], look: ['Ready looks', () => Object.entries(READY).map(([n, R]) => tile(n, build(R), null, null, 'ready:' + n))], ...(mine.length ? { mine: ['My own', () => mine.map((p) => tile(p.name, p.L.map((x) => ({ ...structuredClone(x), id: D.uid('f') }))))] } : {}) };
  if (!T[cat]) cat = 'fx'; return h('div.fxpick', null, h('div.cats', null, Object.entries(T).map(([k, [n]]) => h('button', { type: 'button', cls: k === cat ? 'on' : '', onclick: () => { cat = k; emit('sel'); } }, n))), h('div.mvg.tr', null, T[cat][1]()), cat === 'mine' && tools);
}
