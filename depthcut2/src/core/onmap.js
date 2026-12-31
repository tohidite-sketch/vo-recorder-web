// Things that stand on a map: their place is kept in longitude and latitude, so it is never lost when the map moves, zooms, tilts or turns.
// it.geo = { id: the map, how: 'same' | 'map' (its size), k0: how close the map was when it was put there, path: 'line' | 'curve' | 'road' | 'air', bend, ways: { 'a|b': the road between two places }, face: it looks where it goes, turn, foot, trail, tc, tw, ahead }
// flat: it lies on the ground of the map, as if it were printed there
// the places over time are ordinary keyframes: it.k.glon and it.k.glat; without them it.a.glon and it.a.glat
import { clamp } from './ease.js';
import { valueAt, glideAt } from './keys.js';
import { flowAt, flows } from './flow.js';
const PI = Math.PI, X = (lon) => lon / 360 + 0.5, Y = (lat) => 0.5 - Math.log(Math.tan(PI / 4 + (clamp(lat, -84, 84) * PI) / 360)) / (2 * PI);
export const roadKey = (a, b) => a.map((v) => v.toFixed(4)).join() + '|' + b.map((v) => v.toFixed(4)).join();
/** the places it goes through: [longitude, latitude, time] */
export const stopsOf = (it) => { const kx = it.k.glon || [], ky = it.k.glat || []; return kx.length ? kx.map((k) => [k.v, valueAt(ky, k.t, it.a.glat || 0), k.t]) : [[it.a.glon || 0, it.a.glat || 0, it.start]]; };
const kept = new Map();
/** its whole way as one line, with how long it is up to every point and up to every stop */
function wayOf(it) {
  const g = it.geo, S = stopsOf(it), sig = JSON.stringify([S, g.path, g.bend, g.path === 'road' && g.ways ? Object.keys(g.ways).length : 0]), was = kept.get(it.id); if (was && was.sig === sig) return was;
  const P = S.map((s) => [X(s[0]), Y(s[1])]), pts = [P[0]], seg = [0], N = 36, lerp = (a, b, q) => a + (b - a) * q;
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], w = g.path === 'road' && g.ways && g.ways[roadKey(S[i], S[i + 1])];
    if (w && w.length > 1) for (const p of w) pts.push([X(p[0]), Y(p[1])]);
    else if (g.path === 'curve' && P.length > 2) { const p0 = P[i - 1] || a, p3 = P[i + 2] || b; for (let j = 1; j <= N; j++) { const t = j / N, t2 = t * t, t3 = t2 * t; pts.push([0, 1].map((n) => 0.5 * (2 * a[n] + (b[n] - p0[n]) * t + (2 * p0[n] - 5 * a[n] + 4 * b[n] - p3[n]) * t2 + (3 * a[n] - p0[n] - 3 * b[n] + p3[n]) * t3))); } }
    else if (g.path === 'curve') { const dx = b[0] - a[0], dy = b[1] - a[1], k = g.bend ?? 0.24; for (let j = 1; j <= N; j++) { const t = j / N, h = Math.sin(PI * t) * k; pts.push([a[0] + dx * t + dy * h, a[1] + dy * t - dx * h]); } }
    else for (let j = 1; j <= N; j++) pts.push([lerp(a[0], b[0], j / N), lerp(a[1], b[1], j / N)]);
    seg.push(pts.length - 1); }
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const o = { sig, pts, len, at: seg.map((i) => len[i]), all: len.at(-1) }; kept.set(it.id, o); if (kept.size > 200) kept.delete(kept.keys().next().value); return o;
}
/** the point at a length along the way: x, y on the flat Earth (0 to 1) and how high it flies there */
export function pointAt(it, W, s) { s = clamp(s, 0, W.all); let i = 1; while (i < W.len.length - 1 && W.len[i] < s) i++; const A = W.pts[i - 1], B = W.pts[i] || A, q = W.pts.length > 1 ? clamp((s - W.len[i - 1]) / Math.max(1e-15, W.len[i] - W.len[i - 1]), 0, 1) : 0; let h = 0; if (it.geo.path === 'air') { let j = 0; while (j < W.at.length - 2 && W.at[j + 1] <= s) j++; const L = (W.at[j + 1] ?? 0) - W.at[j]; if (L > 1e-12) h = Math.sin(PI * clamp((s - W.at[j]) / L, 0, 1)) * L * 0.24 * (it.geo.high ?? 1); } return { mx: A[0] + (B[0] - A[0]) * q, my: A[1] + (B[1] - A[1]) * q, h }; }
/** how far along its way it is at time T: the keyframes with all their easing, but measured along the line */
function goneAt(it, W, T) { const kx = it.k.glon; if (!kx || !kx.length) return 0; if (kx.length === 1) return 0; const tr = kx.map((k, i) => ({ ...k, v: W.at[i] })), G = it.glide; return clamp(G ? glideAt(tr, T, 0, G.begin, G.end ? 3 : 0) : flows(tr) ? flowAt(tr, T, 0) : valueAt(tr, T, 0), 0, W.all); }
/** where it is at time T, and which way it looks: degrees from north, clockwise; null when it never goes anywhere */
export function posAt(it, T) { const W = wayOf(it), s = goneAt(it, W, T), p = pointAt(it, W, s); let deg = null; if (W.all > 1e-10) { const e = W.all * 0.012, a = pointAt(it, W, s - e), b = pointAt(it, W, s + e); if (Math.hypot(b.mx - a.mx, b.my - a.my) > 1e-13) deg = (Math.atan2(b.mx - a.mx, a.my - b.my) * 180) / PI; } return { ...p, s, W, deg }; }
/** when it starts and stops going */
export const goesFrom = (it) => { const k = it.k.glon; return k && k.length > 1 ? [k[0].t, k.at(-1).t] : null; };
