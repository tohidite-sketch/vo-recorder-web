// The list of effects as small pictures of a coloured card, the way it is shown in the panel and in the Add tab.
import { A, emit } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import { mkHL } from '../pack/upgrade.js';
import { BEHIND, HL9 } from '../render/hl9.js';
import { h, icon } from './dom.js';
import { moving, film } from './motion.js';
import { own } from './cards.js';
import { groups, flat, build, TEX, texFx, READY } from './fxlist.js';
export { build, TEX, texFx, READY };
const none = { in: { k: 'none', d: 0.3 }, out: { k: 'none', d: 0.3 } }, scene = (bg) => M.mkProject({ size: [480, 297], scenes: [M.mkScene({ dur: 12, bg: bg || '#1b1c1f' })] }), one = (o) => M.mkItem('image', 0, 12, { id: 'mini', media: 'cd:a', space: 'screen', size: 484, ...none, ...o });
/* these begin with the item, so their film does too; the others are looked at half a second in */
const FRESH = new Set(['splash', 'soak', 'drips', 'dustup', 'blast', 'gun', 'holes', 'palm', 'inkw', 'inkb', 'paint', 'glass', 'bars']), MOVES = (x) => (x.f && x.f.mv > 0) || x.type === 'grain' || x.type === 'wave' || !!(D.FXT2[x.type] && D.FXT2[x.type].move) || (x.type === 'tex' && x.f && x.f.boil > 0);
/** a printed page, for the pens */
const page = () => { if (own.pics['fx:page']) return; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 672; c.height = 416; g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, 672, 416); g.fillStyle = '#1f1c18'; g.font = '800 56px "Hanken Grotesk",sans-serif'; g.textBaseline = 'middle'; g.fillText('What the bank said', 46, 74); g.font = '600 40px "Hanken Grotesk",sans-serif'; ['The papers were never', 'real, and 500 crore', 'left in a single week.'].forEach((t, i) => g.fillText(t, 46, 172 + i * 78)); own.pics['fx:page'] = c; };
const strips = new Map(), strip = (k) => { let i = strips.get(k); if (!i) { i = new Image(); i.src = `assets/ov/${k}.webp`; strips.set(k, i); } return i; };
const alone = (P) => (g, t) => { own.P = P; render(g, P, t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; };
/** footage: a strip of pictures of it over the night card */
function clip1(k) { const foot = strip(k), e = moving((g, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(own.get('cd:n').el, 0, 0, 168, 104); if (!foot.complete || !foot.naturalWidth) return false; g.globalCompositeOperation = 'screen'; for (let i = k.startsWith('vhs') ? 3 : 1; i > 0; i--) g.drawImage(foot, (Math.floor(t * 4) % 12) * 176, 4, 176, 109, 0, 0, 168, 104); g.globalCompositeOperation = 'source-over'; return undefined; }, 3, 0.9); e._x.cd = 'n'; return e; }
function hl1(k) {
  const part = HL9[k][1], P = scene('#1b1c1f'); if (part) { const pen = ['marker', 'ring', 'under'].includes(k), S = 484 / 672, r = (x, y, w, q, kind = 'rect') => ({ kind: 'shape', k: kind, x: (x - 336) * S, y: (y - 208) * S, w: w * S, h: q * S }); if (pen) page(); P.items = [one({ media: pen ? 'fx:page' : 'cd:a', hl: [mkHL({ edge: 'none', ov: 'none', k9: k, w9: pen ? 1.7 : 1.2, region: pen ? r(154, 222, 216, 52) : k === 'sweep' ? null : r(420, 44, 190, 212, 'ellipse') })] })]; } else P.items = [one({ media: 'cd:n' }), M.mkItem('shape', 0, 12, { shape: 'star', size: 168, color: '#e2583e', sh: D.mkSh('star', { pts: 5 }), space: 'screen', ...none, hl: [mkHL({ edge: 'none', ov: 'none', k9: k, w9: k === 'back' ? 1 : 1.25, bg: k === 'back' ? 1 : 0.35 })] })];
  const e = moving(alone(P), 3, 2); e._x.cd = part ? 'a' : 'n'; return e;
}
/** one entry of the list as a small moving picture. A little stronger than it starts, so that it can be seen in this size */
function fx1(x) {
  if (x.clip) return clip1(x.clip); if (x.hl) return hl1(x.hl);
  const L = build(x.show || x.R), cd = String(x.cd || 'a'), k = cd[0], bg = cd.slice(1), P = scene(bg || '#1b1c1f'), wn = L[0] && D.FXT2[L[0].type] && D.FXT2[L[0].type].worn ? L[0].type : '', fresh = L.some((q) => FRESH.has(q.type)), alive = L.some(MOVES), half = k === 'h';
  if (k === 't') P.items = [M.mkItem('text', 0, 12, { text: wn ? 'INK' : 'Stamp', size: wn ? (wn === 'wtype' ? 190 : 236) : 128, color: wn === 'wtype' ? '#23212a' : wn ? '#be2218' : '#b21217', ...(wn ? { tx: { ...M.TX(), font: wn === 'wtype' ? 'Courier Prime' : 'Anton', weight: wn === 'wtype' ? 700 : 400 }, a: { x: 0.5, y: wn === 'wtype' ? 0.56 : 0.62 } } : {}), space: 'screen', ...none, layers: L })]; else P.items = [one({ media: 'cd:' + ('pn'.includes(k) ? k : k === 'k' ? 'n' : 'a'), size: k === 'e' ? 330 : k === 'b' ? 400 : 484, layers: L })];
  const go = alone(P), Q = half && scene(); if (Q) Q.items = [one({})]; const e = moving((g, t) => { go(g, (fresh ? 0.02 : 0.5) + t); if (Q) { const w = g.canvas.width, hh = g.canvas.height, c = work; c.width = w; c.height = hh; c.getContext('2d').drawImage(g.canvas, 0, 0); alone(Q)(g, 0.5 + t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(c, w / 2, 0, w / 2, hh, w / 2, 0, w / 2, hh); g.fillStyle = '#fff'; g.fillRect(w / 2 - 1, 0, 2, hh); } }, alive ? 3 : 1, fresh ? 2.2 : 0.4);
  e._x.cd = 'pn'.includes(k) ? k : k === 'k' ? 'n' : 'a'; if (!alive) e._x.gap = 900; return e;
}
const work = document.createElement('canvas');
export const fxPic = (x) => (x.id ? film(x.id, () => fx1(x)) : (() => { const e = fx1(x); e._x.fk = 'fx' + JSON.stringify(x.R); return e; })());
export const fxFilms = () => flat().map((x) => [x.id, () => fx1(x)]);
const isPic = (it) => !it || it.type === 'image' || it.type === 'adj' || it.type === 'map';
/** the effects of one entry, ready to be put on it */
export const fxOf = (x, it) => (x.L ? x.L.map((q) => ({ ...structuredClone(q), id: D.uid('f') })) : build(x.R.map((r, i) => (i === 0 && x.bi && isPic(it) ? [r[0], r[1], x.bi, r[3]] : r)), x.rd));
/* ---- choosing one ---- */
let open = false, cat = 'ready'; try { cat = localStorage.getItem('dc2-fxcat') || cat; } catch { /* the first group */ }
export const picking = () => open; export const setPicking = (v, c) => { open = v; if (c) cat = c; };
/** the groups to choose from and what is in the one that is open. pick: (entry), tile: how one looks, mine: own looks, pickPic: opens the list of the person's pictures, redo: draws it again */
export function picker(it, { pick, mine, pickPic, tools, tile, grid, redo }) {
  const G0 = groups(), G = it && it.plate ? { ...G0, hl: [G0.hl[0], Object.fromEntries(Object.entries(G0.hl[1]).map(([n, L]) => [n, L.filter((x) => !BEHIND.has(x.hl))]))] } : G0, T = { ...Object.fromEntries(Object.entries(G).map(([k, [n]]) => [k, n])), ...(mine.length ? { mine: 'My own' } : {}) }, one9 = tile || ((n, f, im, ic) => h('div.mvt', null, h('button', { type: 'button', title: n, onclick: f }, im || h('i.mv0', null, icon(ic || 'img')), h('span', null, n)))), rows9 = grid || ((...k) => h('div.mvg.tr', null, k)), L = (Q) => rows9(Q.map((x) => one9(x.n, (e) => pick(x, e), fxPic(x), 'fx')));
  if (!T[cat]) cat = 'ready'; const go = redo || (() => emit('sel')), body = cat === 'mine' ? [rows9(mine.map((p) => { const x = { n: p.name, L: p.L, R: p.L.map((q) => [q.type, q.f, q.blend, q.amt]) }; return one9(p.name, (e) => pick(x, e), fxPic(x), 'fx'); })), tools] : Array.isArray(G[cat][1]) ? [L(G[cat][1]), cat === 'paper' && pickPic && rows9(one9('Use my own picture', pickPic, null, 'img'))] : Object.entries(G[cat][1]).map(([n, Q]) => [h('div.sub', null, n), L(Q)]);
  if (tile) return h('div.fxpick.inadd', null, h('div.pad', null, h('select.sel', { 'aria-label': 'Kind of effect', onchange: (e) => { cat = e.target.value; try { localStorage.setItem('dc2-fxcat', cat); } catch { /* not remembered */ } go(); } }, Object.entries(T).map(([k, n]) => h('option', { value: k, selected: k === cat }, n)))), body);
  return h('div.fxpick', null, h('div.cats', null, Object.entries(T).map(([k, n]) => h('button', { type: 'button', cls: k === cat ? 'on' : '', onclick: () => { cat = k; try { localStorage.setItem('dc2-fxcat', k); } catch { /* not remembered */ } go(); } }, n))), body);
}
/** every entry, for the search in the Add tab */
export const everyFx = () => flat();
