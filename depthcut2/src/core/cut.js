// A mask with an outline of its own: it.cut = { cs: rows of points [x, y, x, y, …], b: the box around them, asp, of: the object it was made on, on: 1 when it lies in that object's own frame }.
// Points are counted in halves of the item's width and height from its middle. A row inside another one is a hole. An effect layer has the same in it.ar, with k: 'cut'.
import { shiftItem, trackAt } from './model.js';
import * as C9 from './curve9.js';
export const cutOf = (it) => (it ? it.cut || (it.ar && it.ar.k === 'cut' ? it.ar : null) : null);
/** the object a mask goes along with, when it is linked */
export const objOf = (P, it) => (it.fo && it.fo.id && cutOf(it) ? P.items.find((x) => x.id === it.fo.id) || null : null);
/** the masks that go along with an object */
export const cutsOn = (P, id) => P.items.filter((x) => x.fo && x.fo.id === id && cutOf(x));
export function boxOf(cs) { const b = [1e9, 1e9, -1e9, -1e9]; for (const c of cs) for (let i = 0; i < c.length; i += 2) { b[0] = Math.min(b[0], c[i]); b[1] = Math.min(b[1], c[i + 1]); b[2] = Math.max(b[2], c[i]); b[3] = Math.max(b[3], c[i + 1]); } return b[2] > b[0] ? b : [-1, -1, 1, 1]; }
export function outlineOf(g, C, hw, hh) { g.beginPath(); for (const c of C.cs) { for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i] * hw, c[i + 1] * hh) : g.moveTo(c[i] * hw, c[i + 1] * hh); g.closePath(); } }
export function within(C, u, v) { let r = false; for (const c of C.cs) for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) if (c[i + 1] > v !== c[j + 1] > v && u < ((c[j] - c[i]) * (v - c[i + 1])) / (c[j + 1] - c[i + 1]) + c[i]) r = !r; return r; }
/** a linked mask comes in, goes out and is on screen together with its object, and lies right above it */
export function keepUp(P) {
  for (const o of [...P.items]) { const L = cutsOn(P, o.id); if (!L.length) continue; for (const m of L) { const C = cutOf(m), s = C.sp, all = (f) => { f(m); for (const k of P.items) if (k.parent === m.id) f(k); }; if (s && (s[0] !== o.start || s[1] !== o.end)) { const a = o.start - s[0], b = o.end - s[1]; if (Math.abs(a - b) < 1e-3) all((x) => shiftItem(x, a)); else all((x) => { if (Math.abs(x.start - s[0]) < 0.02) x.start = o.start; if (Math.abs(x.end - s[1]) < 0.02) x.end = o.end; }); } C.sp = [o.start, o.end]; }
    /* an object that stands in the scene is sorted by its distance; at the same distance the order of the rows counts */ let at = P.items.indexOf(o); for (const m of L) { const own = P.items.filter((x) => x === m || x.parent === m.id), i = P.items.indexOf(m); if (m.type === 'callout') continue; if (i > at) { if (P.items.slice(at + 1, i).every((x) => own.includes(x) || L.includes(x) || L.some((q) => x.parent === q.id))) { continue; } } P.items = P.items.filter((x) => !own.includes(x)); at = P.items.indexOf(o); P.items.splice(at + 1, 0, ...own); } }
}

/* ---- a mask whose points move in time ----
 * C.mv = [{ nd: rows of points with their handles, in halves of the item; g: the same as longitude and latitude, for a mask on a map }, …]; the track says which one is there when (1.5: half way from the second to the third) */
