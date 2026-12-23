import { clipTime } from '../core/model.js';
import { setMedia } from '../pack/env.js';
import { ANM_EXT, anmParse, addAnim, anmStop } from '../pack/pages.js';
import { openModel } from '../pack/model.js';
import { lighten } from './proxy.js';
// Pictures, videos, sounds, animations and 3D models. Files are kept in the browser's own storage (IndexedDB), so a project reopens with its media.
const DB = 'depthcut2'; let db = null;
const open = () => db || (db = new Promise((res) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('docs'); }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } }));
const run = async (store, mode, f) => { const d = await open(); if (!d) return null; return new Promise((res) => { try { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => res(q ? q.result : true); t.onerror = t.onabort = () => res(null); } catch { res(null); } }); };
export const store = { get: (s, k) => run(s, 'readonly', (o) => o.get(k)), put: (s, k, v) => run(s, 'readwrite', (o) => o.put(v, k)), del: (s, k) => run(s, 'readwrite', (o) => o.delete(k)), keys: (s) => run(s, 'readonly', (o) => o.getAllKeys()) };
const kindOf = (n, t = '') => (ANM_EXT.test(n) ? 'anim' : /\.glb$/i.test(n) ? 'model' : /^video/.test(t) || /\.(mp4|mov|m4v|webm)$/i.test(n) ? 'video' : /^audio/.test(t) || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(n) ? 'audio' : 'image');
export async function copyFiles(from, to) { for (const k of (await store.keys('files')) || []) if (String(k).startsWith(from + '/')) await store.put('files', to + String(k).slice(from.length), await store.get('files', k)); }
export async function dropFiles(id) { for (const k of (await store.keys('files')) || []) if (String(k).startsWith(id + '/')) await store.del('files', k); }
export const SAMPLES = ['sky.webp', 'storm-cloud.webp', 'marine-drive.webp', 'foliage.webp', 'waterfront.webp', 'dabbawala.webp'];

