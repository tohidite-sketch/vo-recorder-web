// Text. The painter is the one from Depth Cut 1 (pack/draw.js); this file gives it an item and says how large the text is.
import { drawItem as paint, txLayout, FONTMAP } from '../pack/draw.js';
import { view_ as view, W } from '../pack/env.js';
import { nativeFilter, heldFilter } from './filters.js';
import { TXANIM as T0 } from '../pack/draw.js'; export { TXCASE, FONTS } from '../pack/draw.js';
export const TXANIM = { ...T0, bounce: 'Pop letters', pop: 'Pop words', slide: 'Slide words', blur: 'Fade in soft', track: 'Spread out', wave: 'Wave', hilite: 'Word lights up', hlword: 'Word in a box', karaoke: 'Karaoke', flicker: 'Neon flicker', glitch: 'Glitch', fadeup: 'Rise by line', count: 'Count up', sweep: 'Marker sweep' };
const m = document.createElement('canvas').getContext('2d');
export const fontOf = (it) => `${it.tx.italic ? 'italic ' : ''}${it.tx.weight} ${it.size}px "${it.tx.font}", Montserrat, sans-serif`;
export const layout = (it, tt = 1e9) => txLayout(view(it), tt);
/** half the width and height, also for the ready-made styles of Depth Cut 1 */
export function textHalf(it) {
  const z = it.size, s = it.style || 'custom';
  if (s === 'labels') return [W() * 0.135 * (it.text.split('|').length - 1) + z * 3, z * 0.9];
  if (s === 'badge') return [z * 1.1, z * 1.6];
  if (s === 'custom') { const L = layout(it); return L ? [L.hw, L.hh] : [40, 40]; }
  m.font = `900 ${z}px Montserrat, sans-serif`; const w = m.measureText(it.text).width; return s === 'name' ? [(w + z * 1.4) / 2, z * 0.9] : [w / 2 + z * 0.15, z * 0.75];
}
/** 0 to 1 while a text that fades in soft is still blurred, 1 afterwards */
export const softAt = (it, tt) => (it.type === 'text' && it.tx && it.tx.anim === 'blur' && it.text ? Math.max(0, Math.min(1, tt / Math.max(0.05, +it.tx.adur || 0.5))) : 1);
const pads = [0, 1].map(() => document.createElement('canvas'));
/** without filters of its own (Safari) every letter would be blurred apart, some twenty times for one picture. Here the text is drawn sharp once, and blurred once */
function softText(g, it, tt, sc, q) {
  const M = g.getTransform(), k = Math.hypot(M.a, M.b), [hw, hh] = textHalf(it), r = Math.pow(1 - q, 3) * it.size * 0.22 * k * 1.1, pad = r * 3 + it.size * 0.3 * k + 6, C = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]), X = C.map((c) => c[0]), Y = C.map((c) => c[1]), x0 = Math.floor(Math.max(-pad, Math.min(...X) - pad)), y0 = Math.floor(Math.max(-pad, Math.min(...Y) - pad)), w = Math.ceil((Math.min(g.canvas.width + pad, Math.max(...X) + pad) - x0) / 32) * 32, h = Math.ceil((Math.min(g.canvas.height + pad, Math.max(...Y) + pad) - y0) / 32) * 32; if (!(w > 0 && h > 0)) return;
  const [a, b] = pads.map((c) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const z = c.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.filter = 'none'; z.clearRect(0, 0, w, h); return z; }); const f = heldFilter(a, () => { a.save(); a.setTransform(M.a, M.b, M.c, M.d, M.e - x0, M.f - y0); paint(a, view(it), tt, 0, 0, sc || 1); a.restore(); });
  let c = a.canvas; if (f) { b.filter = f; b.drawImage(c, 0, 0); b.filter = 'none'; c = b.canvas; } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, x0, y0); g.restore();
}
export const drawText = (g, it, tt, sc) => { const q = nativeFilter ? 1 : softAt(it, tt); return q < 1 ? softText(g, it, tt, sc, q) : paint(g, view(it), tt, 0, 0, sc || 1); };
export const weightsOf = (f) => (FONTMAP[f] && FONTMAP[f].w) || [400, 700];
