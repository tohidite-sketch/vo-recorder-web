// One layer, several pictures: at a keyframe the picture is changed for another one, and the movement goes on.
// it.pics = [{ t: when (the project's clock), media, fit: 'same' (the frame stays) | 'own' (the frame takes the shape of the new picture, as large as before), way: 'cut' | 'fade' | 'flip' | 'slide', d: how long, px, py: which part shows (-1 to 1), z: closer, from: where a video starts }]
const io = (q) => q * q * (3 - 2 * q);
export const hasPics = (it) => !!(it.pics && it.pics.length);
/** before and after the change that is going on at time t; b is null when none is. a or b is 0 for the first picture */
export function picsNow(it, t) { const L = it.pics; let a = 0, b = null, q = 0; for (let i = 0; i < L.length; i++) { const p = L[i], d = p.way === 'cut' ? 0 : Math.max(0.03, p.d ?? 0.5); if (t >= p.t + d / 2 - 1e-6) a = i + 1; else if (d && t > p.t - d / 2) { b = i + 1; q = io((t - p.t + d / 2) / d); break; } else break; } return { a, b, q, t }; }
/** width and height of the frame of picture n, as a share of the width of the first one. asp(n): height by width of that file */
export function frameOf(it, n, asp) { const a0 = asp(0); let w = 1, h = a0; for (let i = 1; i <= n; i++) if (it.pics[i - 1].fit === 'own') { const a = asp(i); w = Math.sqrt(a0 / a); h = w * a; } return [w, h]; }
export const sizeNow = (it, N, asp) => { const A = frameOf(it, N.a, asp); if (N.b == null) return A; const B = frameOf(it, N.b, asp); return [A[0] + (B[0] - A[0]) * N.q, A[1] + (B[1] - A[1]) * N.q]; };
/** picture n as an item of its own, so that photos and videos play the way they always do. n 0: the item itself */
export function lone(it, n) { if (!n) return { ...it, pics: null, _pn: null }; const p = it.pics[n - 1], d = p.way === 'cut' ? 0 : (p.d ?? 0.5) / 2, s = p.t - d; return { ...it, id: it.id + '~' + n, pics: null, _pn: null, media: p.media, start: s, trim: p.from || 0, pcs: null, fr: null, crop: null, erase: null, who: null, main: null, tile: null, rig: null, mo: null }; }
/** the pictures of this moment, as items: for playing and seeking videos */
export function withPics(L, t) { if (!L.some(hasPics)) return L; const o = []; for (const it of L) { if (!hasPics(it)) { o.push(it); continue; } const N = picsNow(it, t); for (const n of [N.a, N.b]) if (n != null) o.push(n ? { ...lone(it, n), end: it.end } : it); if (!o.includes(it) && t < it.pics[0].t) o.push(it); } return o; }