export class Media {
  constructor(changed) { this.m = new Map(); this.changed = changed || (() => {}); this.keyed = new Map(); this.ac = null; setMedia(this, () => this.changed()); }
  get(n) { return this.m.get(n); }
  dims(n) { const a = this.m.get(n); return a && a.w ? [a.w, a.h] : null; }
  list() { return [...this.m.values()]; }
  /** another project: let go of the files of the last one */
  reset(id) { if (this.scope === id) return; for (const a of this.m.values()) { if (a.kind === 'anim') anmStop(a.name); for (const v of [a.full, a.light]) if (v) { v.pause(); v.removeAttribute('src'); v.load(); } if (a.url) URL.revokeObjectURL(a.url); } this.m.clear(); this.keyed.clear(); this.scope = id; }
  /** every player behind a video: the original and its light copy */
  players() { return this.list().flatMap((a) => (a.kind === 'video' ? [a.full, a.light].filter(Boolean) : [])); }
  /** files are kept per project, so two projects can both have a "1.png" */
  path(n) { return (this.scope || '') + '/' + n; }
  store(n, blob) { store.put('files', this.path(n), blob); const P = this.P; if (P) { P.files = P.files || []; if (!P.files.includes(n)) P.files.push(n); } }
  /** a name that is not taken in this project */
  free(n) { if (!this.m.has(n)) return n; const m = /^(.*?)((?:\.dcanim)?\.\w+)?$/.exec(n); let i = 2; while (this.m.has(`${m[1]}-${i}${m[2] || ''}`)) i++; return `${m[1]}-${i}${m[2] || ''}`; }
  async add(name, blob, keep = true) {
    if (kindOf(name, blob.type) === 'anim') { if (keep) this.store(name, blob); const p = anmParse(await blob.text()); anmStop(name); if (!p) { this.m.set(name, { name, kind: 'anim', type: 'image', blob, w: 0, h: 0, dur: 0, ready: false, err: 'This file is not a Depth Cut animation.' }); this.changed(name); return this.m.get(name); } const a = await addAnim(name, p.code, p.meta, blob); this.changed(name); return a; }
    const kind = kindOf(name, blob.type), a = { name, kind, type: kind === 'video' ? 'video' : 'image', blob, url: URL.createObjectURL(blob), ready: false, w: 0, h: 0, dur: 0 }; this.m.set(name, a); if (keep) this.store(name, blob);
    try {
      if (kind === 'image') { const i = new Image(); i.src = a.url; await i.decode().catch(() => new Promise((r, j) => { i.onload = r; i.onerror = j; if (i.complete && i.naturalWidth) r(); })); a.el = i; a.w = i.naturalWidth || 1000; a.h = i.naturalHeight || 1000; a.thumb = this.thumb(i, a.w, a.h); }
      else if (kind === 'video') { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = a.url; await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('This video format cannot be played here.')); setTimeout(() => j(new Error('This video took too long to open.')), 15000); }); a.full = v; Object.defineProperty(a, 'el', { configurable: true, get: () => (a.light && !this.still && !this.whole ? a.light : a.full), set() {} }); a.w = v.videoWidth; a.h = v.videoHeight; a.dur = v.duration; v.onseeked = () => this.changed(); a.thumb = this.thumb(v, a.w, a.h); setTimeout(() => lighten(this, a), 1500); }
      else if (kind === 'model') { a.m3 = {}; this.changed(name); const m = await openModel(blob); a.m3.model = m.model; a.m3.info = m.info; a.thumb = m.thumb; const c = document.createElement('canvas'); c.width = 16; c.height = 9; a.el = c; const P = () => this.P || { size: [1920, 1080] }; Object.defineProperties(a, { w: { get: () => P().size[0], set() {} }, h: { get: () => P().size[1], set() {} } }); }
      else { a.dur = 0; const b = await this.decode(name); a.dur = b.duration; a.peaks = peaks(b, 2400); }
      a.ready = true;
    } catch (e) { a.err = e && e.message ? e.message : 'This file could not be opened.'; } this.changed(name); return a;
  }
  thumb(el, w, h) { const c = document.createElement('canvas'), k = 240 / Math.max(w, h); c.width = Math.max(1, w * k); c.height = Math.max(1, h * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.8); }
  async decode(name) { const a = this.m.get(name); if (a.buf) return a.buf; this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); a.buf = await this.ac.decodeAudioData(await a.blob.arrayBuffer()); return a.buf; }
  async load(names) { await Promise.all([...new Set(names)].filter((n) => n && !this.m.has(n)).map(async (n) => { let b = await store.get('files', this.path(n)); if (!b) { b = await store.get('files', n); if (b) store.put('files', this.path(n), b); } if (!b && SAMPLES.includes(n)) { try { const r = await fetch('assets/' + n); if (r.ok) b = await r.blob(); } catch {} } if (b) await this.add(n, b, false); })); }
  /** what to paint for an image item at its own time tt */
  draw(it, tt) { const a = this.m.get(it.media); if (!a || !a.ready || a.kind === 'audio') return null; if (a.kind === 'video' && this.P && (it.main || it.pcs)) { const m = clipTime(this.P, it, it.start + tt - (it.trim || 0)); if (!m) return null; tt = m.s; } if (a.kind === 'video') { if (!this.live && !this.still && a.asked !== this.pass) { a.asked = this.pass; const want = Math.min(Math.max(0, tt), Math.max(0, a.dur - 0.05)); if (Math.abs(a.el.currentTime - want) > 0.02 && !a.el.seeking && a.el.paused) a.el.currentTime = want; } if (a.el.readyState < 2) return null; } return it.look.key ? this.key(a, it.look.key, a.kind === 'video') : a.el; }
  /** green screen: cached for pictures, live for video */
  key(a, k, live) { const id = a.name + JSON.stringify(k); if (!live && this.keyed.has(id)) return this.keyed.get(id); const s = Math.min(1, (live ? 960 : 2000) / a.w), c = (live && this.keyed.get(id)) || document.createElement('canvas'); if (c.width !== Math.round(a.w * s)) { c.width = Math.round(a.w * s); c.height = Math.round(a.h * s); } const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, c.width, c.height); g.drawImage(a.el, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height), p = d.data, n = parseInt(k.c.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255, cb = -0.169 * R - 0.331 * G + 0.5 * B, cr = 0.5 * R - 0.419 * G - 0.081 * B, t0 = k.tol * 255, t1 = t0 + Math.max(1, k.soft * 255);
    for (let i = 0; i < p.length; i += 4) { const r = p[i], q = p[i + 1], b = p[i + 2], e = Math.hypot(-0.169 * r - 0.331 * q + 0.5 * b - cb, 0.5 * r - 0.419 * q - 0.081 * b - cr); if (e < t1) p[i + 3] *= e <= t0 ? 0 : (e - t0) / (t1 - t0); if (k.spill) { if (G > R && G > B) { const m = Math.max(r, b); if (q > m) p[i + 1] = q - (q - m) * k.spill; } else if (B > R && B > G) { const m = Math.max(r, q); if (b > m) p[i + 2] = b - (b - m) * k.spill; } } } g.putImageData(d, 0, 0); if (this.keyed.size > 60) this.keyed.clear(); this.keyed.set(id, c); return c; }
  /** put every video on screen at exactly time t (export, and the still preview). A file shown twice at once has one clock: the item on screen now sets it. */
  async seek(P, t) {
    const want = new Map(); for (const i of P.items) { if (i.type !== 'image' || i.hidden || t < i.start - 1 || t >= i.end + 1) continue; const a = this.m.get(i.media); if (!a || a.kind !== 'video' || !a.ready) continue; const m = clipTime(P, i, Math.min(Math.max(t, i.start), i.end - 1e-3)), far = Math.max(i.start - t, t - i.end, 0), w = want.get(a); if (m && (!w || far < w.far)) want.set(a, { far, s: m.s }); }
    this.still = true; await Promise.all([...want].map(([a, { s }]) => { const w = Math.min(Math.max(0, s), a.dur - 0.05), v = a.el; if (Math.abs(v.currentTime - w) < 0.004 && !v.seeking) return null; return new Promise((r) => { const f = () => { clearTimeout(z); v.removeEventListener('seeked', f); r(); }, z = setTimeout(f, 2500); v.addEventListener('seeked', f); v.currentTime = w; }); }));
  }
}
function peaks(b, n) { const d = b.getChannelData(0), s = Math.max(1, Math.floor(d.length / n)), o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let j = i * s; j < (i + 1) * s && j < d.length; j += 8) m = Math.max(m, Math.abs(d[j])); o[i] = m; } return o; }
/** moments where the voice pauses: good places to cut */
export function pauses(b, min = 0.28) { const d = b.getChannelData(0), r = b.sampleRate, w = Math.floor(r * 0.02), e = []; for (let i = 0; i < d.length; i += w) { let s = 0; for (let j = i; j < i + w && j < d.length; j += 4) s += d[j] * d[j]; e.push(Math.sqrt((s * 4) / w)); } const so = [...e].sort((a, c) => a - c), th = so[Math.floor(so.length * 0.1)] + (so[Math.floor(so.length * 0.9)] - so[Math.floor(so.length * 0.1)]) * 0.14, out = []; let q = -1; e.forEach((v, i) => { if (v < th) { if (q < 0) q = i; } else { if (q > 0 && (i - q) * 0.02 >= min) out.push(Math.round((i * 0.02 - 0.06) * 1000) / 1000); q = -1; } }); return out; }