export const shTrack = (it) => (it.cut ? '~cut.m' : '~ar.m9'); const mVal = (it) => (it.cut ? it.cut.m || 0 : it.ar.m9 || 0), cp9 = (S) => JSON.parse(JSON.stringify(S));
export const moves9 = (it) => { const C = cutOf(it); return !!(C && C.mv && C.mv.length && it.k && it.k[shTrack(it)] && it.k[shTrack(it)].length); };
const flatRow = (N) => C9.flat(N.map((r) => r.map((v) => v * 1000)), true, 0.4).map((p) => [p[0] / 1000, p[1] / 1000]), area9 = (L) => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
/** n points the same distance apart along a closed line */
function even(L, n) { const P = [...L, L[0]], S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = S.at(-1) || 1, o = []; for (let i = 0, j = 0; i < n; i++) { const d = (i / n) * T; while (j < S.length - 2 && S[j + 1] < d) j++; const k = (d - S[j]) / (S[j + 1] - S[j] || 1); o.push([P[j][0] + (P[j + 1][0] - P[j][0]) * k, P[j][1] + (P[j + 1][1] - P[j][1]) * k]); } return o; }
/** one row of points on its way to another. With as many points on both sides every point goes to its own partner, so a side that was not touched stays exactly where it is */
function mixRow(A, B, q) { if (!B) return A; if (!A) return B; if (A.length === B.length) return A.map((a, i) => a.map((v, j) => v + (B[i][j] - v) * q)); const n = 160, a = even(flatRow(A), n); let b = even(flatRow(B), n); if (area9(a) * area9(b) < 0) b.reverse(); let best = 0, w = Infinity; for (let s = 0; s < n; s++) { let d = 0; for (let i = 0; i < n; i += 5) { const p = b[(i + s) % n]; d += (p[0] - a[i][0]) ** 2 + (p[1] - a[i][1]) ** 2; } if (d < w) { w = d; best = s; } } return a.map((p, i) => { const z = b[(i + best) % n]; return [p[0] + (z[0] - p[0]) * q, p[1] + (z[1] - p[1]) * q, 0, 0, 0, 0]; }); }
/** the points of a mask at time t. back(g): rows of longitude and latitude → rows of points, for a mask on a map */
export function rowsAt(it, t, back) { const C = cutOf(it); if (!C || !C.mv || !C.mv.length) return null; const T = it.k && it.k[shTrack(it)], v = T && T.length ? trackAt(it, T, t, 0) : mVal(it), i = Math.max(0, Math.min(C.mv.length - 1, Math.floor(v + 1e-6))), q = v - i, R = (S) => (S.g && back ? back(S.g) : S.nd), a = R(C.mv[i]); if (q < 1e-3 || !C.mv[i + 1]) return a; const b = R(C.mv[i + 1]); return a.map((r, j) => mixRow(r, b[j] || b[0], q)); }
export const csOf = (rows) => rows.map((N) => flatRow(N).flatMap((p) => [p[0], p[1]]));
/** a new shape at time t (to: { nd, g }): a keyframe of its own */
export function putRows(it, t, to) { const C = cutOf(it), q = shTrack(it), T = (it.k[q] = it.k[q] || []); C.mv = C.mv || []; const k = T.find((x) => Math.abs(x.t - t) < 1 / 120); if (k) C.mv[Math.round(k.v)] = cp9(to); else { const S = T.map((x) => ({ x, s: C.mv[Math.round(x.v)] })); S.push({ x: { t, v: 0, e: 'inout' }, s: cp9(to) }); S.sort((a, b) => a.x.t - b.x.t); C.mv = S.map((z) => z.s); S.forEach((z, i) => { z.x.v = i; }); it.k[q] = S.map((z) => z.x); it.kn = { ...it.kn, [q]: 'Shape of the mask' }; } }
/** keyframes that were taken away in the timeline take their shapes with them */
export function tidyRows(it) { const C = cutOf(it), q = shTrack(it); if (!C || !C.mv) return; const T = it.k && it.k[q]; if (!T || !T.length) { delete C.mv; return; } T.sort((a, b) => a.t - b.t); if (T.length === C.mv.length && T.every((k, i) => k.v === i)) return; const L = T.map((k) => { const i = Math.max(0, Math.min(C.mv.length - 1, Math.round(k.v))); return cp9(C.mv[i]); }); C.mv = L; T.forEach((k, i) => { k.v = i; }); }
