// A camera path: points in space joined by a smooth curve, how fast the camera goes along it, and where it looks.
// move = { k: 'path', el: the item it belongs to, at, dur, pts: [{ p: [x, y, z] from the middle of that item, yaw, pitch, h: the handle, stop, slow, d }], look, lp, steady, soft, loop }
import { clamp } from './ease.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(a[0], a[1], a[2]), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => mul(a, 1 / (len(a) || 1)), R = Math.PI / 180;
const near = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
/** the two handles of every point, [in, out], as steps from the point. Without a handle of its own a point is passed in a round bend */
export function handles(m) {
  const L = m.pts, n = L.length, at = (i) => (m.loop ? L[(i + n) % n] : L[i]), seg = (i) => (at(i) && at(i + 1) ? len(sub(at(i + 1).p, at(i).p)) : 0), D = L.map((q, i) => { const a = at(i - 1), b = at(i + 1); return a && b ? unit(sub(b.p, a.p)) : null; });
  if (!m.loop && n > 1) { const end = (i, j) => { const c = unit(sub(L[j].p, L[i].p)); if (!D[j]) return c; const t = mul(D[j], i < j ? 1 : -1), r = sub(mul(c, 2 * dot(t, c)), t); return dot(r, c) > 0.05 ? unit(r) : c; }; D[0] = end(0, 1); D[n - 1] = mul(end(n - 1, n - 2), -1); }
  return L.map((q, i) => { const lin = seg(i - 1) || seg(i), lout = seg(i) || seg(i - 1); if (q.h) return [mul(q.h, -clamp(lin / (lout || 1), 0.25, 4)), q.h]; const d = D[i] || [0, 0, 1]; return [mul(d, -lin / 3), mul(d, lout / 3)]; });
}
const N = 32, made = new Map();
/** the curve as many short steps, with how far along each one is */
export function curve(m) {
  const key = JSON.stringify([m.loop, m.pts.map((q) => [q.p, q.h])]), old = made.get(key); if (old) return old; const L = m.pts, H = handles(m), n = L.length, segs = m.loop && n > 2 ? n : n - 1, P = [], S = [0], at = [0]; let s = 0;
  for (let i = 0; i < segs; i++) { const a = L[i].p, d = L[(i + 1) % n].p, b = add(a, H[i][1]), c = add(d, H[(i + 1) % n][0]); for (let k = i ? 1 : 0; k <= N; k++) { const t = k / N, u = 1 - t, q = [0, 1, 2].map((j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j]); if (P.length) { s += len(sub(q, P.at(-1))); S.push(s); } P.push(q); } at.push(s); }
  if (!P.length && n) P.push(L[0].p); const o = { P, S, at, len: s, segs }; if (made.size > 60) made.clear(); made.set(key, o); return o;
}
/** the place at length s, and the way it goes there */
export function along(c, s) { const { P, S } = c; if (P.length < 2) return { p: P[0] || [0, 0, 0], d: [0, 0, 1] }; s = clamp(s, 0, c.len); let a = 0, b = S.length - 1; while (b - a > 1) { const k = (a + b) >> 1; if (S[k] <= s) a = k; else b = k; } const f = (s - S[a]) / (S[b] - S[a] || 1), dirAt = (i) => sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]), d0 = unit(dirAt(a)), d1 = unit(dirAt(b)); return { p: add(P[a], sub(P[b], P[a]), f), d: unit(add(mul(d0, 1 - f), d1, f)) }; }
/** when the camera is where: for every point the moment it comes and the moment it goes, in seconds from the start of the move */
export function timing(m) {
  const c = curve(m), L = m.pts, n = L.length, stops = (c.segs === n ? [...L, { stop: 0 }] : L).map((q) => Math.max(0, q.stop || 0)), all = stops.reduce((a, b) => a + b, 0), D = Math.max(0.05, m.dur), k = all > D * 0.9 ? (D * 0.9) / all : 1, T = D - all * k, W = Array.from({ length: c.segs }, (_, i) => (m.steady === false ? Math.max(0.05, L[i].d || 1) : Math.max(1e-6, c.at[i + 1] - c.at[i]))), sum = W.reduce((a, b) => a + b, 0) || 1, d = W.map((w) => (w / sum) * T), out = []; let t = 0;
  for (let i = 0; i <= c.segs; i++) { const s = stops[i] * k; out.push({ in: t, out: t + s }); t += s + (d[i] || 0); } return { T: out, d, c };
}
const memo = new WeakMap();
/** how far along the curve the camera is, u seconds after the move began */
export function reach(m, u) {
  const key = JSON.stringify([m.dur, m.steady, m.soft, m.loop, m.pts]); let o = memo.get(m); if (!o || o.key !== key) { const g = timing(m), { c, d, T } = g, v = d.map((x, i) => (c.at[i + 1] - c.at[i]) / Math.max(1e-4, x)), closed = c.segs === m.pts.length, V = T.map((q, i) => { const p = m.pts[i % m.pts.length], a = v[i - 1], b = v[i]; if (q.out - q.in > 1e-3) return 0; let x = a == null || b == null ? (m.soft === false ? (a ?? b ?? 0) : 0) : (2 * a * b) / (a + b || 1); if (p.slow && !(closed && i === c.segs)) x *= 0.22; return x; }); memo.set(m, (o = { key, ...g, V })); }
  const { T, d, c, V } = o; if (!c.segs) return { s: 0, i: 0, x: 0, c }; if (u <= T[0].out) return { s: 0, i: 0, x: 0, c }; for (let i = 0; i < c.segs; i++) { const a = T[i].out, b = T[i + 1].in, L = c.at[i + 1] - c.at[i]; if (u < b) { const x = clamp((u - a) / Math.max(1e-4, d[i]), 0, 1), m0 = Math.min(3, (V[i] * d[i]) / (L || 1)), m1 = Math.min(3, (V[i + 1] * d[i]) / (L || 1)), h = x * x * (3 - 2 * x) + m0 * x * (1 - x) * (1 - x) - m1 * x * x * (1 - x); return { s: c.at[i] + L * h, i, x: h, c }; } if (u < T[i + 1].out) return { s: c.at[i + 1], i: i + 1 >= c.segs ? c.segs - 1 : i + 1, x: i + 1 >= c.segs ? 1 : 0, c }; } return { s: c.len, i: c.segs - 1, x: 1, c };
}
/** the camera u seconds after the start: its place (from the middle of the item) and where it looks, in degrees */
export function walk(m, u, back) {
  const n = m.pts.length; if (!n) return null; const q = reach(m, u), { p, d } = along(q.c, q.s), to = (v) => ({ yaw: len([v[0], 0, v[2]]) < 1e-3 ? back : Math.atan2(v[0], v[2]) / R, pitch: Math.atan2(-v[1], Math.hypot(v[0], v[2])) / R }); let a;
  if (m.look === 'ahead' && n > 1) { const lead = q.c.len * 0.05, e = q.s + lead < q.c.len ? sub(along(q.c, q.s + lead).p, p) : d; a = to(len(e) > 1e-3 ? e : d); }
  else if (m.look === 'saved') { const A = (i) => m.pts[((i % n) + n) % n], i = Math.min(q.i, n - 1), x = q.x * q.x * (3 - 2 * q.x), f = A(i), g = A(m.loop ? i + 1 : Math.min(n - 1, i + 1)); a = { yaw: (f.yaw || 0) + near((g.yaw || 0) - (f.yaw || 0)) * x, pitch: (f.pitch || 0) + ((g.pitch || 0) - (f.pitch || 0)) * x }; }
  else a = to(sub(m.look === 'point' && m.lp ? m.lp : [0, 0, 0], p)); return { p, yaw: a.yaw ?? 0, pitch: a.pitch };
}
/** another point on the curve, at length s, without changing its shape much. Returns its number */
export function addOn(m, s) { const c = curve(m), H = handles(m); let i = 0; while (i < c.segs - 1 && c.at[i + 1] < s) i++; const { p, d } = along(c, s), a = m.pts[i], b = m.pts[(i + 1) % m.pts.length], f = (s - c.at[i]) / (c.at[i + 1] - c.at[i] || 1); a.h = a.h || H[i][1]; void d; m.pts.splice(i + 1, 0, { p: p.map(Math.round), yaw: a.yaw + near(b.yaw - a.yaw) * f, pitch: a.pitch + (b.pitch - a.pitch) * f, d: (a.d || 1) * (1 - f) }); a.d = (a.d || 1) * f; delete a.h; return i + 1; }
/** ready-made paths around something with this radius. y goes down */
export function ready(k, r, deep) {
  const ring = (n, turn, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const q = i / (n - 1), a = (a0 + turn * q) * R, D = deep * f.r(q); return { p: [Math.sin(a) * D, -r * f.y(q), -Math.cos(a) * D].map(Math.round), yaw: 0, pitch: 0 }; });
  const L = { half: () => ring(5, 180, { r: () => 1, y: () => 0.35 }, -90), full: () => ring(9, 360, { r: () => 1, y: () => 0.35 }).slice(0, 8), spiral: () => ring(9, 420, { r: (q) => 1.25 - 0.35 * q, y: (q) => -0.5 + 2 * q }), close: () => ring(6, 230, { r: (q) => 1.5 - 1 * Math.sin(q * Math.PI), y: (q) => 0.9 - 0.7 * Math.sin(q * Math.PI) }, -115), past: () => [[-1.7, 0.5, -1.2], [-0.75, 0.25, -0.75], [0.15, 0.12, -0.6], [0.95, 0.3, -0.9], [1.5, 0.9, -1.6]].map((v) => ({ p: [v[0] * deep, -v[1] * r, v[2] * deep].map(Math.round), yaw: 0, pitch: 0 })) }[k]();
  for (const q of L) { const [x, y, z] = q.p; q.yaw = Math.atan2(-x, -z) / R; q.pitch = Math.atan2(y, Math.hypot(x, z)) / R; } return { pts: L, loop: k === 'full' };
}
