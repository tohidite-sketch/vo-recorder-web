// Hold or keep moving: what happens at each keyframe, and in each pause between two animations.
//   k.g  the move flows through this key without stopping (on the first key: already moving; on the last: drifts on, 1–3 = how)
//   k.gs how much of its speed the move keeps at this key, 0 to 1 (1 when it is not there)
//   k.z  this key only ended a pause; the pause is being glided through, so the key is passed over
import { mix, progress, sortKeys, felt, feltSlope } from './keys.js';
import { setNode, nodeOf, MID, OLD } from './way.js';
export const GROUPS = { pos: ['Position', ['x', 'y']], sc: ['Scale', ['sc']], st: ['Width and height', ['sx', 'sy']], rot: ['Rotation', ['rot']], op: ['Opacity', ['op']], dz: ['Depth (Z)', ['dz']], tilt: ['3D turn', ['rx', 'ry']], blur: ['Blur', ['blur']], bri: ['Brightness', ['bri']] };
export const CGROUPS = { move: ['Slide', ['x', 'y']], z: ['Closer', ['z']], lens: ['Lens', ['zoom']], turn: ['Turn', ['pan', 'tilt', 'roll']], focus: ['Focus', ['focus', 'fstop']] };
/** the view of a map: where it looks, how close, how tilted and turned */
export const MGROUPS = { place: ['Place', ['lon', 'lat']], zm: ['Zoom', ['zm']], tl: ['Tilt', ['tl']], tn: ['Turn', ['tn']] };
/** styles that only exist on the internet map; the others can use it too */
export const NETST = { sat: 1, streets: 1, city: 1, terrain: 1, dark: 1, mono: 1 };
export const netOn = (m) => !!(m.net || NETST[m.st] || m.steps.some((s) => s.k === 'look' && NETST[s.st]));
const EPS = 1 / 120, same = (a, b) => a === b || Math.abs(a - b) < 1e-5, FADE = { op: 1, bri: 1, blur: 1, focus: 1, fstop: 1 };
export const flows = (tr) => tr.some((k) => k.g || k.z);
/** value of a track whose keys can each stop or be passed through */
export function flowAt(tr, t, def) {
  if (tr.length && typeof tr[0].v !== 'number') { const K = tr.filter((k) => !k.z); let i = 0; while (i < K.length - 1 && t > K[i + 1].t) i++; return t <= K[0].t ? K[0].v : i >= K.length - 1 ? K.at(-1).v : mix(K[i].v, K[i + 1].v, progress(K[i], K[i + 1], t)); }
  const K = tr.filter((k) => !k.z), n = K.length - 1; if (n < 0) return def; if (n < 1 || (t <= K[0].t && K[0].g !== 2)) return K[0].v; const d = []; for (let i = 0; i < n; i++) d.push((K[i + 1].v - K[i].v) / Math.max(1e-4, K[i + 1].t - K[i].t));
  const slope = (i) => { if (!K[i].g || K[i].e === 'hold' || (K[i + 1] && K[i + 1].e === 'hold')) return 0; if (!i) return d[0] * (K[0].g === 2 ? 0.35 : 0.9); if (i === n) return d[n - 1] * (K[n].g === 3 ? 0.3 : K[n].g === 2 ? 0.45 : 0.35); const a = d[i - 1], b = d[i]; if (a * b <= 0) return 0; const h0 = K[i].t - K[i - 1].t, h1 = K[i + 1].t - K[i].t, w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return ((w1 + w2) / (w1 / a + w2 / b)) * (K[i].gs ?? 1); };
  if (t <= K[0].t) { /* coming in slowly: a fifth of the first move, no more */ const m = slope(0), T = 0.57 * (K[1].t - K[0].t); return K[0].v - m * T * (1 - Math.exp((t - K[0].t) / T)); }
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
const groups0 = (o) => (isCam(o) ? CGROUPS : o.geo ? { place: ['Place on the map', ['glon', 'glat']], ...Object.fromEntries(Object.entries(GROUPS).filter(([, [, P]]) => !P.includes('x'))) } : o.map ? (netOn(o.map) || o.map.pro ? MNET : MFLAT) : GROUPS), gens = new WeakMap();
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
const whole = (o) => (isCam(o) ? o.smooth : !!o.glide);
/* ---- the switches on the timeline: one in every stretch where nothing moves ---- */
const num = (o, L) => L.flatMap((g) => groupsOf(o)[g][1].map((q) => [q, o.k[q]])).filter(([, tr]) => tr && tr.length && typeof tr[0].v === 'number'), near = (a, b) => Math.abs(a - b) < EPS;
/** the stretches where something changes, over all the animations in L together: [[from, to], …] */
export function movesOf(o, L = usedGroups(o)) {
  const S = []; for (const g of L) for (const tr of tracks(o, g)) for (let i = 0; i + 1 < tr.length; i++) if (!same(tr[i].v, tr[i + 1].v) && tr[i + 1].e !== 'hold') S.push([tr[i].t, tr[i + 1].t]); S.sort((a, b) => a[0] - b[0]); const out = []; for (const s of S) { const l = out.at(-1); if (l && s[0] <= l[1] + EPS) l[1] = Math.max(l[1], s[1]); else out.push([...s]); } return out;
}
/** what one track does around a stretch: the key where it starts to move at b, and the key where it stopped at a */
const startsAt = (tr, b) => { const i = tr.findIndex((k) => near(k.t, b)); return i >= 0 && tr[i + 1] && !same(tr[i].v, tr[i + 1].v) && (!i || same(tr[i - 1].v, tr[i].v)) ? i : -1; }, stopsAt = (tr, a) => { const i = tr.findIndex((k) => near(k.t, a)); return i > 0 && !same(tr[i - 1].v, tr[i].v) && (!tr[i + 1] || same(tr[i].v, tr[i + 1].v)) ? i : -1; };
/** older projects hold one switch for the whole item: read it as if each key had its own */
const eachKey = (o) => { if (!whole(o)) return o; const c = { ...o, k: structuredClone(o.k), ...(o.glide ? { glide: { ...o.glide } } : {}) }; perKey(c); return c; };
/** [{ kind: 'start' | 'mid' | 'end', a, b, on }]: the vacant parts, and whether it keeps moving through them. lo, hi: from where to where it is there */
export function gaps(o0, lo, hi, L) {
  const o = eachKey(o0), V = movesOf(o, L); if (!V.length) return []; const T = num(o, L || usedGroups(o)), out = [], a = V[0][0], z = V.at(-1)[1], firm = T.filter(([q]) => !FADE[q]);
  if (a - lo > EPS && firm.some(([, tr]) => startsAt(tr, a) >= 0)) out.push({ kind: 'start', a: lo, b: a, on: firm.some(([, tr]) => { const i = startsAt(tr, a); return i >= 0 && !!tr[i].g; }) });
  for (let i = 0; i + 1 < V.length; i++) { const p = V[i][1], q = V[i + 1][0]; out.push({ kind: 'mid', a: p, b: q, on: T.some(([, tr]) => { const n = startsAt(tr, q); return n >= 0 && !!tr[n].z; }) }); }
  if (hi - z > EPS && firm.some(([, tr]) => stopsAt(tr, z) >= 0)) out.push({ kind: 'end', a: z, b: hi, on: firm.some(([, tr]) => { const i = stopsAt(tr, z); return i >= 0 && !!tr[i].g; }) }); return out;
}
export function setGapAt(o, G, on, L) {
  perKey(o); for (const [q, tr] of num(o, L || usedGroups(o))) {
    if (G.kind === 'start') { const i = FADE[q] ? -1 : startsAt(tr, G.b); if (i < 0) continue; if (on) { tr[i].g = 2; for (let n = 0; n < i; n++) tr[n].z = 1; } else { delete tr[i].g; if (tr[i].m) delete tr[i].m.v; for (let n = 0; n < i; n++) delete tr[n].z; } continue; }
    if (G.kind === 'end') { const i = FADE[q] ? -1 : stopsAt(tr, G.a); if (i < 0) continue; if (on) { tr[i].g = isCam(o) ? 2 : 3; for (let n = i + 1; n < tr.length; n++) tr[n].z = 1; } else { delete tr[i].g; if (tr[i].m) delete tr[i].m.v; for (let n = i + 1; n < tr.length; n++) delete tr[n].z; } continue; }
    /* in the middle: whatever moves next sets off where the last movement ended, so that nothing stands still */
    const n = startsAt(tr, G.b), b = tr[n]; if (!b) { if (!on) for (const k of tr) if (k.t > G.a + EPS && k.t < G.b + EPS) delete k.z; continue; }
    if (on) { let k = tr.find((x) => near(x.t, G.a)); if (!k) { k = { t: G.a, v: b.v, e: 'inout', w: 1 }; tr.push(k); } if (stopsAt(tr, G.a) >= 0) k.g = 1; for (const x of tr) if (x.t > G.a + EPS && x.t < G.b + EPS) x.z = 1; sortKeys(tr); }
    else { for (const x of tr) if (x.t > G.a + EPS && x.t < G.b + EPS) delete x.z; const i = tr.findIndex((x) => near(x.t, G.a)); if (i >= 0) { delete tr[i].g; if (tr[i].w) tr.splice(i, 1); } }
  }
}
/** a keyframe where one movement goes straight over into the next: null when there is none, otherwise whether it flows through */
const both = (o, t, L) => num(o, L || usedGroups(o)).map(([, tr]) => [tr, tr.findIndex((k) => near(k.t, t))]).filter(([tr, i]) => i > 0 && i < tr.length - 1 && !same(tr[i - 1].v, tr[i].v) && !same(tr[i].v, tr[i + 1].v));
export function through(o0, t, L) { if (o0.way && onWay(o0, t, L)) { const s = share(o0, t, L); return s == null ? null : s > 0; } const o = eachKey(o0), B = both(o, t, L); return B.length ? B.some(([tr, i]) => tr[i].g) : null; }
/** movements in space use the way (core/way.js); only maps, fades and settings keep the plain switch */
const onWay = (o, t, L) => !o.map && num(o, L || usedGroups(o)).some(([q, tr]) => !OLD[q] && q[0] !== '~' && tr.some((k) => near(k.t, t)));
export function setThrough(o, t, on, L) { if (onWay(o, t, L)) return setNode(o, t, on ? { v: MID, c: 1, w: 0 } : { v: 0, c: 0, w: 0 }); perKey(o); for (const [tr, i] of both(o, t, L)) { delete tr[i].gs; if (on) tr[i].g = 1; else delete tr[i].g; } }
/** how much of its speed it keeps at a keyframe between two movements: 0 a full stop, 1 it passes at full speed; null when there are not two movements */
const cornerAt = (o, t) => Object.values(o.k).some((tr) => tr.some((k) => near(k.t, t) && k.m && k.m.c > 0));
export function share(o0, t, L) { const o = eachKey(o0), B = both(o, t, L); if (o.way && B.length && onWay(o, t, L)) return Math.min(1, Math.max(...B.map(([tr, i]) => nodeOf(tr[i], i, tr.length - 1).v)) / MID); return B.length ? Math.max(...B.map(([tr, i]) => (tr[i].g ? tr[i].gs ?? 1 : 0))) : null; }
export function setShare(o, t, v, L) { if (onWay(o, t, L)) return setNode(o, t, { v: v * MID, w: 0, ...(v > 0.004 && !cornerAt(o, t) ? { c: 1 } : {}) }); perKey(o); for (const [tr, i] of both(o, t, L)) { delete tr[i].gs; if (v < 0.005) delete tr[i].g; else { tr[i].g = 1; if (v < 0.995) tr[i].gs = Math.round(v * 100) / 100; } } }
/** the first and the last keyframe when there is no vacant part next to them: { kind, on } */
export function edgeAt(o0, t, lo, hi, L) { const o = eachKey(o0), V = movesOf(o, L); if (!V.length) return null; const firm = num(o, L || usedGroups(o)).filter(([q]) => !FADE[q]), one = (kind, f, x) => { const K = firm.map(([, tr]) => tr[f(tr, x)]).filter(Boolean); return K.length ? { kind, a: x, b: x, on: K.some((k) => k.g) } : null; }; return near(t, V[0][0]) && V[0][0] - lo <= EPS ? one('start', startsAt, V[0][0]) : near(t, V.at(-1)[1]) && hi - V.at(-1)[1] <= EPS ? one('end', stopsAt, V.at(-1)[1]) : null; }
