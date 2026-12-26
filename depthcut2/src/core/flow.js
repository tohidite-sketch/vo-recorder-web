// Hold or keep moving: what happens at each keyframe, and in each pause between two animations.
//   k.g  the move flows through this key without stopping (on the first key: already moving; on the last: drifts on, 1–3 = how)
//   k.z  this key only ended a pause; the pause is being glided through, so the key is passed over
import { mix, progress, sortKeys, felt, feltSlope } from './keys.js';
export const GROUPS = { pos: ['Position', ['x', 'y']], sc: ['Scale', ['sc']], st: ['Width and height', ['sx', 'sy']], rot: ['Rotation', ['rot']], op: ['Opacity', ['op']], dz: ['Push back', ['dz']], tilt: ['3D turn', ['rx', 'ry']], blur: ['Blur', ['blur']], bri: ['Brightness', ['bri']] };
export const CGROUPS = { move: ['Slide', ['x', 'y']], z: ['Travel', ['z']], lens: ['Lens', ['zoom']], turn: ['Pan and tilt', ['pan', 'tilt', 'roll']], focus: ['Focus', ['focus', 'fstop']] };
/** the view of a map: where it looks, how close, how tilted and turned */
export const MGROUPS = { place: ['Place', ['lon', 'lat']], zm: ['Zoom', ['zm']], tl: ['Tilt', ['tl']], tn: ['Turn', ['tn']] };
/** styles that only exist on the internet map; the others can use it too */
export const NETST = { sat: 1, streets: 1, city: 1 };
export const netOn = (m) => !!(m.net || NETST[m.st] || m.steps.some((s) => s.k === 'look' && NETST[s.st]));
const EPS = 1 / 120, same = (a, b) => a === b || Math.abs(a - b) < 1e-5, FADE = { op: 1, bri: 1, blur: 1, focus: 1, fstop: 1 };
export const flows = (tr) => tr.some((k) => k.g || k.z);
/** value of a track whose keys can each stop or be passed through */
export function flowAt(tr, t, def) {
  if (tr.length && typeof tr[0].v !== 'number') { const K = tr.filter((k) => !k.z); let i = 0; while (i < K.length - 1 && t > K[i + 1].t) i++; return t <= K[0].t ? K[0].v : i >= K.length - 1 ? K.at(-1).v : mix(K[i].v, K[i + 1].v, progress(K[i], K[i + 1], t)); }
  const K = tr.filter((k) => !k.z), n = K.length - 1; if (n < 0) return def; if (n < 1 || t <= K[0].t) return K[0].v; const d = []; for (let i = 0; i < n; i++) d.push((K[i + 1].v - K[i].v) / Math.max(1e-4, K[i + 1].t - K[i].t));
  const slope = (i) => { if (!K[i].g || K[i].e === 'hold' || (K[i + 1] && K[i + 1].e === 'hold')) return 0; if (!i) return d[0] * 0.9; if (i === n) return d[n - 1] * (K[n].g === 3 ? 0.3 : K[n].g === 2 ? 0.45 : 0.35); const a = d[i - 1], b = d[i]; if (a * b <= 0) return 0; const h0 = K[i].t - K[i - 1].t, h1 = K[i + 1].t - K[i].t, w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  if (t >= K[n].t) { const m = slope(n), u = t - K[n].t; if (!m) return K[n].v; if (K[n].g === 1) return K[n].v + m * u; const T = K[n].g === 3 ? 1.6 : 2.5; return K[n].v + m * T * (1 - Math.exp(-u / T)); }
  let i = 0; while (i < n - 1 && t > K[i + 1].t) i++; const A = K[i], B = K[i + 1], m0 = feltSlope(K, i, d, slope(i)), m1 = feltSlope(K, i + 1, d, slope(i + 1)); if ((!m0 && !m1) || B.e === 'hold' || felt(B)) return mix(A.v, B.v, progress(A, B, t));
  const h = B.t - A.t, s = (t - A.t) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * A.v + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * B.v + (s3 - s2) * h * m1;
}
/* ---- the older switches (one for the whole item or camera) become a setting for each key ---- */
const isCam = (o) => 'dof' in o && 'smooth' in o;
export function perKey(o) {
  if (isCam(o)) { if (!o.smooth) return; for (const q in o.k) { const L = sortKeys(o.k[q]), n = L.length - 1; if (n < 1) continue; L.forEach((k, i) => { if (i && i < n && !k.p) k.g = 1; delete k.p; }); if (o.begin && !FADE[q]) L[0].g = 1; if ((o.end ?? 1) && !FADE[q]) L[n].g = o.end ?? 1; } o.smooth = false; o.begin = false; return; }
  const G = o.glide; if (!G) return; for (const q in o.k) { const L = sortKeys(o.k[q]), n = L.length - 1; if (n < 1) continue; L.forEach((k, i) => { if (i && i < n && !k.p) k.g = 1; delete k.p; }); if (G.begin && !FADE[q]) L[0].g = 1; if (G.end && !FADE[q]) L[n].g = 3; } delete o.glide;
}
/* ---- tracks: the properties that move, in groups ---- */
const MFLAT = { place: MGROUPS.place, zm: MGROUPS.zm, ...GROUPS }, MNET = { ...MGROUPS, ...GROUPS };
const groups0 = (o) => (isCam(o) ? CGROUPS : o.map ? (netOn(o.map) ? MNET : MFLAT) : GROUPS), gens = new WeakMap();
/** the settings that move by themselves come after the usual ones, each with the name it has in the panel */
export function groupsOf(o) { const base = groups0(o), L = Object.keys(o.k).filter((q) => q[0] === '~'); if (!L.length) return base; const key = L.join('|'), was = gens.get(o); if (was && was.key === key) return was.g; const g = { ...base }; for (const q of L) g[q] = [(o.kn && o.kn[q]) || q.slice(q.lastIndexOf('.') + 1), [q]]; gens.set(o, { key, g }); return g; }
export const usedGroups = (o) => Object.entries(groupsOf(o)).filter(([, [, P]]) => P.some((q) => o.k[q] && o.k[q].length)).map(([k]) => k);
const tracks = (o, g) => groupsOf(o)[g][1].map((q) => o.k[q]).filter((t) => t && t.length);
export const timesOf = (o, g) => { const T = []; for (const tr of tracks(o, g)) for (const k of tr) if (!T.some((x) => Math.abs(x - k.t) < EPS)) T.push(k.t); return T.sort((a, b) => a - b); };
export const keysOf = (o, g, t) => tracks(o, g).flatMap((tr) => tr.filter((k) => Math.abs(k.t - t) < EPS));
/** where the pause that t belongs to begins */
export const waitFrom = (o, t) => { for (const g of usedGroups(o)) { const T = timesOf(o, g), i = T.findIndex((x) => Math.abs(x - t) < EPS); if (i > 0 && isPause(o, g, T[i - 1], T[i])) return T[i - 1]; } return t; };
/** nothing changes between two neighbouring keyframes: a pause */
export const isPause = (o, g, a, b) => tracks(o, g).every((tr) => { const A = tr.find((k) => Math.abs(k.t - a) < EPS), B = tr.find((k) => Math.abs(k.t - b) < EPS); return A && B ? same(A.v, B.v) : !A && !B ? true : false; }) && tracks(o, g).some((tr) => tr.some((k) => Math.abs(k.t - a) < EPS));
/** the places where a track can stop or keep going: { kind: 'start' | 'key' | 'pause' | 'end', a, b, on: it keeps moving } */
export function gapsOf(o, g) {
  const T = timesOf(o, g), n = T.length - 1, out = []; if (n < 1) return out; const old = isCam(o) ? o.smooth : !!o.glide, P = groupsOf(o)[g][1], fade = P.every((q) => FADE[q]), any = (t, f) => keysOf(o, g, t).some(f), G = isCam(o) ? { begin: o.begin, end: (o.end ?? 1) > 0 } : o.glide || {};
  let i0 = 0, i1 = n; if (!fade) out.push({ kind: 'start', a: T[0], b: T[0], on: old ? !!G.begin : any(T[0], (k) => k.g) });
  for (let i = 0; i <= n; i++) { if (i < n && isPause(o, g, T[i], T[i + 1])) { if (i === 0) i0 = 1; const z = any(T[i + 1], (k) => k.z); if (i > 0 && i + 1 < n) out.push({ kind: 'pause', a: T[i], b: T[i + 1], on: z }); i++; continue; } if (i > i0 && i < i1) out.push({ kind: 'key', a: T[i], b: T[i], on: old ? !any(T[i], (k) => k.p) : any(T[i], (k) => k.g) }); }
  if (!fade) out.push({ kind: 'end', a: T[n], b: T[n], on: old ? !!G.end : any(T[n], (k) => k.g) }); return out;
}
const whole = (o) => (isCam(o) ? o.smooth : !!o.glide);
export function setGap(o, g, gap, on) {
  const all = (t, f) => keysOf(o, g, t).forEach(f);
  if (whole(o)) { // everything flows: only the exceptions are written down
    if (gap.kind === 'key') return all(gap.a, (k) => { if (on) delete k.p; else k.p = 1; }); if (gap.kind === 'pause') { all(gap.a, (k) => { if (on) delete k.p; }); return all(gap.b, (k) => { if (on) k.z = 1; else delete k.z; }); }
    if (usedGroups(o).length < 2) { const G = isCam(o) ? o : o.glide; if (gap.kind === 'start') G.begin = on; else G.end = isCam(o) ? (on ? 2 : 0) : on; return; } perKey(o); }
  if (gap.kind === 'pause') { all(gap.b, (k) => { if (on) k.z = 1; else delete k.z; }); all(gap.a, (k) => { if (on) k.g = 1; else delete k.g; }); return; }
  const v = gap.kind === 'end' ? (isCam(o) ? 2 : 3) : 1; all(gap.a, (k) => { if (on) k.g = v; else delete k.g; });
}
/** every stop and pause at once; keyframes added later follow the same rule. The start and the end keep their own setting */
export function setAll(o, on) {
  const b = endState(o, 'start'), e = endState(o, 'end'); for (const q in o.k) for (const k of o.k[q]) { delete k.g; delete k.p; delete k.z; }
  if (isCam(o)) { o.smooth = on; o.begin = false; o.end = 0; } else if (on) o.glide = { begin: false, end: false }; else delete o.glide;
  if (on) for (const g of usedGroups(o)) for (const q of gapsOf(o, g)) if (q.kind === 'pause') setGap(o, g, q, true); if (b) setEnd(o, 'start', true); if (e) setEnd(o, 'end', true);
}
const ends = (o, kind) => usedGroups(o).flatMap((g) => gapsOf(o, g).filter((q) => q.kind === kind).map((q) => [g, q]));
/** something in it can already move before the first keyframe, or go on after the last (a fade cannot) */
export const hasEnds = (o) => ends(o, 'end').length > 0;
/** already moving at the first keyframe, or drifting on after the last */
export const endState = (o, kind) => { const L = ends(o, kind); return L.length > 0 && L.every(([, q]) => q.on); };
export function setEnd(o, kind, on) { if (whole(o)) { const G = isCam(o) ? o : o.glide; if (kind === 'start') G.begin = on; else G.end = isCam(o) ? (on ? 2 : 0) : on; } else for (const [g, q] of ends(o, kind)) setGap(o, g, q, on); }
/** 'smooth', 'hold' or 'mixed' */
export function stateAll(o) { const L = usedGroups(o).flatMap((g) => gapsOf(o, g)).filter((q) => q.kind === 'key' || q.kind === 'pause'), n = L.filter((q) => q.on).length; return !L.length ? (whole(o) ? 'smooth' : 'hold') : n === L.length ? 'smooth' : n ? 'mixed' : 'hold'; }
/** the stops and pauses at one moment, over every animation */
const midAt = (o, t) => usedGroups(o).flatMap((g) => gapsOf(o, g).filter((q) => (q.kind === 'key' || q.kind === 'pause') && (Math.abs(q.a - t) < EPS || Math.abs(q.b - t) < EPS)).map((q) => [g, q]));
export const stateAt = (o, t) => { const L = midAt(o, t); return L.length ? (L.every(([, q]) => q.on) ? 'smooth' : 'hold') : null; };
export const setAt = (o, t, on) => { for (const [g, q] of midAt(o, t)) setGap(o, g, q, on); };
/** how long everything keyed at t waits there before it moves on */
export function waitAt(o, t) { let w = 0; for (const g of usedGroups(o)) { const T = timesOf(o, g), i = T.findIndex((x) => Math.abs(x - t) < EPS); if (i >= 0 && i < T.length - 1 && isPause(o, g, T[i], T[i + 1])) w = Math.max(w, T[i + 1] - T[i]); } return w; }
/** make it wait there for w seconds (0 = go on at once); max is where the item or scene ends */
export function setWait(o, t, w, max = 1e9) {
  const W = whole(o); for (const g of usedGroups(o)) for (const tr of tracks(o, g)) { const i = tr.findIndex((k) => Math.abs(k.t - t) < EPS); if (i < 0) continue; const A = tr[i]; let B = tr[i + 1]; const pause = B && same(A.v, B.v); if (pause && w < 0.02) { tr.splice(i + 1, 1); continue; } if (w < 0.02) continue; delete A.g; delete A.p; if (W) A.p = 1; const nx = pause ? tr[i + 2] : B, to = Math.min(max, nx ? nx.t - 0.05 : 1e9, A.t + w); if (to - A.t < 0.02) continue; if (pause) { B.t = to; delete B.z; if (W) B.p = 1; } else { B = { t: to, v: A.v, e: 'inout', ...(W ? { p: 1 } : {}) }; tr.splice(i + 1, 0, B); } }
}
