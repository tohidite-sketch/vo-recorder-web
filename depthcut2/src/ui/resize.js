// Handles that change how wide and how tall something is, without touching the thickness of its lines.
import { A, commit, redraw, emit } from './state.js';
import * as M from '../core/model.js';
import { geom } from '../render/frame.js';
import { drag, finger } from './dom.js';
const aid = (k) => finger() && A.aid && A.aid[k];
/** once something moves, a new size belongs to its moment: width and height get keyframes of their own */
const moving = (it) => A.auto || Object.keys(it.k).length > 0, hasSt = (it) => (it.a.sx ?? 1) !== 1 || (it.a.sy ?? 1) !== 1;
export const canStretch = (it) => !['nul', 'fx', 'legacy', 'char', 'callout'].includes(it.type) && !(it.lt && it.lt.full) && !it.plate && !it.on && !it.who && !it.caps && !(it.m3 && it.m3.real);
/** a stretch that does not move becomes the real size of a shape, a chart or a map */
function bake(it) { const how = M.redrawn(it), n = how && M.at(it, A.t); if (n && n !== it) { it.size = r2(n.size); it[how].asp = Math.round(n[how].asp * 1e5) / 1e5; delete it.a.sx; delete it.a.sy; } }
const R = Math.PI / 180, r2 = (v) => Math.round(v * 100) / 100, add = (it, q, d) => { it.a[q] = (it.a[q] ?? M.PROPS[q].d) + d; for (const k of it.k[q] || []) k.v += d; };
/** shapes that look wrong when they are squeezed: their corners keep the proportions, their sides still stretch them */
const KEEP = new Set(['star', 'poly', 'burst', 'heart', 'pin', 'cross', 'check', 'bolt', 'moon', 'cloud', 'ring', 'shield']);
export const isLine = (it) => (it.type === 'shape' && it.shape === 'line' && !!it.sh) || (it.type === 'mark' && it.mk && it.mk.pts.length === 2);
/** width and height of an item that has both, and how to set them; null for the rest (they only grow and shrink) */
export function sizer(it) {
  if (it.type === 'shape') { if (!it.sh || it.dr || it.shape === 'pen' || it.shape === 'line') return null; const s = it.sh; return { w: it.size, h: it.size * s.asp, keep: KEEP.has(it.shape), set: (w, h) => { const f = it.size / w; for (const q of { arrow: ['headL'], darrow: ['headL'], chevron: ['headL'], para: ['skew'], trap: ['skew'] }[it.shape] || []) s[q] = Math.max(0.05, Math.min(q === 'skew' ? 0.9 : 0.95, s[q] * f)); it.size = r2(w); s.asp = Math.round((h / w) * 1e5) / 1e5; } }; }
  if (it.type === 'image' && it.tile && it.tile.on && !it.plate) { const T = it.tile, tw = it.size / T.n; return { w: it.size, h: it.size * (T.asp || 0.5625), set: (w, h) => { T.n = Math.round((w / tw) * 1e4) / 1e4; it.size = r2(w); T.asp = Math.round((h / w) * 1e5) / 1e5; } }; } // a bigger field shows more tiles of the same size
  if (it.type === 'map' || it.type === 'chart') { const c = it.map || it.ch; return { w: it.size, h: it.size * (c.asp || 0.5625), keep: true, set: (w, h) => { it.size = r2(w); c.asp = Math.round((h / w) * 1e5) / 1e5; } }; }
  if (it.type === 'mark' && it.mk && it.mk.pts.length > 2) { const p0 = structuredClone(it.mk.pts), x = Math.max(...p0.map((p) => Math.abs(p[0])), 1), y = Math.max(...p0.map((p) => Math.abs(p[1])), 1); return { w: x * 2, h: y * 2, set: (w, h) => { it.mk.pts = p0.map((p) => [r2((p[0] * w) / (x * 2)), r2((p[1] * h) / (y * 2))]); } }; }
  return null;
}
/** both ends of a line, in project pixels */
export function ends(it, t = A.t) { const G = geom(A.P, it, t, A.media), c = Math.cos(G.rot * R), s = Math.sin(G.rot * R); it = M.at(it, t); const P = it.type === 'mark' ? it.mk.pts : [[-it.size / 2, 0], [it.size / 2, 0]]; return P.map(([x, y]) => [G.X + (x * c - y * s) * G.sc, G.Y + (x * s + y * c) * G.sc]); }
/** the handles of an item on the screen: corners first, then the sides that are long enough to hold one */
export function handles(it, px) {
  if (isLine(it)) return ends(it).map((p, i) => ({ end: i, at: px(p[0], p[1]) })); const Z = sizer(it), G = geom(A.P, it, A.t, A.media), c = Math.cos(G.rot * R), s = Math.sin(G.rot * R), w = G.hw * G.sc, h = G.hh * G.sc, at = (a, b) => px(G.X + a * w * c - b * h * s, G.Y + a * w * s + b * h * c), L = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ a, b, at: at(a, b) })); if (!Z && !canStretch(it)) return L;
  const room = finger() ? 84 : 46, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), wide = d(L[0].at, L[1].at), tall = d(L[1].at, L[2].at); if (wide > room) L.push({ a: 0, b: -1, at: at(0, -1), side: 1 }, { a: 0, b: 1, at: at(0, 1), side: 1 }); if (tall > room) L.push({ a: 1, b: 0, at: at(1, 0), side: 1 }, { a: -1, b: 0, at: at(-1, 0), side: 1 }); return L;
}
/** start pulling a handle. k: screen pixels for one project pixel. Returns false when the plain resize should do it */
export function pull(e, it, hd, k, live) {
  const [W, H] = A.P.size, v = M.valuesAt(it, A.t), G = geom(A.P, it, A.t, A.media), f = Math.max(0.05, G.sc / Math.max(1e-3, v.sc)), goes = moving(it), tk = M.frame(A.P, Math.max(it.start, Math.min(it.end, A.t))), put = (q, v) => M.setProp(it, q, tk, v, { auto: A.auto, start: it.start }), turn = (d) => (goes ? put('rot', M.valuesAt(it, A.t).rot + d) : add(it, 'rot', d)), move = (X, Y) => { const n = geom(A.P, it, A.t, A.media); if (goes) { const c = M.valuesAt(it, A.t); put('x', c.x + (X - n.X) / f / W); put('y', c.y + (Y - n.Y) / f / H); } else { add(it, 'x', (X - n.X) / f / W); add(it, 'y', (Y - n.Y) / f / H); } }, up = (on) => { live(false); if (on) { for (const q of ['x', 'y', 'rot', 'sx', 'sy']) { if (it.a[q] != null) it.a[q] = Math.round(it.a[q] * 1e5) / 1e5; for (const z of it.k[q] || []) z.v = Math.round(z.v * 1e5) / 1e5; } commit('Resized'); } else redraw(); };
  if (!goes) bake(it);
  if (hd.end != null) {
    const E = ends(it), fix = E[1 - hd.end], mov = E[hd.end], len0 = Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]) || 1, hh = it.sh ? it.size * it.sh.asp : 0, size0 = it.size, pts0 = it.mk && structuredClone(it.mk.pts), ang0 = Math.atan2(E[1][1] - E[0][1], E[1][0] - E[0][0]) / R; let turned = 0;
    drag(e, { move: (dx, dy, q) => { live(true); let x = mov[0] + dx / k, y = mov[1] + dy / k, a = Math.atan2(y - fix[1], x - fix[0]), l = Math.max(6, Math.hypot(x - fix[0], y - fix[1])); const st = q.shiftKey || aid('step') ? 15 : 90, n = Math.round(a / R / st) * st; if (q.shiftKey || aid('step') || Math.abs(a / R - n) < 1.6) { a = n * R; } x = fix[0] + Math.cos(a) * l; y = fix[1] + Math.sin(a) * l; let ang = a / R + (hd.end ? 0 : 180) - ang0; while (ang > 180) ang -= 360; while (ang < -180) ang += 360; const p = l / len0; if (goes && !it.mk) put('sx', Math.max(0.001, v.sx * p)); else if (it.mk) it.mk.pts = pts0.map(([X, Y]) => [r2(X * p), r2(Y * p)]); else { it.size = r2(size0 * p); it.sh.asp = Math.round((hh / it.size) * 1e5) / 1e5; } turn(ang - turned); turned = ang; const E2 = ends(it), g = geom(A.P, it, A.t, A.media); move(g.X + fix[0] - E2[1 - hd.end][0], g.Y + fix[1] - E2[1 - hd.end][1]); redraw(); emit('live'); }, up }); return true;
  }
  let Z = sizer(it); if (Z && !goes && !hasSt(it)) { if (!hd.side && Z.keep && A.auto) return false; } else { if (!canStretch(it)) return false; if (!hd.side && (!Z || Z.keep)) return false; Z = { w: G.hw * 2, h: G.hh * 2, keep: false, set: (w, h) => { if (Math.abs(w - w0) > 1e-6 || w1) { w1 = 1; put('sx', Math.max(0.001, (v.sx * w) / w0)); } if (Math.abs(h - h0) > 1e-6 || h1) { h1 = 1; put('sy', Math.max(0.001, (v.sy * h) / h0)); } } }; } let w1 = 0, h1 = 0; const w0 = Z.w, h0 = Z.h, c = Math.cos(G.rot * R), s = Math.sin(G.rot * R), prop = !hd.side && Z.keep;
  drag(e, { move: (dx, dy, q) => { live(true); const X = dx / k / G.sc, Y = dy / k / G.sc, lx = X * c + Y * s, ly = -X * s + Y * c, both = q.altKey || aid('mid') ? 2 : 1; let w = Math.max(8, w0 + hd.a * lx * both), h = Math.max(8, h0 + hd.b * ly * both); if (!hd.a) w = w0; if (!hd.b) h = h0; if (!hd.side && prop !== q.shiftKey) { const p = Math.max(8 / Math.min(w0, h0), (w * w0 + h * h0) / (w0 * w0 + h0 * h0)); w = w0 * p; h = h0 * p; } Z.set(w, h); const ox = both > 1 ? 0 : (hd.a * (w - w0)) / 2, oy = both > 1 ? 0 : (hd.b * (h - h0)) / 2; move(G.X + (ox * c - oy * s) * G.sc, G.Y + (ox * s + oy * c) * G.sc); redraw(); emit('live'); }, up }); return true;
}
