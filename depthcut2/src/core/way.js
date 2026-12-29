// The way through the keyframes: where it goes, how fast, and where it waits. The three are kept apart:
//   the path    through every shot, sharp or round at each one (m.c, 0 to 1)
//   the speed   a graph over time, with points at the shots (m.v, 0 to 1) and anywhere between them (m.sp of the key that a move arrives at: [[part of the time 0–1, speed 0–1], …])
//   the wait    how long it stands still at a shot (m.w, seconds)
// All of it lies on the keyframes themselves (key.m), the same on every track that has a key at that moment, so it moves, copies and saves with them.
// An object that uses it has o.way = 1. Tracks with keys at the same moments go together as one movement.
import { progress, sortKeys, mix } from './keys.js';
import { perKey } from './flow.js';
import { ease } from './ease.js';
export const POS = { x: 1, y: 1, z: 1, dz: 1 }, OLD = { op: 1, bri: 1, blur: 1, focus: 1, fstop: 1, lon: 1, lat: 1, zm: 1, tl: 1, tn: 1 };
export const MID = 0.8, WAITS = 5; const E9 = 1 / 120, near = (a, b) => Math.abs(a - b) < E9, cl = (v, a, b) => (v < a ? a : v > b ? b : v), SPRUNG = { back: 1, spring: 1 };
/** the size of the picture, so that a way across and a way down count the same */
let SW = 1920, SH = 1080; export const setSize = (s) => { SW = s[0]; SH = s[1]; };
const isCam = (o) => 'dof' in o && 'smooth' in o, use = (q) => q.charCodeAt(0) !== 126 && !OLD[q];
/** how much one step of a value counts as movement, in picture points */
const unit = (q, cam) => (q === 'x' ? (cam ? 1 : SW) : q === 'y' ? (cam ? 1 : SH) : q === 'z' ? SW * 1.3889 : q === 'dz' ? 1 : q === 'pan' || q === 'tilt' || q === 'roll' ? 24 : q === 'zoom' ? 12 : q === 'rot' || q === 'rx' || q === 'ry' ? 4 : 400);
/* ---- the speed graph: a soft line through its points that never swings past them ---- */
function slopes(P) { const n = P.length - 1, h = [], d = [], m = []; for (let i = 0; i < n; i++) { h.push(Math.max(1e-6, P[i + 1][0] - P[i][0])); d.push((P[i + 1][1] - P[i][1]) / h[i]); } m[0] = d[0] * 1.3; m[n] = d[n - 1] * 1.3; for (let i = 1; i < n; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } } return m; }
function lineAt(P, m, u) { let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++; const h = Math.max(1e-6, P[i + 1][0] - P[i][0]), s = cl((u - P[i][0]) / h, 0, 1), a = s * s, b = a * s; return Math.max(0, (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + s) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]); }
const N9 = 72, sum = (P, T) => { const m = slopes(P); let s = 0, p = lineAt(P, m, 0); if (T) T[0] = p; for (let j = 1; j <= N9; j++) { const v = lineAt(P, m, j / N9); s += (p + v) / 2 / N9; p = v; if (T) T[j] = v; } return s; };
/** the speeds between two shots when nobody has set any, as the older choices of movement have it */
const usual = (k) => (k.e === 'out' ? [[0.12, 0.95], [0.55, 0.32]] : k.e === 'in' ? [[0.45, 0.32], [0.88, 0.95]] : k.e === 'linear' ? [[0.5, 0.6]] : [[0.5, MID]]);
/* ---- what lies on a key ---- */
/** k: a keyframe, i: its number, n: the number of the last one → { c, v, w } */
export function nodeOf(k, i, n) { const m = k.m || {}, inner = i > 0 && i < n, g = inner && k.g ? (k.gs ?? 1) : 0, w = i < n ? cl(+m.w || 0, 0, 60) : 0; return { c: inner ? cl(m.c ?? (k.g ? MID : 0), 0, 1) : 0, v: w > 0 ? 0 : cl(m.v ?? (inner ? g * MID : 0), 0, 1), w }; }
const legE = (k) => (SPRUNG[k.e] ? 'spring' : k.e === 'hold' ? 'hold' : k.m && k.m.sp && k.m.sp.length ? 'graph' : null);
export const spOf = (k) => (k.m && k.m.sp && k.m.sp.length ? k.m.sp : usual(k));
/* ---- the tracks that go together ---- */
export function clusters(o) { const L = []; for (const q in o.k) { const tr = o.k[q]; if (!use(q) || !tr || tr.length < 2 || typeof tr[0].v !== 'number') continue; const K = tr.some((k) => k.z) ? tr.filter((k) => !k.z) : tr; if (K.length < 2) continue; const c = L.find((x) => x.T.length === K.length && x.T.every((t, i) => near(t, K[i].t))); if (c) { c.Q.push(q); c.K.push(K); } else L.push({ T: K.map((k) => k.t), Q: [q], K: [K] }); } return L; }
/** the one that is meant when the whole object is spoken of: the camera's shots, or what has the most keyframes */
export function main(o) { const L = clusters(o); return L.length ? L.reduce((a, b) => (b.Q.some((q) => POS[q]) > a.Q.some((q) => POS[q]) || (b.Q.some((q) => POS[q]) === a.Q.some((q) => POS[q]) && b.T.length > a.T.length) ? b : a)) : null; }
/* ---- worked out once for every state of the keyframes ---- */
const made = new WeakMap(); function sign(o) { let h = SW * 7 + SH; const add = (v) => { h = (h * 1.000731 + v * 7.13 + 0.317) % 1e9; }; for (const q in o.k) { if (!use(q)) continue; add(q.charCodeAt(0) * 31 + (q.charCodeAt(1) || 0)); for (const k of o.k[q]) { add(k.t); add(typeof k.v === 'number' ? k.v : 0); add((k.g || 0) + (k.z ? 9 : 0) + (k.gs ?? 1) * 3); if (k.e) add(k.e.length * 5 + k.e.charCodeAt(k.e.length - 1)); add((k.s ?? 0.5) + (k.f || 0) * 2); const m = k.m; if (m) { add(1 + (m.c ?? 7)); add(m.v ?? 7); add(m.w || 0); if (m.sp) for (const p of m.sp) { add(p[0]); add(p[1]); } } } } return h; }
const herm = (a, b, m, n, u) => { const s = u * u, c = s * u; return (2 * c - 3 * s + 1) * a + (c - 2 * s + u) * m + (3 * s - 2 * c) * b + (c - s) * n; };
function build(C, cam) {
  const n = C.T.length - 1, ref = C.K[0], N = ref.map((k, i) => nodeOf(k, i, n)), P = C.Q.map((q, j) => [q, j]).filter(([q]) => POS[q]), S = C.Q.map((q, j) => [q, j]).filter(([q]) => !POS[q]), W = P.map(([q]) => unit(q, cam)), pt = (i) => P.map(([, j], a) => C.K[j][i].v * W[a]), pts = C.T.map((_, i) => pt(i)), chord = [], legs = [];
  for (let i = 0; i < n; i++) chord.push(Math.hypot(...pts[i].map((v, a) => pts[i + 1][a] - v)));
  /* the direction at every shot in between, the same coming in and going out */ const dir = pts.map((_, i) => { if (!i || i === n || N[i].c < 0.005 || chord[i - 1] < 1e-6 || chord[i] < 1e-6 || SPRUNG[ref[i].e] || SPRUNG[ref[i + 1].e] || ref[i].e === 'hold' || ref[i + 1].e === 'hold') return null; const a = chord[i - 1], b = chord[i]; return pts[i].map((v, x) => ((b * (v - pts[i - 1][x])) / a + (a * (pts[i + 1][x] - v)) / b) / (a + b)); });
  for (let i = 0; i < n; i++) {
    const A = ref[i], B = ref[i + 1], w = Math.min(N[i].w, Math.max(0, B.t - A.t - 0.04)), dur = Math.max(1e-3, B.t - A.t - w), L = { t0: A.t + w, dur, B, kind: legE(B) }, ch = pts[i].map((v, x) => pts[i + 1][x] - v), a = dir[i], b = dir[i + 1];
    if (a || b) { const l = chord[i] * 1.15, m1 = b && b.map((v) => v * l * N[i + 1].c), m0 = a ? a.map((v) => v * l * N[i].c) : ch.map((v, x) => (i ? v : 1.5 * v - 0.5 * m1[x])), m9 = m1 || ch.map((v, x) => (i + 1 < n ? v : 1.5 * v - 0.5 * m0[x])); /* even steps along the curve */ const tab = [0]; let p = pts[i]; for (let j = 1; j <= 40; j++) { const q = pts[i].map((v, x) => herm(v, pts[i + 1][x], m0[x], m9[x], j / 40)); tab.push(tab[j - 1] + Math.hypot(...q.map((v, x) => v - p[x]))); p = q; } L.m0 = m0; L.m1 = m9; L.tab = tab; L.arc = tab[40]; } else L.arc = chord[i];
    L.len = Math.hypot(L.arc, ...S.map(([q, j]) => (C.K[j][i + 1].v - C.K[j][i].v) * unit(q, cam))); legs.push(L);
  }
  /* what turns, grows or zooms goes over softly at a shot that is passed */ const sl = S.map(([, j]) => { const K = C.K[j], d = legs.map((l, i) => (l.len > 1e-6 ? (K[i + 1].v - K[i].v) / l.len : 0)); return K.map((_, i) => { if (!i || i === n || N[i].v <= 0) return null; const a = d[i - 1], b = d[i]; if (a * b <= 0) return 0; return (3 * (legs[i - 1].len + legs[i].len)) / ((2 * legs[i].len + legs[i - 1].len) / a + (legs[i].len + 2 * legs[i - 1].len) / b); }); });
  /* the speed */ const raw = legs.map((l, i) => { const stop = l.kind === 'spring' || l.kind === 'hold', q = (x, y) => (stop || (y >= 0 && y < n && (SPRUNG[ref[y + 1].e] || ref[y + 1].e === 'hold')) || (x && (SPRUNG[ref[x].e] || ref[x].e === 'hold')) ? 0 : 1), v0 = i ? N[i].v * q(i, i) : A0(ref[0], N[0]), v1 = i + 1 < n ? N[i + 1].v * q(i + 1, i + 1) : An(ref[n], N[n]), G = [[0, v0], ...spOf(l.B).map((p) => [cl(p[0], 0.01, 0.99), p[1]]), [1, v1]]; l.v0 = v0; l.v1 = v1; const I = sum(G); return { G, I, k: I > 1e-4 ? l.len / (l.dur * I) : 0 }; });
  legs.forEach((l, i) => { if (l.kind === 'spring' || l.kind === 'hold') return; if (l.len < 1e-6) { l.still = 1; return; } if (l.kind !== 'graph' && l.v0 <= 0 && l.v1 <= 0) return;
    let { G, k, I } = raw[i]; if (I <= 1e-4) { G = [[0, 0], [0.5, 1], [1, 0]]; k = l.len / (l.dur * sum(G)); } const at = (v, other) => v * (other ? Math.min(k, other.k) : k), a = at(l.v0, i && raw[i - 1]), b = at(l.v1, i + 1 < n && raw[i + 1]), way = (f) => [[0, a], ...G.slice(1, -1).map((p) => [p[0], p[1] * k * f]), [1, b]], want = l.len / l.dur; let lo = 0, hi = 1; while (sum(way(hi)) < want && hi < 60) hi *= 2; for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2; if (sum(way(m)) < want) lo = m; else hi = m; } const V = []; sum(way((lo + hi) / 2), V); const T = [0]; for (let j = 1; j <= N9; j++) T.push(T[j - 1] + (V[j - 1] + V[j]) / 2 / N9); const all = T[N9] || 1; l.T = T.map((v) => v / all); l.V = V.map((v) => v / all); });
  return { C, n, N, legs, P, S, W, sl, ref };
}
const A0 = (k, N) => (N.v > 0 ? N.v : k.g ? (k.g === 2 ? 0.28 : 0.5) : 0), An = (k, N) => (N.v > 0 ? N.v : k.g ? (k.g === 3 ? 0.24 : k.g === 2 ? 0.36 : 0.28) : 0);
/** how far along a move is: 0 at its start, 1 at its end */
function part(l, t) { const u = (t - l.t0) / l.dur; if (l.kind === 'hold') return u >= 1 - 1e-9 ? 1 : 0; if (u <= 0) return 0; if (u >= 1) return 1; if (l.still) return u; if (!l.T) return progress({ t: l.t0 }, l.B, t); const x = u * N9, i = Math.min(N9 - 1, Math.floor(x)), s = x - i, h = 1 / N9; return herm(l.T[i], l.T[i + 1], l.V[i] * h, l.V[i + 1] * h, s); }
function put(M, i, p, out) {
  const l = M.legs[i]; let u = p; if (l.tab && p > 0 && p < 1) { const d = p * l.arc; let a = 0, b = 40; while (b - a > 1) { const m = (a + b) >> 1; if (l.tab[m] <= d) a = m; else b = m; } u = (a + (l.tab[b] > l.tab[a] ? (d - l.tab[a]) / (l.tab[b] - l.tab[a]) : 0)) / 40; }
  M.P.forEach(([q, j], x) => { const a = M.C.K[j][i].v, b = M.C.K[j][i + 1].v; out[q] = l.tab ? herm(a, b, l.m0[x] / M.W[x], l.m1[x] / M.W[x], u) : a + (b - a) * p; });
  M.S.forEach(([q, j], x) => { const a = M.C.K[j][i].v, b = M.C.K[j][i + 1].v, s0 = M.sl[x][i], s1 = M.sl[x][i + 1], d = b - a; if ((s0 == null && s1 == null) || l.kind === 'spring' || l.kind === 'hold') out[q] = a + d * p; else { const m1 = s1 == null ? (3 * d - (s0 || 0) * l.len) / 2 : s1 * l.len, m0 = s0 == null ? (3 * d - m1) / 2 : s0 * l.len; out[q] = herm(a, b, m0, s1 == null ? (3 * d - m0) / 2 : m1, p); } }); return out;
}
function plan(o) { const s = sign(o), was = made.get(o); if (was && was.s === s) return was.L; const L = clusters(o).map((C) => build(C, isCam(o))); made.set(o, { s, L }); return L; }
/** the values of everything that moves together in o at time t: { x, y, … }. Tracks that are not in it are passed through the older way */
export function wayAt(o, t) {
  const out = {}; for (const M of plan(o)) { const T = M.C.T, n = M.n;
    if (t <= T[0]) { put(M, 0, 0, out); if (M.ref[0].g === 2 && t < T[0]) { const l = M.legs[0], e = put(M, 0, 0.002, {}), v = l.V ? l.V[0] / l.dur : 0, H = 0.57 * (T[1] - T[0]); for (const q in e) out[q] -= ((e[q] - out[q]) / 0.002) * v * H * (1 - Math.exp((t - T[0]) / H)); } continue; }
    if (t >= T[n]) { put(M, n - 1, 1, out); const g = M.ref[n].g; if (g && t > T[n]) { const l = M.legs[n - 1], e = put(M, n - 1, 0.998, {}), v = l.V ? l.V[N9] / l.dur : 0, u = t - T[n], H = g === 3 ? 1.6 : 2.5; for (const q in e) out[q] += ((out[q] - e[q]) / 0.002) * v * (g === 1 ? u : H * (1 - Math.exp(-u / H))); } continue; }
    let i = 0; while (i < n - 1 && t >= T[i + 1]) i++; put(M, i, part(M.legs[i], t), out); }
  return out;
}
/* ---- for the panel ---- */
/** everything the graph shows: the shots, what is set at each, and the points between them. null when there are fewer than two */
const asIs = (o) => { if (o.way || !(o.smooth || o.glide)) return o; const c = { ...o, k: structuredClone(o.k), ...(o.glide ? { glide: { ...o.glide } } : {}) }; perKey(c); return c; };
export function graphOf(o0) { const o = asIs(o0), C = main(o); if (!C) return null; const n = C.T.length - 1, K = C.K[0], N = K.map((k, i) => nodeOf(k, i, n)); return { T: C.T, N, n, Q: C.Q, legs: K.slice(1).map((k, i) => { const kind = legE(k), w = Math.min(N[i].w, Math.max(0, k.t - K[i].t - 0.04)); return { a: K[i].t + w, b: k.t, kind, e: k.e || 'inout', s: k.s ?? 0.5, sp: spOf(k), own: !!(k.m && k.m.sp && k.m.sp.length), v0: i ? N[i].v : A0(K[0], N[0]), v1: i + 1 < n ? N[i + 1].v : An(K[n], N[n]) }; }) }; }
/** the height of the graph at every moment of a move, the way it is drawn: 0 to 1 */
export function legLine(l, m = 48) { const out = []; if (l.kind === 'hold') return [[0, 0], [1, 0]]; if (l.kind === 'spring') { let top = 0; const V = []; for (let i = 0; i <= m; i++) { const u = i / m, v = Math.abs(ease(l.e, Math.min(1, u + 0.004), l.s) - ease(l.e, Math.max(0, u - 0.004), l.s)); V.push(v); top = Math.max(top, v); } return V.map((v, i) => [i / m, (v / (top || 1)) * 0.95]); } const G = [[0, l.v0], ...l.sp, [1, l.v1]], s = slopes(G); for (let i = 0; i <= m; i++) out.push([i / m, Math.min(1, lineAt(G, s, i / m))]); return out; }
const each = (o, t, f) => { for (const q in o.k) { if (!use(q)) continue; const tr = sortKeys(o.k[q]); if (typeof (tr[0] || {}).v !== 'number') continue; tr.forEach((k, i) => { if (near(k.t, t) && !k.z) f(k, i, tr); }); } };
/** the older switches become settings of each key first, so that nothing changes by itself */
export function begin(o) { if (o.way) return; perKey(o); o.way = 1; }
const clean = (k) => { if (k.m && !Object.keys(k.m).length) delete k.m; };
/** set at a shot: { c } corner, { v } speed there, { w } wait */
export function setNode(o, t, p) { begin(o); each(o, t, (k, i, tr) => { const inner = i > 0 && i < tr.length - 1; k.m = { ...(k.m || {}) }; for (const q in p) k.m[q] = Math.round(p[q] * 1000) / 1000; if (!k.m.w) delete k.m.w; if (inner) { const v = k.m.w ? 0 : k.m.v ?? 0; if (v > 0 || (k.m.c ?? 0) > 0) k.g = 1; else delete k.g; delete k.gs; } else if ('v' in p && !k.m.v) delete k.g; clean(k); }); }
/** the points between two shots; t is where the move arrives. null: the usual ones */
export function setPoints(o, t, sp) { begin(o); each(o, t, (k, i) => { if (!i) return; k.m = { ...(k.m || {}) }; if (sp) { k.m.sp = sp.map((p) => [Math.round(cl(p[0], 0.01, 0.99) * 1e4) / 1e4, Math.round(cl(p[1], 0, 1) * 1e3) / 1e3]).sort((a, b) => a[0] - b[0]); k.e = 'inout'; delete k.fe; delete k.s; delete k.f; } else delete k.m.sp; clean(k); }); }
/** how a move runs, by its name. Ends that belong to a shot in the middle are left alone, except where the name says how it lands */
export const RUNS = { soft: 'Soft', fast: 'Fast', steady: 'Steady', bounce: 'Bounce', landing: 'Soft landing', over: 'Overshoot' };
export function setRun(o, t, run) {
  begin(o); each(o, t, (k, i, tr) => { if (!i) return; const a = tr[i - 1], n = tr.length - 1, end = (q, v, always) => { const at = tr.indexOf(q), edge = at === 0 || at === n; if (!edge && !always) return; if (q.m && q.m.w && v) return; q.m = { ...(q.m || {}), v }; if (!v) { delete q.m.v; if (edge) delete q.g; else { q.m.v = 0; } } clean(q); };
    k.m = { ...(k.m || {}) }; delete k.m.sp; delete k.f; delete k.s; delete k.fe; k.e = 'inout'; if (run === 'bounce' || run === 'over') { k.e = run === 'bounce' ? 'spring' : 'back'; k.fe = 1; k.s = 0.5; clean(k); return; }
    if (run === 'soft') { k.m.sp = [[0.5, MID]]; end(a, 0); end(k, 0); } else if (run === 'fast') { k.m.sp = [[0.14, 1], [0.6, 0.34]]; end(a, 0.75); end(k, 0); } else if (run === 'steady') { k.m.sp = [[0.5, 0.6]]; end(a, 0.6, true); end(k, 0.6, true); } else { k.m.sp = [[0.2, 0.95], [0.6, 0.42]]; end(a, 0); end(k, 0, true); } });
}
/** which of them a move looks like, or null */
export function runOf(l) { if (l.kind === 'spring') return l.e === 'spring' ? 'bounce' : 'over'; if (l.kind === 'hold') return null; const is = (S) => l.sp.length === S.length && S.every((p, i) => Math.abs(p[0] - l.sp[i][0]) < 0.004 && Math.abs(p[1] - l.sp[i][1]) < 0.004); if (!l.own) return l.e === 'linear' ? 'steady' : l.e === 'out' ? 'landing' : l.e === 'inout' ? 'soft' : null; return is([[0.5, MID]]) ? 'soft' : is([[0.14, 1], [0.6, 0.34]]) ? 'fast' : is([[0.5, 0.6]]) ? 'steady' : is([[0.2, 0.95], [0.6, 0.42]]) ? 'landing' : null; }
/** the four usual ways to pass a shot */
export const PASS = { flow: ['Flow past', { c: 1, v: MID, w: 0 }], slow: ['Slow', { c: 0.8, v: 0.35, w: 0 }], stop: ['Stop', { c: 0, v: 0, w: 0 }], wait: ['Wait', { v: 0, w: 1 }] };
export const passOf = (N) => (N.w > 0 ? 'wait' : N.v < 0.02 ? 'stop' : Math.abs(N.v - MID) < 0.011 && N.c > 0.7 ? 'flow' : Math.abs(N.v - 0.35) < 0.011 ? 'slow' : null);
void mix;
