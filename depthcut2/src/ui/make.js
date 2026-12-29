// New things for the timeline: everything the Add tab can place at the playhead.
import { A, commit, newSpan, select, emit, hooks, item } from './state.js';
import { toast } from './dom.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { view_ as view, setEnv } from '../pack/env.js';
import { marksOf, MSTY } from '../pack/marks.js';
import { geom, render } from '../render/frame.js';
import { fixItem, mkHL } from '../pack/upgrade.js';
import { newModel } from '../pack/model.js';
import { setFree } from './selbar.js';
import { LIGHTS, mkLt } from '../render/light.js';
import { HL9 } from '../render/hl9.js';
export { mkHL };
export const sync = (it) => { setEnv({ P: A.P }); D.charSync(view(it)); };
/** put a new item on the timeline and select it */
export function put(it, label) { fixItem(it); it.start = M.t3(it.start); it.end = M.t3(it.end); if (it.type === 'char') sync(it); A.P.items.push(it); setFree(it); select([it.id]); A.fresh = { id: it.id, t: A.t }; commit(label || 'Added ' + (it.name || 'an item').toLowerCase()); emit('added'); return it; }
const span = (d) => { const [a, b] = newSpan(); return [a, d ? Math.min(b, a + d) : b]; };
export const shape = (k, name) => { const [a, b] = span(); return put(M.mkItem('shape', a, b, { shape: k, name, space: 'screen', size: k === 'line' ? 700 : 420, ...(D.OPENSH.includes(k) ? { sh: D.mkSh(k, { sc: '#f2b705' }) } : {}) }), 'Added a shape'); };
export function text(o = {}, tx = {}, look = {}) { const [a, b] = span(); return put(M.mkItem('text', a, b, { text: 'Your title', ...o, tx, look: { shadow: 0.4, ...look } }), 'Added text'); }
/** a country or a state as a shape */
export const land = (name, sh) => { const [a, b] = span(), [W, H] = A.P.size; return put(M.mkItem('shape', a, b, { shape: 'land', name, space: 'screen', size: Math.round(Math.min(W * 0.5, (H * 0.78) / sh.asp)), sh: D.mkSh('land', { ...sh, sw: 0 }) }), 'Added ' + name); };
/** a light, at the playhead */
export function light(k) { const [a, b] = span(k === 'flash' ? 1.2 : 0), [W, H] = A.P.size, d = LIGHTS[k][2], q = W / 1920, full = d.full; return put(M.mkItem('light', a, b, { name: LIGHTS[k][0], space: 'screen', size: Math.round(full ? W : d.size * q), lt: { ...mkLt(k), ...(full ? { asp: M.r3(H / W) } : {}) }, a: k === 'spot' ? { y: 0.52 } : {} }), 'Added a light'); }
/** a hand-drawn mark; pts are around the item's own centre */
const MKT = { circle: 0.8, circle2: 1.2, box: 0.9, brack: 0.7, star: 1, wave: 0.8, scrub: 0.8, line2: 0.7, cross: 0.5, tick: 0.45, rays: 0.5, strike: 0.35 };
/** the strokes of a ready mark: the first one, and the others after it */
export const strokes = (kind, hw) => { const [pts, ...more] = marksOf(kind, hw); return more.length ? { pts, more } : { pts }; };
export function mark(kind, pts, at, name) { const [a, b] = span(), hl = kind === 'hl', st = A.pen.mst && MSTY[A.pen.mst] ? A.pen.mst : 'bold', it = M.mkItem('mark', a, b, { name: name || D.MKN[kind], mk: { kind, ...(pts ? { pts } : strokes(kind)), color: hl ? '#ffe01f' : st === 'chalk' ? '#ffffff' : A.pen.mark || '#ff2a1c', ...(hl ? { w: 50, ink: 'marker' } : MSTY[st][1]), din: MKT[kind] || 0.55 }, a: at || {}, look: hl ? { blend: 'multiply' } : {}, space: 'screen' }); fixItem(it); if (hl) onDark(it); return put(it, 'Added a mark'); }
/** a highlighter looks at what lies under it: on something dark it glows and turns light words dark, on paper it works like ink */
hooks.under = () => { const it = item(); if (it && it.type === 'mark' && it.mk && it.mk.kind === 'hl') onDark(it); };
export function onDark(it) { try { if (it.mk.bg) { if (it.mk.bg === 'dark') it.mk.dk = 1; else delete it.mk.dk; return; } const P = A.P, t = Math.max(it.start, Math.min(it.end - 1e-3, A.t)), G = geom(P, it, t, A.media), k = 160 / P.size[0], c = document.createElement('canvas'); c.width = 160; c.height = Math.round(P.size[1] * k); const was = it.hidden; it.hidden = true; try { render(c.getContext('2d', { willReadFrequently: true }), P, t, { media: A.media, draft: true, thumb: true, mbl: 0 }); } finally { if (was) it.hidden = was; else delete it.hidden; } const w = Math.max(2, G.hw * G.sc * k * 1.6), h = Math.max(2, G.hh * G.sc * k), x = Math.round(Math.max(0, G.X * k - w / 2)), y = Math.round(Math.max(0, G.Y * k - h / 2)), d = c.getContext('2d').getImageData(x, y, Math.round(w), Math.round(h)).data; const L = []; for (let i = 0; i < d.length; i += 4) L.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255); L.sort((a, b) => a - b); /* the words are the smaller part, so the middle value is what lies behind them */ const dk = L[L.length >> 1] < 0.68; if (!!it.mk.dk !== dk) { if (dk) it.mk.dk = 1; else delete it.mk.dk; return true; } } catch (e) { console.warn('highlighter', e); } return false; }
export function callout(kind) { if (kind === 'contrast') return emit('selpart', { spot: 1 }); const big = kind === 'big'; if (big) kind = 'label'; const [a, b] = span(), W = A.P.size[0], k = W / 1920, z = (n) => Math.round(n * k), C = { focus: { pts: [[-420 * k, -60 * k], [420 * k, 60 * k]], rad: z(320) }, text: { text: 'The court said the order was *not valid* and set it aside.', tw: z(1100), fs: z(70) }, rings: { text: 'Water rose to 5 feet', r1: z(330), pole: z(260), fs: z(46) }, tape: { text: '26 July 2005', fs: z(66) }, label: big ? { st: 'big', text: 'Dabbawala', sub: 'Mumbai, 26 July 2005', fs: z(118), tx: z(-760), ty: 0 } : { text: 'Name or thing', sub: 'A second line for a short fact', fs: z(56), tx: z(-560), ty: z(190) } }; return put(M.mkItem('callout', a, b, { name: big ? 'Big label' : D.CON[kind], co: D.cleanCo({ v: 2, kind, ...C[kind] }), space: 'screen', out: { k: 'fade', d: 0.4 }, a: { tape: { x: 0.74, y: 0.78 }, rings: { x: 0.7, y: 0.74 }, label: { x: big ? 0.73 : 0.72, y: big ? 0.5 : 0.36 } }[kind] || {} }), 'Added a callout'); }
export function character(o = {}) { const [a, b] = span(); return put(M.mkItem('char', a, b, { name: 'Character', size: Math.round(A.P.size[1] * 0.72), a: { x: 0.5, y: 0.54 }, cb: { parts: [] }, rig: { kind: 'parts', mode: 'place', show: true }, ...structuredClone(o) }), 'Added a character'); }
/** a big model says so once, in plain words */
function heavy(name) { const I = A.media.get(name)?.m3?.info; if (!I) return; const big = I.mb > 300, many = I.tris > 1500000; if (big || many) setTimeout(() => toast(`This 3D object is heavy (${[big && `about ${I.mb} MB of pictures`, many && `${(I.tris / 1e6).toFixed(1)} million triangles`].filter(Boolean).join(', ')}). ${I.light ? 'You edit with a lighter copy, and the finished video uses the full one.' : 'It may play slowly on a tablet.'}`), 900); }
export function modelItem(name, m3 = {}) { heavy(name); const [a, b] = span(); return put(M.mkItem('image', a, b, { name: name.replace(/\.glb$/i, ''), media: name, size: A.P.size[0], space: 'world', m3: newModel({ ...m3, real: true }) }), 'Added a 3D model'); }
export function animItem(name, title, meta = {}) { const a = A.media.get(name), t = M.frame(A.P, Math.min(A.t, M.total(A.P) - 0.1)), d = (a && a.dur) || 4, k = a && a.w ? Math.min(A.P.size[0], (A.P.size[1] * a.w) / a.h) : A.P.size[0]; return put(M.mkItem('image', t, M.r3(t + d), { name: title || 'Animation', media: name, size: Math.round(k), space: 'screen', ...meta }), 'Added an animation'); }
/** a new highlight as it starts: k9 is its kind. On light letters the paper is dark, so that they can be read */
export const newHL = (it, k9 = 'rim', o = {}) => { const d = HL9[k9][2], light = it.type === 'text' && /^#[c-f].[c-f].[c-f]./i.test(it.color || ''); return mkHL({ edge: 'none', ov: 'none', spot: 'none', k9, w9: 1, ...d, ...(light && (k9 === 'sticker' || k9 === 'lift') ? { c: '#1d1d1f' } : {}), ...o }); };
export const highlight = (it, k9, o) => { it.hl = [...(it.hl || []), newHL(it, k9, o)]; commit('Added a highlight'); };
export const layer = (it, type) => { const T = D.FXT2[type]; it.layers = [...(it.layers || []), { id: D.uid('f'), type, on: true, blend: T.b || 'source-over', amt: 1, f: { ...D.fxDefaults(type), ...(type === 'tex' ? { fix: 1 } : {}) } }]; commit('Added ' + T.n.toLowerCase()); };

/* ---- the main video ---- */
export function mainVideo(name) { const a = A.media.get(name); if (!a || a.kind !== 'video') return; A.P.main = { media: name, vol: 1, pcs: [{ t: 0, s: 0, d: M.r3(a.dur), r: 1, v: 1 }], off: {} }; A.P.items = A.P.items.filter((i) => !i.main); commit('Set the main video'); emit('rows'); }
export function dropMain() { A.P.main = null; commit('Removed the main video'); }
/** the pieces of a clip and where the playhead is in them */
export function piecesOf(it, make) { if (it.main) return { pcs: A.P.main.pcs, u: A.t }; const a = A.media.get(it.media); if (!it.pcs) { if (!make) return null; it.pcs = [{ t: 0, s: 0, d: M.r3((a && a.dur) || it.end - it.start + (it.trim || 0)), r: 1, v: 1 }]; } return { pcs: it.pcs, u: A.t - it.start + (it.trim || 0) }; }
