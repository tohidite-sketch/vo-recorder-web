// Every transition as a small moving picture, from card A to card B. The big one shows the settings that are chosen.
import { A } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import { h, touch } from './dom.js';
import { moving, film } from './motion.js';
import { own } from './cards.js';
import { KEY } from './look.js';
const BEFORE = 0.45, AFTER = 0.55; const work = document.createElement('canvas');
const CUT = () => M.mkScene().out;
const full = (name, a, b) => M.mkItem('image', a, b, { media: name, plate: true, size: 1, depth: 0 });
/** the little project of one preview */
function little(k, o, W, H) {
  const same = k === o.type, d = Math.max(0.35, Math.min(1.6, same ? o.dur : (D.TDUR && D.TDUR[k]) || (D.FXINFO[k] && D.FXINFO[k][3]) || 0.7)), fx = D.TPARAM[k] ? Object.fromEntries(D.TPARAM[k].map((r) => [r[0], (same && o.fx ? o.fx[r[0]] : null) ?? (r[2] === 'sel' ? r[4] : r[2] === 'col' ? r[3] : r[6])])) : {}, sc = (n) => M.mkScene({ name: n, dur: 2, bg: '#111', blur: 'off', cam: { ...M.mkScene().cam, on: false } }), a1 = `cd:a:${W}x${H}`, b1 = `cd:b:${W}x${H}`, P = M.mkProject({ size: [W, H], camBlur: false, scenes: [sc('a'), sc('b')] });
  P.scenes[0].out = { ...structuredClone(o), type: k, dur: d, fx }; if (k === 'object' && !o.el) { /* nothing is chosen yet: a plain shape shows what it does */ const w = W, hh = H, q = M.mkItem('shape', 0, 4, { id: 'prevw', shape: 'rrect', sh: D.mkSh('rrect', { asp: 1.5, rad: 0.2 }), size: hh * 0.62, color: KEY, space: 'screen', a: { x: 0.5, y: 0.5 } }); q.k.x = [{ t: 2 - d / 2, v: -0.3, e: 'inout' }, { t: 2 + d / 2, v: 1.3, e: 'inout' }]; void w; P.items = [full(a1, 0, 2), full(b1, 2, 4), q]; P.scenes[0].out.el = 'prevw'; } else P.items = [full(a1, 0, 2), full(b1, 2, 4)];
  return { P, d, t0: (k === 'zoomarea' ? 2 - d : 2 - d / 2) - BEFORE, len: BEFORE + d + AFTER };
}
/** how the sound lies over the cut */
function soundBars(g, k, q, w, hh) { const y = hh * 0.8, b = hh * 0.075, c = w * 0.5, x = w * q, bar = (x0, x1, yy, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x0, yy, Math.max(2, x1 - x0), b, b / 2); g.fill(); }; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000b'; g.fillRect(0, y - b * 0.7, w, hh - y + b); bar(w * 0.04, k === 'lcut' ? w * 0.74 : c - 2, y, '#ff9d5c'); bar(k === 'jcut' ? w * 0.26 : c + 2, w * 0.96, y + b * 1.35, '#6fb7ff'); g.fillStyle = '#fff'; g.fillRect(x - 1, y - b * 0.7, 2, hh); }
/** one moving picture. wide: the bigger one of the transition that is in use */
export function transPic(k, i, o, wide) {
  if (!wide) return film('trans:' + k, () => pic1(k, CUT(), 168, 104, 960, 595)); const w = touch() ? 560 : 520, [W, H] = A.P.size, u = 672 / Math.max(W, H); void i; const e = pic1(k, { ...o, el: null, el2: null, objA: null, objB: null }, w, Math.round(w * Math.min(0.62, H / W)), Math.round(W * u), Math.round(H * u)); e.classList.add('wide'); return e;
}
function pic1(k, o, w, hh, W, H) {
  const L = little(k, o, W, H), r = Math.min(w / W, hh / H), pw = Math.max(8, Math.round(W * r)), ph = Math.max(8, Math.round(H * r));
  return moving((g, t) => { if (work.width !== pw || work.height !== ph) { work.width = pw; work.height = ph; } const q = work.getContext('2d', { alpha: false }); q.setTransform(1, 0, 0, 1, 0, 0); own.P = L.P; render(q, L.P, L.t0 + t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, hh); g.drawImage(work, (w - pw) / 2, (hh - ph) / 2, pw, ph); if (k === 'lcut' || k === 'jcut') soundBars(g, k, t / L.len, w, hh); }, L.len, BEFORE + L.d * 0.5, w, hh);
}
export const transFilms = () => Object.keys(D.TRANS).map((k) => ['trans:' + k, () => pic1(k, CUT(), 168, 104, 960, 595)]);
