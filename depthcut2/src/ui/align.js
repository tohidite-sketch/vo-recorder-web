// Align: lines things up with the scene, with each other, or with the one that was pressed last. It goes by what can be seen, not by the empty room around letters.
import { A, commit, items, redraw } from './state.js';
import * as M from '../core/model.js';
import { geom } from '../render/frame.js';
import { view_, drawEl } from '../pack/env.js';
import { h, ib, btn, toast } from './dom.js';
import { sec, seg } from './controls.js';
const R = Math.PI / 180, can = (it) => !!it && !it.locked && !it.who && !it.on && !it.caps && !it.main && !M.wide(it) && !(it.lt && it.lt.full) && !(it.fo && it.fo.pos), place = (it) => geom(A.P, it, A.t, A.media);
/** the box around the outline, in project pixels */
function frame(it) { const G = place(it), c = Math.abs(Math.cos(G.rot * R)), s = Math.abs(Math.sin(G.rot * R)), w = (G.hw * c + G.hh * s) * G.sc * Math.max(0.02, Math.abs(Math.cos(G.ry * R))), hh = (G.hw * s + G.hh * c) * G.sc * Math.max(0.02, Math.abs(Math.cos(G.rx * R))); return [G.X - w, G.Y - hh, G.X + w, G.Y + hh]; }
let cv = null;
/** the box around what is really drawn: letters stand higher or lower in their line, and a shape need not fill its frame */
function seenBox(it) {
  const F = frame(it); if (!['text', 'shape', 'ink', 'mark', 'char', 'group'].includes(it.type)) return F; const w = F[2] - F[0], hh = F[3] - F[1]; if (!(w > 2 && hh > 2) || w > 1e5 || hh > 1e5) return F; const px = w * 0.12 + 8, py = hh * 0.12 + 8, k = Math.min(2, 900 / Math.max(w + 2 * px, hh + 2 * py)), W = Math.max(8, Math.ceil((w + 2 * px) * k)), H = Math.max(8, Math.ceil((hh + 2 * py) * k));
  try { cv = cv || document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }), at = Math.max(it.start, Math.min(it.end, A.t)); g.setTransform(k, 0, 0, k, (px - F[0]) * k, (py - F[1]) * k); drawEl(g, view_(it), at, { plain: true }); const D = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (D[(y * W + x) * 4 + 3] > 90) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return F; const o = [F[0] - px + x0 / k, F[1] - py + y0 / k, F[0] - px + (x1 + 1) / k, F[1] - py + (y1 + 1) / k]; return o[2] - o[0] > w * 0.2 || o[3] - o[1] > hh * 0.2 ? o : F; } catch { return F; }
}
const add = (it, q, d) => { it.a[q] = M.r3((it.a[q] ?? M.PROPS[q].d) + d); for (const k of it.k[q] || []) k.v = M.r3(k.v + d); };
/** the whole of its movement goes along, so an animation stays what it was */
function shift(it, dx, dy) { const G = place(it), X = G.X + dx, Y = G.Y + dy, [W, H] = A.P.size; for (let i = 0; i < 4; i++) { const g = place(it), v = M.valuesAt(it, A.t), f = Math.max(0.05, g.sc / Math.max(1e-3, v.sc)), ex = X - g.X, ey = Y - g.Y; if (Math.abs(ex) < 0.2 && Math.abs(ey) < 0.2) break; if (Math.abs(ex) >= 0.2) add(it, 'x', ex / f / W); if (Math.abs(ey) >= 0.2) add(it, 'y', ey / f / H); } }
let to = 'scene'; const list = () => { const L = items().filter(can); if (!L.length) toast(items().some((i) => i.locked) ? 'It is locked. Unlock it first.' : 'This cannot be moved on its own.'); return L; };
const union = (B) => [Math.min(...B.map((b) => b[0])), Math.min(...B.map((b) => b[1])), Math.max(...B.map((b) => b[2])), Math.max(...B.map((b) => b[3]))], end = (n) => { redraw(); commit(n); };
const NAMES = { l: 'Left', c: 'Middle, across', r: 'Right', t: 'Top', m: 'Middle, up and down', b: 'Bottom' };
export function align(k) {
  const L = list(); if (!L.length) return; const [W, H] = A.P.size, one = L.length < 2, way = one ? 'scene' : to, B = L.map(seenBox), key = L.length > 1 && way === 'last' ? L.length - 1 : -1, T = way === 'scene' ? [0, 0, W, H] : key >= 0 ? B[key] : union(B);
  /* a little room at the edge of the scene. Pressed again, it goes right to the edge */ const m = Math.round(Math.min(W, H) * 0.045), side = { l: [0, 0, 1], t: [1, 1, 1], r: [0, 2, -1], b: [1, 3, -1] }[k]; let e = 0; if (way === 'scene' && side) { const [, i, s] = side; e = B.every((b) => Math.abs(b[i] - (T[i] + s * m)) < 1.5) ? 0 : m; }
  B.forEach((b, i) => { if (i === key) return; let dx = 0, dy = 0; if (k === 'l') dx = T[0] + e - b[0]; if (k === 'r') dx = T[2] - e - b[2]; if (k === 'c' || k === 'x') dx = (T[0] + T[2] - b[0] - b[2]) / 2; if (k === 't') dy = T[1] + e - b[1]; if (k === 'b') dy = T[3] - e - b[3]; if (k === 'm' || k === 'x') dy = (T[1] + T[3] - b[1] - b[3]) / 2; shift(L[i], dx, dy); }); end(k === 'x' ? 'Centred' : 'Aligned');
}
/** the outer two stay, and the gaps between all of them become the same */
export function gaps(v) {
  const L = list(); if (L.length < 3) return L.length && toast('Select three or more things.'); const S = L.map((it) => ({ it, b: seenBox(it) })).sort((p, q) => p.b[v] - q.b[v] || p.b[v + 2] - q.b[v + 2]), a = S[0].b[v], z = Math.max(...S.map((s) => s.b[v + 2])), g = (z - a - S.reduce((n, s) => n + s.b[v + 2] - s.b[v], 0)) / (S.length - 1); let p = a; for (const s of S) { shift(s.it, v ? 0 : p - s.b[0], v ? p - s.b[1] : 0); p += s.b[v + 2] - s.b[v] + g; } end('Same gaps');
}
/** one row, one column or a grid: whichever is nearest to how the things lie now */
export function tidy() {
  const L = list(); if (L.length < 2) return L.length && toast('Select two or more things.'); const S = L.map((it) => { const b = seenBox(it); return { it, b, w: b[2] - b[0], h: b[3] - b[1], x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }; }), U = union(S.map((s) => s.b)), low = Math.min(...S.map((s) => s.h)), rows = []; for (const s of [...S].sort((p, q) => p.y - q.y)) { const r = rows.at(-1); if (r && s.y - r.reduce((n, q) => n + q.y, 0) / r.length < Math.max(low * 0.6, (U[3] - U[1]) / (S.length * 2))) r.push(s); else rows.push([s]); }
  if (rows.length > 1 && Math.max(...S.map((s) => s.x)) - Math.min(...S.map((s) => s.x)) > (Math.max(...S.map((s) => s.y)) - Math.min(...S.map((s) => s.y))) * 2.2) rows.splice(0, rows.length, S); for (const r of rows) r.sort((p, q) => p.x - q.x); const few = Math.min(...A.P.size) * 0.035, cols = Math.max(...rows.map((r) => r.length)), W = Array.from({ length: cols }, (_, i) => Math.max(...rows.map((r) => (r[i] ? r[i].w : 0)))), H = rows.map((r) => Math.max(...r.map((s) => s.h))), sum = (l) => l.reduce((n, v) => n + v, 0), room = (v, n, l) => (n < 2 ? 0 : Math.max(few, (v - sum(l)) / (n - 1)));
  const gx = room(U[2] - U[0], cols, W), gy = room(U[3] - U[1], rows.length, H), g = cols > 1 && rows.length > 1 ? [Math.min(gx, gy), Math.min(gx, gy)] : [gx, gy], tw = sum(W) + g[0] * (cols - 1), th = sum(H) + g[1] * (rows.length - 1); let y = (U[1] + U[3] - th) / 2; rows.forEach((r, j) => { let x = (U[0] + U[2] - tw) / 2; r.forEach((s, i) => { shift(s.it, x + W[i] / 2 - s.x, y + H[j] / 2 - s.y); x += W[i] + g[0]; }); y += H[j] + g[1]; }); end('Tidied up');
}
export function alignSec(again) {
  const n = items().length; return sec('Align', h('div.al9', null, n > 1 && seg({ scene: 'Scene', each: 'Each other', last: 'Last pressed' }, to, (v) => { to = v; again(); }), h('div.al6', null, ['l', 'c', 'r', 't', 'm', 'b'].map((k) => ib('al' + k, NAMES[k], () => align(k)))),
    n > 1 ? [h('div.row', null, btn('Same gaps across', () => gaps(0), 'ghost'), btn('Same gaps down', () => gaps(1), 'ghost')), btn('Tidy up', tidy, 'key full')] : btn('Centre in the scene', () => align('x'), 'key full')));
}
