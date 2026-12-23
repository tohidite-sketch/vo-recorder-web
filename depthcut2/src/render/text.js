// Text. The painter is the one from Depth Cut 1 (pack/draw.js); this file gives it an item and says how large the text is.
import { drawItem as paint, txLayout, FONTMAP } from '../pack/draw.js';
import { view_ as view, W } from '../pack/env.js';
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
export const drawText = (g, it, tt, sc) => paint(g, view(it), tt, 0, 0, sc || 1);
export const weightsOf = (f) => (FONTMAP[f] && FONTMAP[f].w) || [400, 700];
