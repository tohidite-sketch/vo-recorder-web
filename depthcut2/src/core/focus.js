// What the camera is focused on. Every "Focus on this" is a point in time: a key of the camera's focus track with the thing it means (id) and its name.
// Before the next one a second key (h) holds the old focus, so that the change itself takes only as long as was asked (cam.fd).
import { progress, valueAt } from './keys.js';
const S9 = 1 / 120, r3 = (v) => Math.round(v * 1000) / 1000;
export const LONG = 0.8;
export const points = (c) => ((c.k && c.k.focus) || []).filter((k) => !k.h);
/** the holding keys are made anew. How long a change takes is kept, also when it was changed by dragging */
export function settle(c) {
  const T = c.k && c.k.focus; if (!T) return; T.sort((a, b) => a.t - b.t); const L = []; T.forEach((k, i) => { if (k.h) return; const p = T[i - 1]; if (p && p.h) k.d = r3(k.t - p.t); L.push(k); }); if (!L.length) { delete c.k.focus; return; }
  const out = []; L.forEach((k, i) => { const p = L[i - 1]; if (p && (k.id || p.id || k.off || p.off)) { const gap = k.t - p.t, d = Math.min(k.d ?? c.fd ?? LONG, gap); if (gap - d > 0.02) out.push({ t: r3(k.t - d), v: p.v, e: 'hold', ...(p.id ? { id: p.id } : {}), ...(p.off ? { off: 1 } : {}), h: 1 }); } out.push(k); }); c.k.focus = out;
}
/** from time u of the scene on, this is sharp */
export function aim(c, u, v, id, name) { const T = c.k.focus || (c.k.focus = []), old = T.find((k) => !k.h && Math.abs(k.t - u) < S9), k = old || { t: u, e: 'inout' }; if (!old) { /* the keys of a change that is on its way here give way */ c.k.focus = T.filter((q) => !(q.h && Math.abs(q.t - u) < S9)); c.k.focus.push(k); } k.v = v; delete k.off; if (id) { k.id = id; k.n = name; } else { delete k.id; delete k.n; } settle(c); return k; }
/** the thing that is meant at time u, or null */
export function nowOn(c, u) { const L = points(c); if (!L.length) return null; let k = L[0]; for (const q of L) if (q.t <= u + S9) k = q; return k; }
/** where it is sharp at time u, when something is followed. far(id): how far away that is just now, or null */
export function focusAt(c, u, far) {
  const T = c.k && c.k.focus; if (!T || !T.length || !T.some((k) => k.id)) return null; const one = (k) => { const f = k.id && !c.ff && c.fs !== false ? far(k.id) : null; return f == null ? k.v : f; }, n = T.length - 1; if (u <= T[0].t) return one(T[0]); if (u >= T[n].t) return one(T[n]); let i = 0; while (i < n - 1 && u >= T[i + 1].t) i++; const a = T[i], b = T[i + 1], q = b.e === 'hold' ? 0 : progress(a, b, u), x = one(a), y = one(b); if (a.off && !b.off) return y; if (b.off) return x; return x + (y - x) * q;
}
/** how much is in focus and soft at time u: 0 nothing is in focus (all of it is sharp), 1 fully. It goes over as softly as the focus itself */
export function amount(c, u) { if (!c.dof) return 0; const T = c.k && c.k.focus; if (!T || !T.length || !T.some((k) => k.off)) return 1; const f = (k) => (k.off ? 0 : 1), n = T.length - 1; if (u <= T[0].t) return f(T[0]); if (u >= T[n].t) return f(T[n]); let i = 0; while (i < n - 1 && u >= T[i + 1].t) i++; const a = T[i], b = T[i + 1], q = b.e === 'hold' ? 0 : progress(a, b, u); return f(a) + (f(b) - f(a)) * q; }
/** from time u on nothing is in focus. What was in focus before stays as it was */
export function off(c, u) { if (!c.dof) return; const v = nowOn(c, u); if (!points(c).length) { (c.k.focus || (c.k.focus = [])).push({ t: 0, v: (c.a && c.a.focus) || 0, e: 'inout' }); } const T = c.k.focus, k = T.find((q) => !q.h && Math.abs(q.t - u) < S9), o = { t: u, v: v ? v.v : (c.a && c.a.focus) || 0, e: 'inout', off: 1 }; c.k.focus = T.filter((q) => q !== k && !(q.h && Math.abs(q.t - u) < S9)); c.k.focus.push(o); c.k.focus.sort((a, b) => a.t - b.t); /* two after another say the same thing */ { const L = points(c); c.k.focus = c.k.focus.filter((q) => q.h || !(q.off && L[L.indexOf(q) - 1] && L[L.indexOf(q) - 1].off)); } if (points(c).every((q) => q.off)) { delete c.k.focus; c.dof = false; return; } settle(c); }
/** it begins here: before this moment nothing was in focus */
export function from(c, u) { delete c.k.focus; c.dof = true; if (u > 0.05) c.k.focus = [{ t: 0, v: 0, e: 'inout', off: 1 }]; }
/** a keyframe of the whole camera takes the focus along: it goes on being about the same thing */
export function keepOn(c, u, id0) { const k = c.k.focus && c.k.focus.find((q) => Math.abs(q.t - u) < S9); if (k && !k.id && id0) { k.id = id0.id; k.n = id0.n; } }
void valueAt;
