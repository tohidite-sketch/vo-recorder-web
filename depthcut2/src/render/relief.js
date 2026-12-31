// Mountains and valleys as light and shadow, for the maps that are drawn by the app itself.
// The heights come from the free Terrain Tiles on AWS, the same ones the internet maps use. Each small square is shaded once and kept.
import { clamp } from '../core/ease.js';
const URL9 = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/', S = 256, TOP = 10; let tell = () => {}, tick = 0, down = 0; const raw = new Map(), done = new Map();
export const onRelief = (f) => { tell = f; }; export const reliefStamp = () => done.size + down * 1e4;
export const reliefOff = () => down && performance.now() - down < 15000;
const key = (z, x, y) => z + '/' + x + '/' + y;
/** the heights of one square, in metres */
function load(z, x, y) {
  const n = 2 ** z; if (y < 0 || y >= n) return null; x = ((x % n) + n) % n; const k = key(z, x, y); let T = raw.get(k); if (T) { T.use = ++tick; if (!T.bad || performance.now() - T.bad < 20000) return T; }
  if (reliefOff()) return null; T = { k, use: ++tick, h: null, bad: 0 }; raw.set(k, T);
  T.go = new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; const fail = () => { T.bad = down = performance.now(); setTimeout(tell, 16000); res(); }, late = setTimeout(fail, 12000); im.onload = () => { clearTimeout(late); try { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, S, S).data, h = new Float32Array(S * S); for (let i = 0, j = 0; i < h.length; i++, j += 4) h[i] = d[j] * 256 + d[j + 1] + d[j + 2] / 256 - 32768; T.h = h; down = 0; } catch { T.bad = performance.now(); } res(); tell(); }; im.onerror = () => { clearTimeout(late); fail(); }; im.src = URL9 + k + '.png'; });
  while (raw.size > 160) { let q = null; for (const v of raw.values()) if (v !== T && v.h && (!q || v.use < q.use)) q = v; if (!q) break; raw.delete(q.k); } return T;
}
/** one square as light and shadow: white where the light falls, black where it does not, clear on flat ground */
function shaded(z, x, y, wait) {
  const n = 2 ** z; if (y < 0 || y >= n) return null; x = ((x % n) + n) % n; const k = key(z, x, y), was = done.get(k); if (was) { was.use = ++tick; if (was.full) return was.c; }
  const A = load(z, x, y), R = load(z, x + 1, y), B = load(z, x, y + 1); if (wait) for (const T of [A, R, B]) if (T && !T.h && !T.bad) wait.push(T.go); if (!A || !A.h) return was ? was.c : null; const full = !!((!R || R.h || R.bad) && (!B || B.h || B.bad)); if (!full) return was ? was.c : null;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))), m = (40075016 * Math.cos(lat)) / (S * n), ex = (1 / m) * 2 ** (0.66 * Math.max(0, 11 - z)), h = A.h, r = R && R.h, b = B && B.h, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), I = g.createImageData(S, S), d = I.data;
  for (let j = 0, i = 0; j < S; j++) for (let q = 0; q < S; q++, i++) { const a = h[i], e = q < S - 1 ? h[i + 1] : r ? r[j * S] : a + (a - h[i - 1]), s = j < S - 1 ? h[i + S] : b ? b[q] : a + (a - h[i - S]), sea = a < 0 ? 0.3 : 1, sx = (e - a) * ex * sea, sy = (s - a) * ex * sea, v = (sx * 0.52 + sy * 0.6 + 0.62) / Math.sqrt(1 + sx * sx + sy * sy) - 0.62, w = v > 0 ? v * 1.25 : v * 1.5, o = i * 4; if (w > 0) d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = clamp(Math.abs(w), 0, 0.86) * 255; }
  g.putImageData(I, 0, 0); done.set(k, { k, c, full, use: ++tick }); while (done.size > 280) { let q = null; for (const v of done.values()) if (!q || v.use < q.use) q = v; done.delete(q.k); q.c.width = 0; } return c;
}
/** which squares a view needs. B: [x0, y0, x1, y1] on the flat Earth (0 to 1), px: how many points of the finished picture the whole Earth is wide */
function plan(B, px) { const f = clamp(Math.log2(px / S) - 0.8, 0, TOP), z1 = Math.ceil(f), z0 = Math.max(0, z1 - 1), q = z1 === z0 ? 1 : f - z0; return [[z0, 1 - q], [z1, q]].filter((v, i, L) => v[1] > 0.02 && L.findIndex((w) => w[0] === v[0]) === i); }
const each = (B, z, f) => { const n = 2 ** z; for (let y = Math.max(0, Math.floor(B[1] * n)); y <= Math.min(n - 1, Math.floor(B[3] * n)); y++) for (let x = Math.floor(B[0] * n); x <= Math.floor(B[2] * n); x++) f(x, y, n); };
/** draws the light and shadow. g is set so that the flat Earth is 1 wide; a: how strong */
export function drawRelief(g, B, px, a) {
  g.save(); const a0 = g.globalAlpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const [z, q] of plan(B, px)) { g.globalAlpha = a0 * a * q; const e = 0.5 / px; each(B, z, (x, y, n) => { let c = shaded(z, x, y); if (c) return g.drawImage(c, x / n, y / n, 1 / n + e, 1 / n + e); /* not here yet: a part of a larger square stands in */ for (let u = 1; u <= 3 && z - u >= 0; u++) { const d = 2 ** u, X = Math.floor(x / d), Y = Math.floor(y / d), m = ((X % (n / d)) + n / d) % (n / d), w = done.get(key(z - u, m, Y)); if (w) { const s = S / d; g.drawImage(w.c, (x - X * d) * s, (y - Y * d) * s, s, s, x / n, y / n, 1 / n + e, 1 / n + e); return; } } }); }
  g.restore();
}
/** for a finished frame: waits for the squares of this view, but not for ever */
export async function settleRelief(B, px) { for (let i = 0; i < 4; i++) { const W = []; for (const [z] of plan(B, px)) each(B, z, (x, y) => shaded(z, x, y, W)); if (!W.length || reliefOff()) return; await Promise.race([Promise.all(W), new Promise((r) => setTimeout(r, 14000))]); } }

