// New things for the timeline: everything the Add tab can place at the playhead.
import { A, commit, newSpan, select, emit } from './state.js';
import { toast } from './dom.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { view_ as view, setEnv } from '../pack/env.js';
import { marksOf } from '../pack/marks.js';
import { fixItem, mkHL } from '../pack/upgrade.js';
import { newModel } from '../pack/model.js';
import { setFree } from './selbar.js';
import { LIGHTS, mkLt } from '../render/light.js';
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
export function mark(kind, pts, at, name) { const [a, b] = span(), hl = kind === 'hl'; return put(M.mkItem('mark', a, b, { name: name || D.MKN[kind], mk: { kind, ...(pts ? { pts } : strokes(kind)), color: hl ? '#ffd21f' : A.pen.mark || '#e0322a', w: hl ? 34 : 10, ink: A.pen.mink || 'marker', din: MKT[kind] || 0.55 }, a: at || {}, look: hl ? { blend: 'multiply' } : {}, space: 'screen' }), 'Added a mark'); }
export function callout(kind) { const [a, b] = span(), W = A.P.size[0], k = W / 1920, C = { contrast: { pts: [[-300, -170], [300, -170], [320, 0], [300, 170], [-300, 170], [-320, 0]].map((p) => p.map((v) => v * k)) }, focus: { pts: [[-420 * k, -60 * k], [420 * k, 60 * k]] }, text: { text: 'The court said the order was *not valid* and set it aside.', tw: 900 * k }, rings: {}, tape: { text: '12 June 1975' }, label: { text: 'What this is' } }; return put(M.mkItem('callout', a, b, { name: D.CON[kind], co: { kind, ...C[kind] }, space: 'screen', a: kind === 'tape' ? { x: 0.7, y: 0.75 } : {} }), 'Added a callout'); }
export function atmosphere(kind, o = {}, name) { const i = M.sceneAt(A.P, A.t), a = M.starts(A.P)[i], P = A.P; const it = M.mkItem('fx', a, a + P.scenes[i].dur, { name: name || D.OVN[kind], ov: { kind, amt: (D.FXO[kind] || {}).amt ?? 1, fin: 0, fout: 0, ...o } }); put(it, 'Added ' + it.name.toLowerCase()); if (P.items.some((x) => x.caps)) { P.items = [...P.items.filter((x) => !x.caps), ...P.items.filter((x) => x.caps)]; commit('Added ' + it.name.toLowerCase()); } return it; }
export const preset = (id) => { const [, n, kind, o] = D.FXP.find((x) => x[0] === id); return atmosphere(kind, structuredClone(o), n); };
export const footage = (k) => atmosphere('clip', { clip: k, blend: D.CLIPS[k][1], amt: k.startsWith('leak') ? 0.9 : 0.75, cspd: 1, coff: Math.round(Math.random() * 40) / 10 }, D.CLIPS[k][0]);
export function character(o = {}) { const [a, b] = span(); return put(M.mkItem('char', a, b, { name: 'Character', size: Math.round(A.P.size[1] * 0.72), a: { x: 0.5, y: 0.54 }, cb: { parts: [] }, rig: { kind: 'parts', mode: 'place', show: true }, ...structuredClone(o) }), 'Added a character'); }
/** a big model says so once, in plain words */
function heavy(name) { const I = A.media.get(name)?.m3?.info; if (!I) return; const big = I.mb > 300, many = I.tris > 1500000; if (big || many) setTimeout(() => toast(`This 3D object is heavy (${[big && `about ${I.mb} MB of pictures`, many && `${(I.tris / 1e6).toFixed(1)} million triangles`].filter(Boolean).join(', ')}). ${I.light ? 'You edit with a lighter copy, and the finished video uses the full one.' : 'It may play slowly on a tablet.'}`), 900); }
export function modelItem(name, m3 = {}) { heavy(name); const [a, b] = span(); return put(M.mkItem('image', a, b, { name: name.replace(/\.glb$/i, ''), media: name, size: A.P.size[0], space: 'world', m3: newModel({ ...m3, real: true }) }), 'Added a 3D model'); }
export function animItem(name, title, meta = {}) { const a = A.media.get(name), t = M.frame(A.P, Math.min(A.t, M.total(A.P) - 0.1)), d = (a && a.dur) || 4, k = a && a.w ? Math.min(A.P.size[0], (A.P.size[1] * a.w) / a.h) : A.P.size[0]; return put(M.mkItem('image', t, M.r3(t + d), { name: title || 'Animation', media: name, size: Math.round(k), space: 'screen', ...meta }), 'Added an animation'); }
export const highlight = (it, o) => { it.hl = [...(it.hl || []), mkHL(o)]; commit('Added a highlight'); };
export const layer = (it, type) => { const T = D.FXT2[type]; it.layers = [...(it.layers || []), { id: D.uid('f'), type, on: true, blend: T.b || 'source-over', amt: 1, f: { ...D.fxDefaults(type), ...(type === 'tex' ? { fix: 1 } : {}) } }]; commit('Added ' + T.n.toLowerCase()); };

/* ---- the main video ---- */
export function mainVideo(name) { const a = A.media.get(name); if (!a || a.kind !== 'video') return; A.P.main = { media: name, vol: 1, pcs: [{ t: 0, s: 0, d: M.r3(a.dur), r: 1, v: 1 }], off: {} }; A.P.items = A.P.items.filter((i) => !i.main); commit('Set the main video'); emit('rows'); }
export function dropMain() { A.P.main = null; commit('Removed the main video'); }
/** the pieces of a clip and where the playhead is in them */
export function piecesOf(it, make) { if (it.main) return { pcs: A.P.main.pcs, u: A.t }; const a = A.media.get(it.media); if (!it.pcs) { if (!make) return null; it.pcs = [{ t: 0, s: 0, d: M.r3((a && a.dur) || it.end - it.start + (it.trim || 0)), r: 1, v: 1 }]; } return { pcs: it.pcs, u: A.t - it.start + (it.trim || 0) }; }
