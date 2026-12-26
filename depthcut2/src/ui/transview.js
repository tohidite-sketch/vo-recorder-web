// Every transition as a small moving picture, made with the person's own two scenes and their own settings.
import { A } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render, geom } from '../render/frame.js';
import { h, touch } from './dom.js';
import { moving } from './motion.js';
import { KEY } from './look.js';
const PX = 420, BEFORE = 0.45, AFTER = 0.55; let shots = null; const work = document.createElement('canvas');
export const own = { P: null, pass: 0, still: false, pics: {}, get: (n) => (own.pics[n] ? { name: n, kind: 'image', ready: true, w: own.pics[n].width, h: own.pics[n].height, el: own.pics[n] } : A.media.get(n)), draw: (it, t, px) => own.pics[it.media] || A.media.draw(it, t, px), dims: (n) => (own.pics[n] ? [own.pics[n].width, own.pics[n].height] : A.media.dims(n)), key: (...a) => A.media.key(...a), list: () => A.media.list(), players: () => [], small: (...a) => (A.media.small ? A.media.small(...a) : null), wave: () => null };
/** the things a transition can be about: the object that wipes, and what is zoomed from and to */
const about = (o) => [[o.el, 0], [o.objA && o.objA.el, 0], [o.objB && o.objB.el, 1]].filter((x) => x[0]);
/** a still picture of a scene, without the things in skip */
function still(t, skip, n) {
  const c = document.createElement('canvas'), [w, hh] = A.P.size, k = PX / Math.max(w, hh); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(hh * k)); const g = c.getContext('2d', { alpha: false, willReadFrequently: true }), P = skip.length ? { ...A.P, items: A.P.items.map((x) => (skip.includes(x.id) ? { ...x, hidden: true } : x)) } : A.P; try { render(g, P, t, { media: A.media, draft: true, thumb: true, mbl: 0 }); } catch (e) { console.warn('transition preview', e); } A.media.P = A.P; void n; return c;
}
const flat = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 164) { a += d[i] + d[i + 1] + d[i + 2]; b += (d[i] + d[i + 1] + d[i + 2]) ** 2; n++; } return b / n - (a / n) ** 2 < 260; };
/** an empty scene has nothing to look at, so it shows its number */
function number(c, n, tint) { const g = c.getContext('2d'), s = Math.min(c.width, c.height); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff'; g.font = `800 ${Math.round(s * 0.55)}px "Hanken Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), c.width / 2, c.height / 2 + s * 0.03); }
let fresh = null;
function take(i, o) {
  if (fresh === i && shots) return shots; fresh = i; queueMicrotask(() => { fresh = null; }); /* once for a whole panel */
  const st = M.starts(A.P), T = st[i + 1], s = A.P.scenes[i], n = A.P.scenes[i + 1], near = A.P.items.filter((x) => x.start < T + 2 && x.end > T - 2), ids = about(o), key = JSON.stringify([A.id, T, { ...s, out: 0 }, { ...n, out: 0 }, near, ids, A.P.size]); if (shots && shots.key === key) return shots;
  const ta = Math.max(st[i] + 0.01, T - Math.min(0.35, s.dur * 0.3)), tb = T + Math.min(1.1, n.dur * 0.45), a = still(ta, ids.filter((x) => !x[1]).map((x) => x[0])), b = still(tb, ids.filter((x) => x[1]).map((x) => x[0])); if (flat(a) && !ids.some((x) => !x[1])) number(a, i + 1, '#b5532f'); if (flat(b) && !ids.some((x) => x[1])) number(b, i + 2, '#2c6bb0');
  /* the object itself stays a thing of its own, so that the transition can find it */
  const [w, hh] = A.P.size, things = ids.map(([id, side]) => { const it = M.byId(A.P, id); if (!it) return null; const t = Math.max(it.start, Math.min(it.end - 1e-3, side ? tb : ta)), G = geom(A.P, it, t, A.media); return { ...it, parent: null, fo: null, fp: null, lp: null, on: null, stick: null, plate: false, hidden: false, space: 'screen', depth: 0, k: {}, a: { ...M.valuesAt(it, t), x: G.X / w, y: G.Y / hh, sc: G.sc, rot: G.rot, op: 1, dz: 0 }, in: { k: 'none', d: 0.3 }, out: { k: 'none', d: 0.3 }, start: side ? 2 : 0, end: side ? 4 : 2, trim: Math.max(0, t - it.start) + (it.trim || 0) }; }).filter(Boolean);
  Object.assign(own.pics, { 'prev:a': a, 'prev:b': b }); return (shots = { key, things });
}
const full = (name, a, b) => M.mkItem('image', a, b, { media: name, plate: true, size: 1, depth: 0 });
/** the little project of one preview */
function little(k, o, S) {
  const same = k === o.type, d = Math.max(0.35, Math.min(1.6, same ? o.dur : (D.TDUR && D.TDUR[k]) || (D.FXINFO[k] && D.FXINFO[k][3]) || 0.7)), fx = D.TPARAM[k] ? Object.fromEntries(D.TPARAM[k].map((r) => [r[0], (same && o.fx ? o.fx[r[0]] : null) ?? (r[2] === 'sel' ? r[4] : r[2] === 'col' ? r[3] : r[6])])) : {}, sc = (n) => M.mkScene({ name: n, dur: 2, bg: '#111', blur: 'off', cam: { ...M.mkScene().cam, on: false } }), P = M.mkProject({ size: [...A.P.size], camBlur: false, scenes: [sc('a'), sc('b')] });
  P.scenes[0].out = { ...structuredClone(o), type: k, dur: d, fx }; if (k === 'object' && !o.el) { /* nothing is chosen yet: a plain shape shows what it does */ const [w, hh] = A.P.size, q = M.mkItem('shape', 0, 4, { id: 'prevw', shape: 'rrect', sh: D.mkSh('rrect', { asp: 1.5, rad: 0.2 }), size: hh * 0.62, color: KEY, space: 'screen', a: { x: 0.5, y: 0.5 } }); q.k.x = [{ t: 2 - d / 2, v: -0.3, e: 'inout' }, { t: 2 + d / 2, v: 1.3, e: 'inout' }]; void w; P.items = [full('prev:a', 0, 2), full('prev:b', 2, 4), q]; P.scenes[0].out.el = 'prevw'; } else P.items = [full('prev:a', 0, 2), full('prev:b', 2, 4), ...S.things]; if (k === 'object' && o.el) for (const x of P.items) if (x.id === o.el) { const at = x.a.x; x.end = 4; x.k = { x: [{ t: 2 - d / 2, v: at, e: 'inout' }, { t: 2 + d / 2, v: o.dir === 'left' ? -0.5 : 1.5, e: 'inout' }] }; }
  return { P, d, t0: (k === 'zoomarea' ? 2 - d : 2 - d / 2) - BEFORE, len: BEFORE + d + AFTER };
}
/** how the sound lies over the cut */
function soundBars(g, k, q, w, hh) { const y = hh * 0.8, b = hh * 0.075, c = w * 0.5, x = w * q, bar = (x0, x1, yy, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x0, yy, Math.max(2, x1 - x0), b, b / 2); g.fill(); }; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000b'; g.fillRect(0, y - b * 0.7, w, hh - y + b); bar(w * 0.04, k === 'lcut' ? w * 0.74 : c - 2, y, '#ff9d5c'); bar(k === 'jcut' ? w * 0.26 : c + 2, w * 0.96, y + b * 1.35, '#6fb7ff'); g.fillStyle = '#fff'; g.fillRect(x - 1, y - b * 0.7, 2, hh); }
/** one moving picture. wide: the bigger one of the transition that is in use */
export function transPic(k, i, o, wide) {
  const S = take(i, o), L = little(k, o, S), w = wide ? (touch() ? 560 : 520) : 168, hh = wide ? Math.round(w * Math.min(0.62, A.P.size[1] / A.P.size[0])) : 104, r = Math.min(w / A.P.size[0], hh / A.P.size[1]), pw = Math.max(8, Math.round(A.P.size[0] * r)), ph = Math.max(8, Math.round(A.P.size[1] * r));
  const e = moving((g, t) => { if (work.width !== pw || work.height !== ph) { work.width = pw; work.height = ph; } const q = work.getContext('2d', { alpha: false }); q.setTransform(1, 0, 0, 1, 0, 0); render(q, L.P, L.t0 + t, { media: own, draft: false, thumb: true, mbl: 0 }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, hh); g.drawImage(work, (w - pw) / 2, (hh - ph) / 2); if (k === 'lcut' || k === 'jcut') soundBars(g, k, t / L.len, w, hh); }, L.len, BEFORE + L.d * 0.5, w, hh); if (wide) e.classList.add('wide'); return e;
}
void h;