/* ---- water that rises: every place lower than the level is under water ---- */
const wetPics = new Map(), rgb9 = (c) => { const n = parseInt(String(c).slice(1, 7), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
function wetOne(z, x, y, L, col, wait) {
  const n = 2 ** z; if (y < 0 || y >= n) return null; x = ((x % n) + n) % n; const T = load(z, x, y); if (wait && T && !T.h && !T.bad) wait.push(T.go); if (!T || !T.h) return null; const k = key(z, x, y), sig = L.toFixed(1) + col; let P = wetPics.get(k); if (P && P.sig === sig) { P.use = ++tick; return P.c; } if (!P) { const c = document.createElement('canvas'); c.width = c.height = S; P = { c, I: c.getContext('2d').createImageData(S, S) }; wetPics.set(k, P); while (wetPics.size > 60) { let q = null, qk = ''; for (const [w, v] of wetPics) if (v !== P && (!q || v.use < q.use)) { q = v; qk = w; } wetPics.delete(qk); } } P.sig = sig; P.use = ++tick;
  const d = P.I.data, h = T.h, [r, g, b] = rgb9(col), e = Math.max(1.2, L * 0.035); for (let i = 0, j = 0; i < h.length; i++, j += 4) { const v = L - h[i]; if (v <= 0) { d[j + 3] = 0; continue; } const a = v < e ? v / e : 1, dp = 1 - Math.min(1, v / (L * 0.9 + 40)) * 0.42, f = v < e * 1.6 ? 0.34 * (1 - v / (e * 1.6)) : 0; d[j] = r * dp + (255 - r * dp) * f; d[j + 1] = g * dp + (255 - g * dp) * f; d[j + 2] = b * dp + (255 - b * dp) * f; d[j + 3] = a * 235; } P.c.getContext('2d').putImageData(P.I, 0, 0); return P.c;
}
/** the water at this level. g is set so that the flat Earth is 1 wide */
export function drawFlood(g, B, px, L, col) { if (L <= 0) return; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const z = Math.round(clamp(Math.log2(px / S) - 0.35, 0, TOP + 1)), e = 0.5 / px; each(B, z, (x, y, n) => { const c = wetOne(z, x, y, L, col); if (c) g.drawImage(c, x / n, y / n, 1 / n + e, 1 / n + e); }); g.restore(); }
export async function settleFlood(B, px) { for (let i = 0; i < 3; i++) { const W = [], z = Math.round(clamp(Math.log2(px / S) - 0.35, 0, TOP + 1)); each(B, z, (x, y) => { const T = load(z, x, y); if (T && !T.h && !T.bad) W.push(T.go); }); if (!W.length || reliefOff()) return; await Promise.race([Promise.all(W), new Promise((r) => setTimeout(r, 14000))]); } }
