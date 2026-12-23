// Pen strokes with pressure, drawn on over time. Points are [x, y, pressure 0..1] around the item's centre.
import { clamp } from '../core/ease.js';
export function inkHalf(it) { let x = 10, y = 10, w = it.w; for (const s of it.strokes) { w = Math.max(w, s.w * (s.arrow ? 5 : 1)); for (const p of s.pts) { x = Math.max(x, Math.abs(p[0])); y = Math.max(y, Math.abs(p[1])); } } return [x + w, y + w]; }
const len = (s) => { if (s._l && s._n === s.pts.length) return s._l; let l = 0; for (let i = 1; i < s.pts.length; i++) l += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); Object.defineProperty(s, '_l', { value: l, writable: true, configurable: true }); Object.defineProperty(s, '_n', { value: s.pts.length, writable: true, configurable: true }); return l; };
export function stroke(g, s, part = 1) {
  const p = s.pts; if (!p.length) return; g.save(); g.lineCap = s.hl ? 'butt' : 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = s.c; if (s.hl) g.globalAlpha *= 0.55;
  if (p.length === 1) { g.beginPath(); g.arc(p[0][0], p[0][1], s.w / 2, 0, 7); g.fill(); g.restore(); return; }
  let left = len(s) * clamp(part, 0, 1), mx = p[0][0], my = p[0][1], ang = 0, ex = mx, ey = my; const even = s.hl || s.even || p.every((q) => Math.abs((q[2] ?? 0.5) - 0.5) < 0.02);
  if (even) { g.lineWidth = s.w; g.beginPath(); g.moveTo(mx, my); }
  for (let i = 1; i < p.length && left > 0; i++) { const a = p[i - 1]; let b = p[i]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > left) { const q = left / d; b = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, b[2]]; } left -= d; const X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2; if (!even) { g.lineWidth = s.w * (0.35 + 1.3 * ((a[2] + b[2]) / 2)); g.beginPath(); g.moveTo(mx, my); } g.quadraticCurveTo(a[0], a[1], X, Y); if (!even) g.stroke(); mx = X; my = Y; if (d > 0.5) ang = Math.atan2(b[1] - a[1], b[0] - a[0]); ex = b[0]; ey = b[1]; }
  if (even) { g.lineTo(ex, ey); g.stroke(); } else { g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke(); }
  if (s.arrow && part > 0.05) { const h = Math.max(22, s.w * 4); g.lineWidth = s.w; g.beginPath(); g.moveTo(ex - Math.cos(ang - 0.5) * h, ey - Math.sin(ang - 0.5) * h); g.lineTo(ex, ey); g.lineTo(ex - Math.cos(ang + 0.5) * h, ey - Math.sin(ang + 0.5) * h); g.stroke(); } g.restore();
}
export function drawInk(g, it, tt) { const L = it.strokes.map(len), all = L.reduce((a, b) => a + b, 0) || 1; let done = it.draw > 0 ? clamp(tt / it.draw, 0, 1) * all : all; it.strokes.forEach((s, i) => { if (done <= 0) return; stroke(g, s, L[i] ? done / L[i] : 1); done -= L[i]; }); }
