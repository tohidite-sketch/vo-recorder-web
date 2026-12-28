// The light preview: while things move on a tablet, heavy effects are not worked out. A mark shows where they are. The finished video always has them.
import * as D from '../pack/draw.js';
import { levelOf } from '../core/timed.js';
import { softAt } from './text.js';
import { view_ as view } from '../pack/env.js';
/** is it on the move, or coming in or going out, just now */
const moves = (it, t) => { const u = t - it.start, e = it.end - t; if ((it.in && it.in.k !== 'none' && u < it.in.d) || (it.out && it.out.k !== 'none' && e < it.out.d)) return true; for (const q of ['x', 'y', 'sc', 'rot', 'dz']) { const L = (it.k && it.k[q]) || []; for (let i = 0; i + 1 < L.length; i++) if (L[i].t <= t && t < L[i + 1].t && Math.abs(L[i].v - L[i + 1].v) > 1e-4) return true; } return false; };
const soft = (it, t) => { const L = (it.k && it.k.blur) || []; return L.some((k) => k.v > 0.3) || (it.a && it.a.blur > 0.3) || (it.in && it.in.k === 'blur' && t - it.start < it.in.d) || (it.out && it.out.k === 'blur' && it.end - t < it.out.d); };
/** the heavy effects that are on at this moment, by name. level 1: without shadows, 2: everything */
export function heavyOn(it, t, level = 2) {
  const L = it.look || {}, out = [], len = it.end - it.start, on = (w) => !w || levelOf(w, len, t - it.start) > 0.003; if ((L.glow > 0 && on(L.glowT)) || (it.layers || []).some((x) => x.type === 'glow' && x.on !== false && on(x.w))) out.push('Glow'); if (L.spill > 0 && on(L.glowT)) out.push('Light spill'); if (it.hl && it.hl.length && D.hlActive(view(it), t)) out.push('Highlight');
  for (const x of it.layers || []) if (x.type !== 'glow' && x.on !== false && D.FXT2[x.type]) out.push(D.FXT2[x.type].n); if (L.half > 0) out.push('Halftone'); if (softAt(it, t - it.start + (it.trim || 0)) < 1) out.push('Soft text'); if (soft(it, t)) out.push('Blur'); if (L.mblur && moves(it, t)) out.push('Motion blur'); if (level > 1 && L.shadow > 0) out.push('Shadow'); return [...new Set(out)];
}
const colorOf = (it) => { const L = it.look || {}, h = (it.hl || [])[0], f = (it.layers || []).find((x) => x.type === 'glow' && x.on !== false); return (L.glow > 0 && L.glowC) || (h && (h.k9 ? h.c : (h.edge !== 'none' && h.edgeC) || h.ovC)) || (f && f.f && f.f.tint) || '#f2b705'; };
/** draws the marks over the picture. q: the item's four corners on the screen, G its place, sc: screen px for one project px, at(x, y): project to screen */
export function drawMark(g, { it, n }, q, G, sc, at, t) {
  const c = colorOf(it), m = [0, 1].map((i) => q.reduce((a, p) => a + p[i], 0) / 4), out = (d) => q.map((p) => { const x = p[0] - m[0], y = p[1] - m[1], l = Math.hypot(x, y) || 1; return [p[0] + (x / l) * d, p[1] + (y / l) * d]; }), way = (L) => { g.beginPath(); L.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); }; g.save(); g.lineJoin = 'round'; g.strokeStyle = c;
  if (n.includes('Glow') || n.includes('Light spill')) for (const [d, w, a] of [[9, 18, 0.16], [6, 9, 0.24]]) { way(out(d)); g.lineWidth = w; g.globalAlpha = a; g.stroke(); }
  if (n.includes('Highlight') && !it.on) for (const h of it.hl || []) {
    const r = h.region; if (!r) continue; const [a, b] = D.hlWin(view(it), h), k = sc * G.sc; if (t < a || t > b) continue; g.save(); g.translate(...at(G.X, G.Y)); g.rotate((G.rot * Math.PI) / 180); g.scale(k, k); g.fillStyle = g.strokeStyle = (h.k9 && h.c) || (h.edge !== 'none' && h.edgeC) || h.ovC || c; g.globalAlpha = 0.3; if (r.kind === 'mask') { g.drawImage(D.regionCanvas(r), r.x, r.y, r.w, r.h); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); } else g.fill(D.regionPath(g, r) ? 'evenodd' : 'nonzero'); g.scale(1 / k, 1 / k); g.lineWidth = 2; g.setLineDash([6, 4]); g.globalAlpha = 1; g.stroke(); g.restore();
  }
  way(out(6)); g.globalAlpha = 1; g.setLineDash([7, 5]); g.lineWidth = 3.4; g.strokeStyle = '#0008'; g.stroke(); g.lineWidth = 1.8; g.strokeStyle = c; g.stroke(); g.setLineDash([]);
  const s = n.length > 2 ? `${n[0]}, ${n[1]} +${n.length - 2}` : n.join(', '); g.font = '700 12px "Hanken Grotesk",sans-serif'; const w = g.measureText(s).width + 28, x = Math.min(...q.map((p) => p[0])), y = Math.max(...q.map((p) => p[1])) + 20, X = Math.max(6, Math.min(g.canvas.clientWidth - w - 6, x)), Y = Math.max(6, Math.min(g.canvas.clientHeight - 28, y)); g.fillStyle = '#1b1c1eee'; g.beginPath(); g.roundRect(X, Y, w, 22, 11); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X + 12, Y + 11, 4.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(s, X + 21, Y + 11.5); g.restore();
}
