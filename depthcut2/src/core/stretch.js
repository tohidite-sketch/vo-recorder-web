// Time in and out of the video: gaps in the main video, cutting a part out, holding the animation.
import { r3, t3, frame, starts, total, sceneAt, pieceLen, splitPiece, cutTime, syncMain, syncCaps, syncSound, snapEdges } from './model.js';
const E = 1e-3, up = (L, T, d) => { for (const p of L) if (p.t >= T - E) p.t = r3(p.t + d); };
/** the empty stretches of the main video, as [from, to]. What is before its first piece counts, what is after its last one does not */
export function gapsOf(P) { const out = []; let e = 0; for (const p of (P.main && P.main.pcs) || []) { if (p.t - e > 0.02) out.push([r3(e), p.t]); e = Math.max(e, p.t + pieceLen(p)); } return out; }
export const gapAt = (P, t) => gapsOf(P).find(([a, b]) => t >= a - E && t < b - E) || null;
export const videoEnd = (P) => Math.max(0, ...((P.main && P.main.pcs) || []).map((p) => p.t + pieceLen(p)));

/** captions made from the main video belong to its words, so they go where the words go */
function moveWords(P, T, d) {
  if (P.voice) return; for (const it of P.items) if (it.caps) it.caps.list = it.caps.list.flatMap((l) => {
    if (l.b <= T + E) return [l]; const go = (w) => [w[0], r3(w[1] + d), r3(w[2] + d), ...w.slice(3)]; if (l.a >= T - E) return [{ ...l, a: r3(l.a + d), b: r3(l.b + d), w: l.w.map(go) }];
    const x = l.w.filter((w) => (w[1] + w[2]) / 2 < T), y = l.w.filter((w) => (w[1] + w[2]) / 2 >= T).map(go); if (!y.length) return [{ ...l, b: r3(T) }]; if (!x.length) return [{ ...l, a: y[0][1], b: r3(l.b + d), w: y }];
    if (d < 0.5) return [{ ...l, b: r3(l.b + d), w: [...x, ...y] }]; return [{ ...l, b: r3(Math.max(l.a + 0.05, Math.min(T, x.at(-1)[2]))), w: x }, { ...l, a: y[0][1], b: r3(l.b + d), w: y }]; });
}
/** the animation that is on at T is held for L seconds: moves in progress last longer, everything after comes later, and only that scene grows */
export function holdTime(P, T, L) {
  const a = starts(P); if (T > a.total - E) T = a.total - 0.5 / P.fps; const i = sceneAt(P, T), s = P.scenes[i], A0 = a[i], f = (t) => (t < T - E ? t : r3(t + L)), g = (t) => (t <= T + E ? t : r3(t + L)), u = T - A0;
  for (const it of P.items) {
    if (it.caps) continue; const s0 = it.start, whole = (it.plate || it.main || it.who) && Math.abs(s0 - A0) < 0.02 && Math.abs(T - s0) < 0.02;
    it.start = whole ? s0 : t3(f(s0)); it.end = t3(whole ? it.end + L : g(it.end)); for (const q in it.k) for (const k of it.k[q]) k.t = f(k.t); if (it.shp) for (const h of it.shp) if (h.t != null) h.t = f(h.t);
    if (it.start === s0) inside(it, s0, s0, f, g);
  }
  for (const q in s.cam.k) for (const k of s.cam.k[q]) if (k.t >= u - E) k.t = r3(k.t + L); for (const m of s.moves) { if (m.at >= u - E) m.at = r3(m.at + L); else if (m.at + m.dur > u + E) m.dur = r3(m.dur + L); }
  for (const x of P.sounds || []) if (x.kind === 'fx') x.at = f(x.at); for (const x of [...P.markers, ...P.comments]) x.t = f(x.t); s.dur = frame(P, s.dur + L);
}
/** times written from the start of an item: map steps, highlights, glow, charts, 3D poses. f moves a moment, g the end of something */
export function inside(it, s0, s1, f, g = f) {
  const at = (o) => { if (!o) return; const e = o.d > 0 ? g(s0 + (o.at || 0) + o.d) : 0; o.at = r3(Math.max(0, f(s0 + (o.at || 0)) - s1)); if (o.d > 0) o.d = r3(Math.max(0.05, e - s1 - o.at)); };
  if (it.map) for (const x of it.map.steps) x.at = r3(Math.max(0, f(s0 + x.at) - s1)); if (it.hl) it.hl.forEach(at); at(it.look && it.look.glowT); at(it.hiT); if (it.ch && it.ch.at > 0) it.ch.at = r3(Math.max(0, f(s0 + it.ch.at) - s1));
  if (it.m3) { const tr = it.trim || 0; for (const o of [it.m3, ...Object.values(it.m3.pt || {})]) for (const k of o.keys || []) k.t = r3(Math.max(0, f(k.t - tr + s0) - s1 + tr)); }
}
const settle = (P) => { P.main.pcs.sort((a, b) => a.t - b.t); syncMain(P); syncCaps(P); syncSound(P); snapEdges(P); };

