// The sounds of the animations: one private file (.dcsounds) that is added once on every device. It is never part of the app on the web.
// The file: "DCSOUND1", the length of the list (4 bytes), the list as JSON, and then the sounds one after another.
import { store } from './media.js';
import { SK } from '../core/autosound.js';
/** the newest sound file. One from before has fewer sounds */
export const NEWEST = 2;
export const pack = { ready: false, v: 0, name: '', list: [], by: {}, blob: null, tried: false };
const KEY = 'sfxpack9', cache = new Map(), heard = new Set(); export const onPack = (f) => heard.add(f);
async function take(blob) {
  const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer()); if (String.fromCharCode(...head.slice(0, 8)) !== 'DCSOUND1') throw new Error('This is not a sound file of Depth Cut.'); const n = new DataView(head.buffer).getUint32(8, true), J = JSON.parse(await blob.slice(12, 12 + n).text()); if (!J.list || !J.list.length) throw new Error('There are no sounds in this file.');
  const end = Math.max(...J.list.map((c) => c.o + c.z)); if (blob.size < 12 + n + end) throw new Error('This file is not complete. Copy it again.'); cache.clear(); pack.by = {}; pack.list = J.list.map((c) => ({ ...c, at: 12 + n + c.o })); for (const c of pack.list) (pack.by[c.k] = pack.by[c.k] || []).push(c); pack.name = J.name || 'Sounds'; pack.v = J.v || 1; pack.blob = blob; pack.ready = true; for (const f of heard) f();
}
/** looks for the sounds: in the Windows app they lie beside it, elsewhere they were added once */
let going = null; export const loadPack = () => going || (going = (async () => {
  try { const b = await store.get('docs', KEY); if (b) { await take(b instanceof Blob ? b : new Blob([b])); } } catch (e) { console.warn('sounds', e); } if (pack.v < NEWEST && window.dcNative) try { const r = await fetch('sfx/clean.dcsounds'); if (r.ok) await take(new Blob([await r.arrayBuffer()])); } catch (e) { console.warn('sounds', e); } pack.tried = true; return pack.ready;
})());
export async function addPack(file) { const b = new Blob([await file.arrayBuffer()]); await take(b); await store.put('docs', KEY, b); return pack.list.length; }
export const isSoundPack = (f) => /\.dcsounds(\.\w+)?$/i.test(f.name);
/** the sound itself, unpacked */
export function clip(ac, c) { let p = cache.get(c.n); if (!p) { p = pack.blob.slice(c.at, c.at + c.z).arrayBuffer().then((b) => new Promise((ok, no) => { const q = ac.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); })); cache.set(c.n, p); p.catch(() => cache.delete(c.n)); } return p; }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
/** which sound (not the same as the one right before), from when, how long and how fast: { c, at, off, d, r, g, fi, fo, rep }. i: its number in its animation */
export function lay(e, i, vol = 1, before = '') {
  const L = pack.by[e.k]; if (!L) return null; const h = hash(e.o + e.sl), n0 = (h + (e.k === 'key' ? hash(e.o + i) % 97 : i)) % L.length, c = L[L[n0].n === before ? (n0 + 1) % L.length : n0], q = { c, g: Math.pow(10, (SK[e.k][1] + e.v) / 20) * e.g * vol, r: 1, off: 0, fi: 0, fo: 0 }, small = ((hash(e.o + e.sl + i) % 100) / 100 - 0.5) * 2;
  if (e.m === 'hit') { q.r = ['key', 'tap', 'pop', 'click', 'thud'].includes(e.k) ? 1 + small * 0.045 : 1; if (e.k === 'key') q.g *= 1 + small * 0.25; q.at = e.t - (c.on > 0.2 ? c.pk : c.on) / q.r; q.d = c.d / q.r; if (e.d > 0 && e.k === 'missile') q.d = Math.min(q.d, Math.max(1.5, e.d + 1)), (q.fo = 0.5); }
  else if (e.m === 'peak') { const core = Math.max(0.15, (c.pk - c.on) * 2.4); q.r = Math.max(0.72, Math.min(1.35, core / Math.max(0.12, e.d || core))); q.at = e.t - c.pk / q.r; q.d = c.d / q.r; }
  else if (e.m === 'pass') { const w = Math.max(1.2, e.d); q.off = Math.max(0, Math.min(c.d - w, c.pk - w / 2)); q.d = Math.min(w, c.d - q.off); q.at = e.t - Math.min(w / 2, c.pk - q.off); q.fi = q.fo = Math.min(0.8, q.d * 0.3); }
  else { q.at = e.t; q.d = Math.max(0.05, e.d); q.rep = true; const loop = e.m === 'loop'; q.fi = Math.min(loop ? 0.35 : 0.03, q.d * 0.3); q.fo = Math.min(loop ? 0.6 : 0.09, q.d * 0.4); }
  return q;
}
/** the loudness of its beginning and end, u seconds after it began */
export const edge = (q, u) => { let v = 1; if (q.fi > 0) v *= Math.min(1, Math.max(0, u / q.fi)); if (q.fo > 0) v *= Math.min(1, Math.max(0, (q.d - u) / q.fo)); return v; };
/** puts one sound on an audio clock. from: the moment of the project that is heard at `at` */
export async function place(ac, out, q, from, to, at, level) {
  const a = Math.max(from, q.at), b = Math.min(to, q.at + q.d); if (b - a < 0.01) return []; const buf = await clip(ac, q.c), w0 = at + a - from, late = Math.max(0, (ac.currentTime || 0) + 0.003 - w0); if (late > b - a - 0.01) return []; if (late > 0.12 && q.d < 0.5) return []; const w = w0 + late, s0 = a + late, len = b - s0, g = ac.createGain(), N = Math.max(2, Math.min(400, Math.ceil(len / 0.03) + 1)), c = new Float32Array(N); for (let i = 0; i < N; i++) { const t = s0 + (len * i) / (N - 1); c[i] = q.g * edge(q, t - q.at) * (level ? level(t) : 1); } if (s0 > q.at + 0.005) c[0] = 0; g.gain.value = c[0]; g.gain.setValueCurveAtTime(c, w, len); g.connect(out); const u = s0 - q.at, nodes = [];
  const one = (when, off, n, to9) => { const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = q.r; s.connect(to9 || g); s.start(when, Math.min(off, Math.max(0, buf.duration - 0.01)), n * q.r); nodes.push(s); };
  if (!q.rep || u + len < buf.duration - 0.1) { one(w, q.off + u * q.r, len); return nodes; }
  /* it is longer than the sound: laid one after another, each melting into the next */ const X = Math.min(0.5, buf.duration * 0.2), L = buf.duration - 0.08, step = L - X; for (let k = Math.floor(u / step); k * step < u + len; k++) { const s = k * step, x = Math.max(u, s), y = Math.min(u + len, s + L); if (y - x < 0.02) continue; const f = ac.createGain(), when = w + x - u; f.connect(g); const lv = (z) => Math.sin(Math.min(1, Math.max(0, Math.min(k ? (z - s) / X : 1, (s + L - z) / X))) * Math.PI / 2), M = Math.max(2, Math.ceil((y - x) / 0.05) + 1), C = new Float32Array(M); for (let i = 0; i < M; i++) C[i] = lv(x + ((y - x) * i) / (M - 1)); f.gain.value = C[0]; f.gain.setValueCurveAtTime(C, when, y - x); one(when, 0.04 + x - s, y - x, f); } return nodes;
}
let ear = null; /** hear one kind of sound */
export async function tryKind(k) { try { const L = pack.by[k]; if (!L) return; ear = ear || new (window.AudioContext || window.webkitAudioContext)(); ear.resume(); const c = L[Math.floor(Math.random() * L.length)], q = { c, at: 0, off: c.pk > 1.5 && SK[k][2] === 'pass' ? c.pk - 1.2 : SK[k][2] === 'peak' ? Math.max(0, c.on - 0.3) : 0, d: Math.min(2.4, c.d), r: 1, g: Math.pow(10, (SK[k][1] + 4) / 20), fi: 0, fo: 0.3 }; tryKind.last && tryKind.last.forEach((n) => { try { n.stop(); } catch { /* over */ } }); tryKind.last = await place(ear, ear.destination, q, 0, 9, ear.currentTime + 0.02); } catch (e) { console.warn('sound', e); } }
