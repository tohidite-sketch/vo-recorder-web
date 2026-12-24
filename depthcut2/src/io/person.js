// Finds the person in every picture of a stretch of video, on this device.
import { ai, stopAi } from './speech.js';
import { writeMatte, unpack } from './matte.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function player(a) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = (a.light && a.light.src) || a.url; await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('This video cannot be read here.')); setTimeout(() => j(new Error('This video took too long to open.')), 20000); }); return v; }
/** goes to moment s and gives the exact moment of the picture found there */
function goTo(v, s) { return new Promise((ok) => { let mt = null, sk = false, fin = false; const done = () => { if (fin) return; fin = true; v.removeEventListener('seeked', on); clearTimeout(z); ok(mt ?? s); }, on = () => { sk = true; if (mt != null || !v.requestVideoFrameCallback) done(); else setTimeout(done, 90); }, z = setTimeout(done, 3000); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((n, m) => { mt = m.mediaTime; if (sk) done(); }); v.addEventListener('seeked', on); v.currentTime = Math.min(Math.max(0, s), Math.max(0, v.duration - 0.02)); }); }
/** a: the video, times: moments in the file, in order. tell(part done, seconds left, picture, mask canvas, 'gpu' or 'cpu'). Gives a cut-out file, also when it was stopped after a part */
export async function findPerson(a, times, { tell = () => {}, signal } = {}) {
  const stop = () => signal && signal.aborted; const f = await fetch('ai/person.bin'); if (!f.ok) throw new Error('A file of the app is missing.'); const bytes = new Uint8Array(await f.arrayBuffer()); let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch { /* not everywhere */ }
  const v = await player(a), k = 512 / Math.max(v.videoWidth, v.videoHeight), W = Math.max(32, Math.round((v.videoWidth * k) / 32) * 32), H = Math.max(32, Math.round((v.videoHeight * k) / 32) * 32), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), mk = document.createElement('canvas'), mg = mk.getContext('2d'), im = mg.createImageData(W, H), A = Uint32Array.from({ length: 256 }, (_, i) => (i << 24) >>> 0); c.width = mk.width = W; c.height = mk.height = H; g.imageSmoothingQuality = 'high';
  const T = [], L = []; let sum = 0, last = -9, on = '', t0 = 0, n0 = 0; const take = (out) => { for (const q of out) { L.push([T[L.length], q.m]); sum += q.sum; } }, stopped = () => stopAi();
  try {
    on = await ai('openPerson', [bytes]); for (let i = 0; i < times.length && !stop(); i++) {
      const t = await goTo(v, times[i]); if (Math.abs(t - last) < 5e-4) continue; g.drawImage(v, 0, 0, W, H); const r = await ai('person', [g.getImageData(0, 0, W, H).data, W, H, t - last > 0.2 || t < last]); T.push(t); last = t; on = r.on; take(r.out); if (T.length === 3) { t0 = performance.now(); n0 = i; }
      if (r.out.length) { unpack(r.out.at(-1).m, W, H, A, new Uint32Array(im.data.buffer)); mg.putImageData(im, 0, 0); } tell((i + 1) / times.length, t0 && i > n0 + 2 ? (((performance.now() - t0) / (i - n0)) * (times.length - i - 1)) / 1000 : null, c, mk, on); if (i % 12 === 0) await wait(0);
    }
    take(await ai('lastPerson', [W, H]));
  } finally { stopped(); v.removeAttribute('src'); v.load(); if (lock) lock.release().catch(() => {}); }
  if (!L.length) return null; return { blob: writeMatte(a.name, W, H, L), part: sum / L.length, n: L.length, on };
}