/** an empty stretch of L seconds in the main video at T. hold: the animation waits too, otherwise only the video moves */
export function insertGap(P, T, L, hold) {
  if (!P.main || videoEnd(P) <= T + 0.02) return 0; T = frame(P, T); L = Math.max(1 / P.fps, frame(P, L)); const pcs = P.main.pcs; if (!splitPiece(pcs, T)) { const p = pcs.find((x) => x.t < T - E && x.t + pieceLen(x) > T + E); if (p) T = T - p.t < pieceLen(p) / 2 ? p.t : r3(p.t + pieceLen(p)); }
  up(pcs, T, L); if (hold && T <= total(P) + E) holdTime(P, T, L); moveWords(P, T, L); settle(P); return L;
}
/** a gap gets another length. What comes after it follows. Returns the names of items that had to go */
export function resizeGap(P, [a, b], len, hold) {
  const d = Math.max(0, frame(P, len)) - (b - a), T = total(P); if (Math.abs(d) < E) return [];
  if (d > 0) { up(P.main.pcs, b, d); const s = starts(P); if (hold && a < T - E) { const t = Math.min(b, T); holdTime(P, t > a + E && s.some((x) => Math.abs(x - t) < 0.01) ? t - 0.5 / P.fps : t, d); } moveWords(P, b, d); settle(P); return []; }
  return closeRange(P, b + d, b, hold);
}
/** time that is empty in the main video goes away: together with the animation over it (through), or only in the video */
export function closeRange(P, a, b, through) { if (through) { const X = cutRange(P, a, b, true), g = gapsOf(P).find((q) => Math.abs(q[0] - a) < 0.05 && q[1] - q[0] < 1.5 / P.fps); if (g) up(P.main.pcs, g[1], g[0] - g[1]); return X; } up(P.main.pcs, b, a - b); moveWords(P, b, a - b); settle(P); return []; }
/** what a cut from A to B would do to the animation: items that are only there, and scenes that are only there */
export function lost(P, A, B) { const a = starts(P), in_ = (s, e) => s >= A - 0.011 && e <= B + 0.011; return { items: P.items.filter((i) => !i.caps && !i.main && !i.who && in_(i.start, i.end)), scenes: P.scenes.filter((s, i) => in_(a[i], a[i] + s.dur)) }; }
/** a part of the main video goes. through: the animation and the scenes lose that part as well; otherwise a gap stays */
export function cutRange(P, A, B, through) {
  A = r3(frame(P, Math.max(0, A))); B = r3(frame(P, B)); if (B - A < 0.02) return []; const without = P.main.pcs.flatMap((p) => { const r = p.r || 1, e = p.t + pieceLen(p), x = Math.min(e, A), y = Math.max(p.t, B), out = []; if (x - p.t > 0.02) out.push({ ...p, d: r3((x - p.t) * r) }); if (e - y > 0.02) out.push({ ...p, t: r3(y), s: r3(p.s + (y - p.t) * r), d: r3((e - y) * r) }); return out; }), drop = () => { P.main.pcs = without; };
  if (!P.voice) for (const it of P.items) if (it.caps) it.caps.list = it.caps.list.map((l) => { const w = l.w.filter((x) => (x[1] + x[2]) / 2 < A || (x[1] + x[2]) / 2 > B); return w.length === l.w.length ? l : { ...l, w, a: w.length ? Math.max(l.a, l.a >= A ? B : l.a) : 0, b: w.length ? (l.b <= B ? Math.min(l.b, A) : l.b) : 0 }; }).filter((l) => l.w.length && l.b > l.a);
  if (!through) { drop(); settle(P); return []; }
  const T = total(P), X = lost(P, A, Math.min(B, T)); if (X.scenes.length === P.scenes.length) return null; const gone = new Set(X.items.map((i) => i.id)), sc = new Set(X.scenes.map((s) => s.id));
  P.items = P.items.filter((i) => !gone.has(i.id) && !(i.main && sc.has(i.scene)) && !(i.who && i.who.scene && sc.has(i.who.scene))); for (const i of P.items) if (gone.has(i.parent)) i.parent = null; if (P.sounds) P.sounds = P.sounds.filter((s) => s.kind !== 'fx' || s.at < A - E || s.at + s.d > B + E);
  P.markers = P.markers.filter((m) => m.t <= A + E || m.t >= B - E); drop(); const caps = P.voice ? P.items.filter((i) => i.caps).map((i) => [i, structuredClone(i.caps.list)]) : []; cutTime(P, [[A, B]], sc); for (const [i, l] of caps) i.caps.list = l; settle(P); return X.items;
}
/** a piece plays at another speed: it ended at e0 and now ends at e1. Its words follow, and with hold the animation waits for a slower piece */
export function afterSpeed(P, t0, e0, e1, hold) {
  const d = e1 - e0; if (Math.abs(d) < E) return; const f = (t) => (t <= t0 ? t : t >= e0 ? t + d : t0 + ((t - t0) * (e1 - t0)) / (e0 - t0)); if (!P.voice) for (const it of P.items) if (it.caps) for (const l of it.caps.list) { l.a = r3(f(l.a)); l.b = r3(f(l.b)); for (const w of l.w) { w[1] = r3(f(w[1])); w[2] = r3(f(w[2])); } }
  if (hold && d > 0 && e0 < total(P) - E) holdTime(P, e0, frame(P, d)); settle(P);
}
