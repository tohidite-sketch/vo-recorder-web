// One keyframe system for everything that moves: element transforms, camera, 3D views and objects, effects.
// A track is a sorted array of keys {t, v, e, s, f}:
//   t  time in seconds (absolute timeline time for elements and scenes' own time for cameras)
//   v  value (number, colour "#rrggbb", or {…} for compound values)
//   e  easing of the move that ARRIVES at this key (default 'inout'), s its strength
//   f  optional: the arriving move is only the first fraction f of its easing curve (moves cut short, from Depth Cut 1)
// Before the first key the track holds the first value; after the last, the last.

import { ease, clamp } from './ease.js';

export const KIND = { num: 'num', log: 'log', color: 'color', angle: 'angle', step: 'step', obj: 'obj' };

export function sortKeys(track) {
  track.sort((a, b) => a.t - b.t);
  return track;
}

function lerpColor(a, b, q) {
  const pa = parseInt(String(a).slice(1), 16), pb = parseInt(String(b).slice(1), 16);
  if (!isFinite(pa) || !isFinite(pb)) return q < 0.5 ? a : b;
  const c = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * q));
  return '#' + c.map((x) => clamp(x, 0, 255).toString(16).padStart(2, '0')).join('');
}

export function mix(a, b, q, kind = KIND.num) {
  switch (kind) {
    case KIND.step: return q >= 1 ? b : a;
    case KIND.color: return lerpColor(a, b, q);
    case KIND.log: return a > 0 && b > 0 ? a * Math.pow(b / a, q) : a + (b - a) * q;
    case KIND.obj: {
      if (!a || !b || typeof a !== 'object') return q >= 1 ? b : a;
      const o = Array.isArray(a) ? [] : {};
      for (const k of Object.keys(a)) o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * q : (q >= 1 ? b[k] : a[k]);
      return o;
    }
    default: return typeof a === 'number' ? a + (b - a) * q : typeof a === 'string' && a[0] === '#' ? lerpColor(a, b, q) : q >= 1 ? b : a;
  }
}

/** progress of the move arriving at key B at time t, from key A */
export function progress(A, B, t) {
  const d = B.t - A.t;
  if (d <= 1e-9) return t >= B.t ? 1 : 0;
  const u = clamp((t - A.t) / d, 0, 1);
  const f = B.f > 0 && B.f < 1 ? B.f : 1;
  if (f < 1) {
    const end = ease(B.e || 'inout', f, B.s ?? 0.5);
    return end !== 0 ? ease(B.e || 'inout', u * f, B.s ?? 0.5) / end : u;
  }
  return ease(B.e || 'inout', u, B.s ?? 0.5);
}

/** value of a track at time t; def when the track is empty */
export function valueAt(track, t, def, kind = KIND.num) {
  if (!track || !track.length) return def;
  if (t <= track[0].t) return track[0].v;
  const n = track.length;
  if (t >= track[n - 1].t) return track[n - 1].v;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (track[m].t <= t) lo = m; else hi = m; }
  const A = track[lo], B = track[hi];
  return mix(A.v, B.v, progress(A, B, t), kind);
}

export const EPS = 1 / 240;

export function keyAt(track, t, eps = EPS) {
  return track.find((k) => Math.abs(k.t - t) < eps) || null;
}

/** set (or add) a key at t; returns the key */
export function setKey(track, t, v, opt = {}) {
  let k = keyAt(track, t, opt.eps ?? EPS);
  if (k) { k.v = v; if (opt.e) k.e = opt.e; if (opt.s != null) k.s = opt.s; delete k.f; return k; }
  k = { t, v, e: opt.e || 'inout' };
  if (opt.s != null) k.s = opt.s;
  track.push(k);
  sortKeys(track);
  return k;
}

export function removeKey(track, k) {
  const i = track.indexOf(k);
  if (i >= 0) track.splice(i, 1);
  return i >= 0;
}

/** shift every key of a track by dt seconds */
export function shiftTrack(track, dt) {
  for (const k of track) k.t += dt;
  return track;
}

