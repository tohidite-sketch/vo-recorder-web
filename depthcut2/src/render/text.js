// Text. The painter is the one from Depth Cut 1 (pack/draw.js); this file gives it an item and says how large the text is.
import { drawItem as paint, txLayout, FONTMAP } from '../pack/draw.js';
import { view_ as view, W } from '../pack/env.js';
import { nativeFilter, heldFilter } from './filters.js';
import { TXANIM as T0 } from '../pack/draw.js'; export { TXCASE, FONTS } from '../pack/draw.js';
export const TXANIM = { ...T0, bounce: 'Pop letters', pop: 'Pop words', slide: 'Slide words', blur: 'Fade in soft', track: 'Spread out', wave: 'Wave', hilite: 'Word lights up', hlword: 'Word in a box', karaoke: 'Karaoke', flicker: 'Neon flicker', glitch: 'Glitch', fadeup: 'Rise by line', count: 'Count up', sweep: 'Marker sweep' };
const m = document.createElement('canvas').getContext('2d');
export const fontOf = (it) => `${it.tx.italic ? 'italic ' : ''}${it.tx.weight} ${it.size}px "${it.tx.font}", Montserrat, sans-serif`;
/** a text that keeps to its place: it breaks into lines and gets smaller by itself until it fits. it.fb = { w, h, ax, ay }: the place, and where the words stand in it (-1, 0, 1) */
const fits = new Map(); export function fitted(it) {
  const b = it.fb; if (!b || it.type !== 'text' || (it.style || 'custom') !== 'custom') return it; const x = it.tx, key = [it.text, it.size, x.font, x.weight, x.italic, x.hiF, x.tcase, x.track, x.lh, x.box ? x.boxPad : 0, b.w, b.h, document.fonts.check(`${x.weight} 20px "${x.font}"`)].join('|'); let r = fits.get(key);
  if (!r) {
    const pad = x.box ? 2 * (+x.boxPad || 0) : 0, up = x.tcase === 'upper', say = (s, z) => { const q = s.replace(/\*/g, ''); return m.measureText(up ? q.toUpperCase() : q).width + ((+x.track || 0) * z * q.length) / 100; }, set = (z) => { m.font = `${x.italic ? 'italic ' : ''}${x.weight} ${z}px "${x.font}", Montserrat, sans-serif`; }, P = String(it.text || '').split('\n').map((l) => l.split(/ +/)), wrap = (z, w) => P.map((W1) => { const L = []; let l = ''; for (const q of W1) { const n = l ? l + ' ' + q : q; if (l && say(n, z) > w) { L.push(l); l = q; } else l = n; } L.push(l); return L; }).flat();
    let z = it.size, L; const low = it.size * 0.22; for (;;) { set(z); const w = b.w - pad * z; L = wrap(z, w); if ((L.every((l) => say(l, z) <= w) && L.length * z * (+x.lh || 1.1) + pad * z <= b.h) || z <= low) { if (L.length > P.length) { let lo = w * 0.4, hi = w; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2, q = wrap(z, c); if (q.length <= L.length && q.every((l) => say(l, z) <= c)) hi = c; else lo = c; } L = wrap(z, hi); } break; } z *= 0.95; }
    /* a marked stretch goes on over the end of a line by itself */ r = { text: L.join('\n'), size: Math.round(z * 100) / 100 }; if (fits.size > 400) fits.clear(); fits.set(key, r);
  }
  return { ...it, ...r };
}
/** how far the words are moved inside their place */
const moved = (it, hw, hh) => { const b = it.fb; return b && (it.style || 'custom') === 'custom' ? [(b.ax || 0) * Math.max(0, b.w / 2 - hw), (b.ay || 0) * Math.max(0, b.h / 2 - hh)] : null; };
export const layout = (it, tt = 1e9) => txLayout(view(fitted(it)), tt);
/** half the width and height, also for the ready-made styles of Depth Cut 1 */
export function textHalf(it) { const r = half0(it), b = it.fb; return b && (it.style || 'custom') === 'custom' ? [b.ax ? Math.max(r[0], b.w / 2) : r[0], b.ay ? Math.max(r[1], b.h / 2) : r[1]] : r; }
function half0(it) {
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
export const drawText = (g, it, tt, sc) => { if (it.fb) { const [hw0, hh] = half0(it), L = it.tx.box ? null : layout(it), hw = L && L.bw ? L.bw / 2 : hw0, d = moved(it, hw, hh); if (d) { g.save(); g.translate(d[0], d[1]); try { draw1(g, { ...fitted(it), fb: null }, tt, sc); } finally { g.restore(); } return; } } draw1(g, it, tt, sc); };
const draw1 = (g, it, tt, sc) => { const q = nativeFilter ? 1 : softAt(it, tt); return q < 1 ? softText(g, it, tt, sc, q) : paint(g, view(it), tt, 0, 0, sc || 1); };
export const weightsOf = (f) => (FONTMAP[f] && FONTMAP[f].w) || [400, 700];
