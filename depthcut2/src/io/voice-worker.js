// Cleaning a voice, off the main thread: noise out (RNNoise), an even volume, and where nobody speaks.
import { Rnnoise } from '../../lib/voice/rnnoise.js';
const R = 48000, F = 480; let dry = null, wet = null, vad = null;
async function load(pcm) {
  dry = pcm; const n = Math.ceil(pcm.length / F), rn = await Rnnoise.load(), st = rn.createDenoiseState(), out = new Float32Array(pcm.length), f = new Float32Array(F); vad = new Float32Array(n);
  for (let i = 0; i <= n; i++) { for (let j = 0; j < F; j++) f[j] = (pcm[i * F + j] || 0) * 32768; const v = st.processFrame(f); if (i < n) vad[i] = v; const at = i * F - LAG; for (let j = 0; j < F; j++) if (at + j >= 0 && at + j < out.length) out[at + j] = f[j] / 32768; if (i % 400 === 0) self.postMessage({ p: i / n }); }
  st.destroy(); wet = out;
}
const LAG = 960;
/** loudness of every 10 ms */
function levels(x) { const n = Math.ceil(x.length / F), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; const a = i * F, b = Math.min(x.length, a + F); for (let j = a; j < b; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / F); } return e; }
/** which 10 ms steps hold speech */
function talk() { const e = levels(wet), so = Float32Array.from(e).sort(), lo = so[Math.floor(so.length * 0.1)], hi = so[Math.floor(so.length * 0.92)], th = Math.max(0.0012, lo + (hi - lo) * 0.09), m = new Uint8Array(e.length); for (let i = 0; i < e.length; i++) m[i] = e[i] > th && (vad[i] > 0.25 || e[i] > th * 2.4) ? 1 : 0; let q = -1; for (let i = 0; i <= m.length; i++) { if (m[i]) { if (q >= 0 && i - q < 5) for (let j = q; j < i; j++) m[j] = 1; q = -1; } else if (q < 0) q = i; } q = -1; for (let i = 0; i <= m.length; i++) { if (m[i]) { if (q < 0) q = i; } else if (q >= 0) { if (i - q < 5) for (let j = q; j < i; j++) m[j] = 0; q = -1; } } return m; }
/** stretches of speech in seconds */
function spoken() { const m = talk(), o = []; let q = -1; for (let i = 0; i <= m.length; i++) { if (m[i]) { if (q < 0) q = i; } else if (q >= 0) { o.push([q / 100, i / 100]); q = -1; } } return o; }
function highpass(x, fc) { const w = (2 * Math.PI * fc) / R, a = Math.sin(w) / 1.414, c = Math.cos(w), a0 = 1 + a, b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = (-2 * c) / a0, a2 = (1 - a) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
/** every sentence as loud as the next, then the whole at a level that suits YouTube, with peaks held below the top */
function even(x, how) {
  highpass(x, 75); const e = levels(x), m = talk(), T = 0.126; let s = 0, n = 0; for (let i = 0; i < e.length; i++) if (m[i]) { s += e[i] * e[i]; n++; } const all = Math.sqrt(s / Math.max(1, n)) || 0.05, N = e.length, E = new Float64Array(N + 1), C1 = new Uint32Array(N + 1), g = new Float32Array(N); for (let i = 0; i < N; i++) { E[i + 1] = E[i] + (m[i] ? e[i] * e[i] : 0); C1[i + 1] = C1[i] + m[i]; }
  let last = 1; for (let i = 0; i < N; i++) { const p = Math.max(0, i - 90), q = Math.min(N, i + 90), c = C1[q] - C1[p]; if (c > 12) last = Math.min(4, Math.max(0.35, Math.pow(all / Math.sqrt((E[q] - E[p]) / c + 1e-12), 0.92 * how))); g[i] = last; } let cur = g[0]; for (let i = 0; i < N; i++) { cur += (g[i] - cur) * 0.06; g[i] = cur; } cur = g[N - 1]; for (let i = N - 1; i >= 0; i--) { cur += (g[i] - cur) * 0.06; g[i] = cur; }
  const G = 1 + (T / all - 1) * how, L = 240; let lim = 1; const pk = new Float32Array(Math.ceil(x.length / L) + 2); for (let i = 0; i < x.length; i++) { const k = i / F - 0.5, a = Math.max(0, Math.floor(k)), b = Math.min(g.length - 1, a + 1), f = Math.max(0, k - a); x[i] *= (g[a] + (g[b] - g[a]) * f) * G; const q = Math.abs(x[i]), z = Math.floor(i / L); if (q > pk[z]) pk[z] = q; }
  const C = 0.89; for (let z = 0, i = 0; i < x.length; z++) { const p = Math.max(pk[z], pk[z + 1] || 0), w = p > C ? C / p : 1, from = lim; lim = w < lim ? w : lim + (w - lim) * 0.06; for (let j = 0; j < L && i < x.length; j++, i++) x[i] *= from + ((lim - from) * j) / L; }
  for (let i = 0; i < x.length; i++) x[i] = Math.max(-0.95, Math.min(0.95, x[i]));
}
/** o: { clean 0–1, even 0–1, cuts: [[from, to] in seconds of the original] } */
function make(o) {
  const c = o.clean || 0, x = new Float32Array(dry.length); for (let i = 0; i < x.length; i++) x[i] = dry[i] + (wet[i] - dry[i]) * c; if (o.even > 0) even(x, o.even); if (!o.cuts || !o.cuts.length) return x;
  const K = o.cuts.map(([a, b]) => [Math.round(a * R), Math.min(x.length, Math.round(b * R))]).filter(([a, b]) => b > a), len = x.length - K.reduce((s, [a, b]) => s + b - a, 0), y = new Float32Array(len), X = 288; let r = 0, w = 0; for (const [a, b] of [...K, [x.length, x.length]]) { y.set(x.subarray(r, a), w); if (r > 0 && w > 0) for (let j = 0; j < X; j++) { const q = (j + 1) / X; if (w + j < len) y[w + j] *= q; if (w - 1 - j >= 0) y[w - 1 - j] *= q; } w += a - r; r = b; } return y;
}
self.onmessage = async (e) => { const m = e.data; try { if (m.k === 'load') { await load(m.pcm); self.postMessage({ id: m.id, spoken: spoken() }); } else if (m.k === 'make') { const x = make(m); self.postMessage({ id: m.id, pcm: x }, [x.buffer]); } } catch (q) { self.postMessage({ id: m.id, err: String((q && q.message) || q) }); } };