/** the times of all keys across several tracks, merged (a "pose" is the set of tracks keyed at one moment) */
export function keyTimes(tracks, eps = EPS) {
  const out = [];
  for (const tr of tracks) for (const k of tr || []) if (!out.some((x) => Math.abs(x - k.t) < eps)) out.push(k.t);
  return out.sort((a, b) => a - b);
}

/**
 * Change a property "at the playhead" the way an animator expects:
 *  - track has keys → key it here
 *  - no keys, but the owner has keys at other moments (a pose) → key the old value at those moments, then the new value here
 *  - no keys anywhere and autoKey with t past the start → key the old value at `start` and the new one here
 *  - otherwise change the static value (returns false)
 */
export function changeAt(track, t, oldV, newV, { poseTimes = [], autoKey = false, start = 0, eps = EPS } = {}) {
  if (!track.length) {
    const ts = poseTimes.filter((x) => Math.abs(x - t) >= eps);
    if (ts.length) ts.forEach((x) => track.push({ t: x, v: oldV, e: 'inout' }));
    else if (autoKey && t - start > eps) track.push({ t: start, v: oldV, e: 'inout' });
    else return false;
    sortKeys(track);
  }
  setKey(track, t, newV, { eps });
  return true;
}

/** the move that arrives at this key has a feel of its own (fast, a bounce, steady), chosen by hand: it is not smoothed away */
export const felt = (k) => !!(k && k.fe && k.e && k.e !== 'inout');
/** the speed at a key next to a move with a feel of its own: a steady one has its even speed there, any other one stops. d are the speeds between the keys */
export const feltSlope = (K, i, d, m) => { const a = felt(K[i]) && i > 0, b = felt(K[i + 1]); if (!a && !b) return m; const q = a && K[i].e === 'linear' ? d[i - 1] : b && !a && K[i + 1].e === 'linear' ? d[i] : 0; return i === 0 && b ? 0 : q; };
/** one continuous path through every keyframe; after the last one it can keep drifting slowly. A key with p stops there */
export function glideAt(tr, u, def, begin, end) {
  if (!tr || !tr.length) return def; if (tr.some((k) => k.z)) tr = tr.filter((k) => !k.z); let r0 = 0, r1 = tr.length; for (let j = 1; j < tr.length; j++) { if (tr[j].e === 'hold' && tr[j].t <= u + 1e-9) r0 = j; } for (let j = r0 + 1; j < tr.length; j++) if (tr[j].e === 'hold') { r1 = j; break; }
  const K = tr.slice(r0, r1), n = K.length - 1; if (n < 1 || u <= K[0].t) return K[0].v; const d = [], m = []; for (let i = 0; i < n; i++) d.push((K[i + 1].v - K[i].v) / Math.max(1e-4, K[i + 1].t - K[i].t)); m[0] = begin && !r0 ? d[0] * 0.9 : 0; m[n] = end && r1 === tr.length ? (end === 3 ? 0.3 : end === 2 ? 0.45 : 0.35) * d[n - 1] : 0; if (u >= K[n].t) { const T = end === 3 ? 1.6 : 2.5; return K[n].v + m[n] * (end > 1 ? T * (1 - Math.exp(-(u - K[n].t) / T)) : u - K[n].t); }
  for (let i = 1; i < n; i++) { const a = d[i - 1], b = d[i]; if (a * b <= 0 || K[i].p) { m[i] = 0; continue; } const h0 = K[i].t - K[i - 1].t, h1 = K[i + 1].t - K[i].t, w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m[i] = (w1 + w2) / (w1 / a + w2 / b); }
  let i = 0; while (i < n - 1 && u > K[i + 1].t) i++; if (felt(K[i + 1]) && K[i].v !== K[i + 1].v) return mix(K[i].v, K[i + 1].v, progress(K[i], K[i + 1], u)); for (const j of [i, i + 1]) m[j] = feltSlope(K, j, d, m[j]); const h = K[i + 1].t - K[i].t, s = (u - K[i].t) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * K[i].v + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * K[i + 1].v + (s3 - s2) * h * m[i + 1];
}
