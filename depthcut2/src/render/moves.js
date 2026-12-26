// Movement that needs no keyframes of position: loops while something is on screen, going along a line, opening and closing, words that leave.
import { clamp } from '../core/ease.js';
import { shapeCS } from '../pack/draw.js';
const P2 = Math.PI * 2;
/** loops: name, and the item at u seconds. a: how strong, 1 is normal; w: 0 to 2π within one round */
export const LOOPS = {
  none: ['None', null], float: ['Float', (w, a) => ({ dy: -Math.sin(w) * 16 * a })], breathe: ['Breathe', (w, a) => ({ sc: 1 + Math.sin(w) * 0.045 * a })],
  pulse: ['Pulse', (w, a) => { const q = (w / P2) % 1; return { sc: 1 + (Math.exp(-q * 9) * Math.min(1, q * 30) + 0.6 * Math.exp(-((q + 0.78) % 1) * 11) * (q > 0.22 ? 1 : 0)) * 0.13 * a }; }], swing: ['Swing', (w, a) => ({ rot: Math.sin(w) * 7 * a })],
  spin: ['Spin', (w, a) => ({ rot: ((w / P2) * 360 * Math.sign(a || 1)) % 360 })], drift: ['Drift', (w, a) => ({ dx: Math.cos(w) * 22 * a, dy: Math.sin(w * 2) * 10 * a, rot: Math.sin(w) * 1.6 * a })], shake: ['Shake', (w, a) => ({ dx: (Math.sin(w * 7.3) + Math.sin(w * 11.7 + 1)) * 4 * a, dy: (Math.sin(w * 8.9 + 2) + Math.sin(w * 12.1)) * 4 * a, rot: Math.sin(w * 9.7) * 0.8 * a })],
  hop: ['Hop', (w, a) => ({ dy: -Math.abs(Math.sin(w / 2)) * 46 * a })], blink: ['Blink', (w, a) => ({ op: 1 - (0.5 - 0.5 * Math.cos(w)) * clamp(0.85 * a, 0, 1) })], rock: ['Rock', (w, a) => ({ dx: Math.sin(w) * 26 * a, rot: Math.sin(w) * 4 * a })],
};
const NIL = { dx: 0, dy: 0, rot: 0, sc: 1, op: 1 }, SEC = { float: 3, breathe: 3.2, pulse: 1.1, swing: 2.4, spin: 4, drift: 6, shake: 1, hop: 1.1, blink: 1.6, rock: 2.6 };
export function loopAt(l, u) { const L = LOOPS[l.k]; return L && L[1] ? { ...NIL, ...L[1]((Math.max(0, u) / SEC[l.k]) * (l.sp ?? 1) * P2, l.amt ?? 1) } : NIL; }
/** the point at part p of a line: { x, y, a: the way it goes there } */
export function along(L, p) {
  let n = 0; const D = [0]; for (let i = 1; i < L.length; i++) D.push((n += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]))); if (!n) return null; const at = (s) => { s = clamp(s, 0, n); let i = 1; while (i < D.length - 1 && D[i] < s) i++; const q = (s - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1]); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * q, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * q]; };
  const s = clamp(p, 0, 1) * n, e = Math.max(2, n * 0.012), a = at(s - e), b = at(s + e), c = at(s); return { x: c[0], y: c[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
/** opening and closing: only what is inside a growing shape is seen. o: 0 closed, 1 open */
export const REVEALS = { none: 'None', circle: 'Circle', box: 'Box', right: 'From the left', left: 'From the right', down: 'From the top', up: 'From below', doors: 'Curtain', diamond: 'Diamond', star: 'Star', heart: 'Heart' };
export function reveal(g, r, hw, hh) {
  const o = clamp(r.o ?? 1, 0, 1), pad = 60; if (o >= 0.999) return; g.beginPath(); const B = (x, y, w, h) => g.rect(x, y, Math.max(0, w), Math.max(0, h)), X = hw + pad, Y = hh + pad;
  if (r.k === 'circle') g.ellipse(0, 0, Math.hypot(hw, hh) * 1.02 * o, Math.hypot(hw, hh) * 1.02 * o, 0, 0, 7); else if (r.k === 'box') B(-hw * o, -hh * o, 2 * hw * o, 2 * hh * o); else if (r.k === 'right') B(-X, -Y, 2 * X * o, 2 * Y); else if (r.k === 'left') B(X - 2 * X * o, -Y, 2 * X * o, 2 * Y); else if (r.k === 'down') B(-X, -Y, 2 * X, 2 * Y * o); else if (r.k === 'up') B(-X, Y - 2 * Y * o, 2 * X, 2 * Y * o); else if (r.k === 'doors') B(-hw * o, -Y, 2 * hw * o, 2 * Y);
  else { const big = (r.k === 'star' ? 5.2 : r.k === 'heart' ? 3.4 : 2.9) * Math.max(hw, hh) * o, c = shapeCS({ shape: r.k, size: Math.max(0.5, big), sh: { asp: 1, rad: 0, inner: 0.45, pts: 5, sides: 4 } }); c.cs[0].p.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
  g.clip();
}
/** the words leave the way they could have come, backwards. Null while they are all still there */
export function goesOut(it, tt) {
  const x = it.tx, d = Math.max(0.05, x.odur || 0.5), rem = it.end - it.start + (it.trim || 0) - tt, one = /^(bounce|wave|drop|type|typew)/.test(x.out) ? it.text.length : it.text.split(/\s+/).length, need = d + (x.stag || 0) * one + 0.05; if (rem > need || rem < 0 || (tt < rem && x.anim !== 'none')) return null;
  return { it: { ...it, tx: { ...x, anim: x.out, adur: d } }, tt: Math.max(0, rem) };
}
