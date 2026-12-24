// A stretch of time inside an item, with a fade at each end. Used by glow, highlights and highlighted words.
// { at: seconds after the item appears, d: how long (0 = to the end), in, out: fades }
import { clamp } from './ease.js';
/** where it starts and how long it lasts inside an item of this length */
export const windowOf = (w, len) => { const a = clamp(+w.at || 0, 0, len), d = +w.d > 0 ? Math.min(+w.d, len - a) : len - a; return [a, d]; };
/** how strong it is at tt seconds: 0 to 1 */
export function levelOf(w, len, tt) { const [a, d] = windowOf(w, len), u = tt - a; if (u < -1e-6 || u > d + 1e-6) return 0; const i = Math.min(+w.in || 0, d), o = Math.min(+w.out || 0, d), q = Math.min(i > 0 ? clamp(u / i, 0, 1) : 1, o > 0 ? clamp((d - u) / o, 0, 1) : 1); return q * q * (3 - 2 * q); }
/** a colour between two */
export const between = (a, b, q) => { const p = (c) => { const h = /^#([0-9a-f]{6})/i.exec(c || ''); const n = parseInt(h ? h[1] : 'ffffff', 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * q).toString(16).padStart(2, '0')).join(''); };
/** words between *stars* that this text really colours, so their highlight can have its own time */
export const starred = (it) => it.type === 'text' && !it.caps && !!it.tx && !(it.style && it.style !== 'custom') && !/^(hlword|hilite|karaoke)$/.test(it.tx.anim) && /\*[^*]+\*/.test(it.text || '');
