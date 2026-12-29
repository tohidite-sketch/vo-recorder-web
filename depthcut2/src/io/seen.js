// What the app can see in one picture: how near everything is, and where a person is. Both are found on this device.
import { ai, openDepth, stopAi } from './speech.js';
import { unpack } from './matte.js';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, pixels = (img, w, h) => { const c = cv(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
let net = null;
export async function depthIn(img) { const k = 462 / Math.max(img.width, img.height), W = Math.max(14, Math.round((img.width * k) / 14) * 14), H = Math.max(14, Math.round((img.height * k) / 14) * 14); await openDepth(); const r = await ai('depth', [pixels(img, W, H), W, H]); await ai('close', []); const s = [...r.d].sort((a, b) => a - b), lo = s[Math.floor(s.length * 0.005)], hi = s[Math.floor(s.length * 0.995)] || 1; return { d: Float32Array.from(r.d, (v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)))), w: r.w, h: r.h }; }
export async function personIn(img) {
  if (!net) { const f = await fetch('ai/person.bin'); if (!f.ok) throw new Error('A file of the app is missing.'); net = new Uint8Array(await f.arrayBuffer()); } const k = 512 / Math.max(img.width, img.height), W = Math.max(32, Math.round((img.width * k) / 32) * 32), H = Math.max(32, Math.round((img.height * k) / 32) * 32), z = Math.min(2, Math.max(1, Math.max(img.width, img.height) / Math.max(W, H))), W2 = Math.round((W * z) / 2) * 2, H2 = Math.round((H * z) / 2) * 2;
  await ai('openPerson', [net]); await ai('person', [pixels(img, W, H), W, H, true, pixels(img, W2, H2), W2, H2]); const L = await ai('lastPerson', [W, H]); if (!L.length || L[0].sum < 0.004) return null; const o = new Uint32Array(W2 * H2); unpack(L[0].m, W2, H2, Uint32Array.from({ length: 256 }, (_, i) => i), o); return { d: Float32Array.from(o), w: W2, h: H2 };
}
/** both, one after the other. What cannot be found stays out */
export async function seen(img) { const o = {}; try { o.person = await personIn(img); } catch (e) { console.warn(e); } try { o.depth = await depthIn(img); } catch (e) { console.warn(e); } stopAi(); return o; }

/** the picture gets ready for the finder of objects. After this, ai('pick', …) answers quickly */
export async function readPicture(d, w, h) { const L = await Promise.all([0, 1].map(async (i) => { const f = await fetch(`ai/pick-${i}.bin`); if (!f.ok) throw new Error('A file of the app is missing.'); return new Uint8Array(await f.arrayBuffer()); })); await ai('openPick', L, L.map((x) => x.buffer)); await ai('readPick', [d, w, h]); return true; }
