// The area an effect layer, an overlay or a mask keeps to, when it is a shape of one's own. The shape can change in time:
// it.ar.sh holds the shapes, and the track '~ar.m' says which one is there when (1.5: half way from the second to the third).
// A shape is a closed outline of points { x, y, ix, iy, ox, oy }, counted in halves of the item's width and height from its middle.
import { trackAt } from './model.js';
const KEYS = ['x', 'y', 'ix', 'iy', 'ox', 'oy'], cp = (N) => N.map((n) => ({ ...n })), r4 = (v) => Math.round(v * 1e4) / 1e4;
export const TRACK = '~ar.m';
const O = 0.5523;
/** an oval or a box as points, to start one's own shape from */
export const START = { oval: () => [[0, -1, -O, 0, O, 0], [1, 0, 0, -O, 0, O], [0, 1, O, 0, -O, 0], [-1, 0, 0, O, 0, -O]].map((v) => Object.fromEntries(KEYS.map((k, i) => [k, v[i]]))), box: () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x, y, ix: 0, iy: 0, ox: 0, oy: 0 })) };
const at = (a, b, k) => { const q = 1 - k, P = [[a.x, a.y], [a.x + a.ox, a.y + a.oy], [b.x + b.ix, b.y + b.iy], [b.x, b.y]]; return [0, 1].map((i) => q * q * q * P[0][i] + 3 * q * q * k * P[1][i] + 3 * q * k * k * P[2][i] + k * k * k * P[3][i]); };
/** n points along an outline, the same distance apart */
function even(N, n) { const L = N.flatMap((a, i) => { const b = N[(i + 1) % N.length], o = [[a.x, a.y]]; if (a.ox || a.oy || b.ix || b.iy) for (let k = 1; k < 10; k++) o.push(at(a, b, k / 10)); return o; }); L.push(L[0]); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = S.at(-1) || 1, out = []; for (let i = 0, j = 0; i < n; i++) { const d = (i / n) * T; while (j < S.length - 2 && S[j + 1] < d) j++; const k = (d - S[j]) / (S[j + 1] - S[j] || 1); out.push([L[j][0] + (L[j + 1][0] - L[j][0]) * k, L[j][1] + (L[j + 1][1] - L[j][1]) * k]); } return out; }
const area = (L) => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
/** between two shapes. With another number of points they are walked along side by side, from the points that lie nearest */
export function between(A, B, q) {
  if (q <= 0 || !B) return A; if (q >= 1) return B; if (A.length === B.length) return A.map((a, i) => Object.fromEntries(KEYS.map((k) => [k, a[k] + (B[i][k] - a[k]) * q])));
  const n = 72, a = even(A, n); let b = even(B, n); if (area(a) * area(b) < 0) b.reverse(); let best = 0, w = Infinity; for (let s = 0; s < n; s++) { let d = 0; for (let i = 0; i < n; i += 4) { const p = b[(i + s) % n]; d += (p[0] - a[i][0]) ** 2 + (p[1] - a[i][1]) ** 2; } if (d < w) { w = d; best = s; } } return a.map((p, i) => { const z = b[(i + best) % n]; return { x: p[0] + (z[0] - p[0]) * q, y: p[1] + (z[1] - p[1]) * q, ix: 0, iy: 0, ox: 0, oy: 0 }; });
}
const shapeOf = (ar, v) => { const S = ar.sh && ar.sh.length ? ar.sh : [START.oval()], i = Math.max(0, Math.min(S.length - 1, Math.floor(v + 1e-6))); return between(S[i], S[i + 1], v - i < 1e-3 ? 0 : v - i); };
/** the shape at time t. it can be the item, or the item as it is at that moment (its tracks are worked out then) */
export const shapeAt = (it, t) => shapeOf(it.ar, it.k && it.k[TRACK] ? trackAt(it, it.k[TRACK], t, it.ar.m || 0) : it.ar.m || 0);
export function trace(g, N, hw, hh) { g.beginPath(); N.forEach((n, i) => { const b = N[(i + 1) % N.length]; if (!i) g.moveTo(n.x * hw, n.y * hh); g.bezierCurveTo((n.x + n.ox) * hw, (n.y + n.oy) * hh, (b.x + b.ix) * hw, (b.y + b.iy) * hh, b.x * hw, b.y * hh); }); g.closePath(); }
export const keyHere = (it, t) => ((it.k && it.k[TRACK]) || []).find((k) => Math.abs(k.t - t) < 1 / 120);
/** every keyframe has a shape of its own, in the order of time; what no keyframe uses is thrown away */
export function tidy(it) {
  const ar = it.ar; if (!ar || !ar.sh) return; const T = it.k && it.k[TRACK]; if (!T || !T.length) { if (ar.sh.length > 1 || ar.m) { ar.sh = [cp(shapeOf(ar, ar.m || 0))]; ar.m = 0; } return; }
  T.sort((a, b) => a.t - b.t); if (T.length === ar.sh.length && T.every((k, i) => k.v === i)) return; ar.sh = T.map((k) => cp(shapeOf(ar, k.v))); T.forEach((k, i) => { k.v = i; }); ar.m = 0;
}
/** a keyframe of the shape at t, or it goes away again */
export function keyShape(it, t, only) { const T = (it.k[TRACK] = it.k[TRACK] || []), k = keyHere(it, t); if (k) { if (only) return; T.splice(T.indexOf(k), 1); if (!T.length) { it.ar.m = k.v; delete it.k[TRACK]; } } else { T.push({ t, v: T.length ? trackAt(it, T, t, 0) : it.ar.m || 0, e: 'inout' }); it.kn = { ...it.kn, [TRACK]: 'Shape of the area' }; } tidy(it); }
/** puts N in the place of the shape at t; once the shape is animated, that is a keyframe */
export function putShape(it, t, N) { const S = N.map((n) => Object.fromEntries(KEYS.map((k) => [k, r4(n[k] || 0)]))), T = it.k && it.k[TRACK]; if (T && T.length) { keyShape(it, t, true); it.ar.sh[keyHere(it, t).v] = S; } else { it.ar.sh = [S]; it.ar.m = 0; } }
