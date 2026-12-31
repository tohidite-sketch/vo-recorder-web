// Writes the finished video: every frame drawn at full quality, encoded on the device, with the voiceover and video sound mixed in.
import { glReady, glLost } from '../render/gl.js';
import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { render, settle } from '../render/frame.js';
import { starts } from '../core/model.js';
import { store } from './media.js';
import { mix } from './sound.js';
import { encodeSound, addSound, soundTrack } from './aac.js';
import { setEnv } from '../pack/env.js';
export const canExport = () => typeof VideoEncoder !== 'undefined';
const heightOf = (P, h) => { const k = h / Math.min(...P.size), ev = (v) => Math.round(v / 2) * 2; return [ev(P.size[0] * k), ev(P.size[1] * k)]; };
export const outHeight = (P) => P.outH || Math.min(1080, Math.min(...P.size));
let cfgFor = {}; async function config(P, height) { const [W, H] = heightOf(P, height), id = W + 'x' + H + '@' + P.fps; if (cfgFor[id]) return cfgFor[id]; for (const c of ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0034', 'avc1.42e034']) for (const hw of ['prefer-hardware', 'no-preference']) { const q = { codec: c, width: W, height: H, bitrate: Math.round(W * H * P.fps * 0.13), framerate: P.fps, hardwareAcceleration: hw, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(q)).supported) return (cfgFor[id] = q); } catch {} } throw new Error('This device cannot write MP4 video at this size. Try 720p.'); }
const stop = (s) => { if (s && s.aborted) throw new DOMException('Stopped', 'AbortError'); };
export async function voiceFor(P, media) { if (P.voice && media.get(P.voice.media)) try { setEnv({ audio: { buf: await media.decode(P.voice.media) } }); } catch {} }

/* ---- the video is made in parts: one for each scene, or a few for a long one. A finished part is kept, so only what changed is made again ---- */
const hash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
const LOOKS = 15; // raise when drawing changes, so parts made by an older version are not used
/** everything that can be seen during scene i, as one short code */
export function signature(P, media, i, height) { const st = starts(P), a = st[i], b = a + P.scenes[i].dur, pv = i > 0 && P.scenes[i - 1].out.type !== 'cut' ? P.scenes[i - 1] : null, nx = i < P.scenes.length - 1 && P.scenes[i].out.type !== 'cut' ? P.scenes[i + 1] : null, lo = pv ? a - pv.dur : a, hi = nx ? b + nx.dur : b, L = P.items.filter((x) => !x.hidden && ((x.start < hi && x.end > lo) || x.type === 'group')), talk = L.some((x) => (x.cb && x.cb.talk) || (x.rig && x.rig.talk && x.rig.talk.on)), clean = (k, v) => (k[0] === '_' || k === 'locked' || k === 'note' ? undefined : v), files = new Set(L.flatMap((x) => [x.media, ...(x.pics || []).map((q) => q.media), x.pt && x.pt.img, x.sh && x.sh.img, ...(x.ch ? [x.ch.icp, ...x.ch.rows.map((r) => r.pic), ...(x.ch.sp || [])] : []), ...((x.cb && x.cb.parts) || []).map((p) => p.img)]).filter(Boolean)); return hash(JSON.stringify([LOOKS, height, P.size, P.fps, P.shutter, P.camBlur, a, pv, P.scenes[i], nx, L.map((x) => (x.caps ? { ...x, end: 0, caps: x.caps.list.filter((l) => l.a < hi && l.b > lo) } : x)), L.some((x) => x.main || x.who) ? { ...P.main, snd: 0 } : 0, L.some((x) => x.who) ? P.masks : 0, talk ? P.voice : 0, [...files].map((n) => { const m = media.get(n); return [n, m && m.blob ? m.blob.size : 0]; })], clean)); }
export function parts(P, media, height, only) { const st = starts(P), out = [], f = (t) => Math.max(0, Math.ceil(t * P.fps - 1e-4)); P.scenes.forEach((s, i) => { if (only && !only.includes(i)) return; const a = f(st[i]), b = i === P.scenes.length - 1 ? Math.max(a + 1, Math.round(st.total * P.fps)) : f(st[i] + s.dur), n = Math.max(1, Math.round((b - a) / (P.fps * 8))), sig = signature(P, media, i, height); for (let k = 0; k < n; k++) { const x = a + Math.round(((b - a) * k) / n), y = a + Math.round(((b - a) * (k + 1)) / n); if (y > x) out.push({ i, k, n, from: x, to: y, sig, key: `~r/${s.id}/${k}` }); } }); return out; }
/** draw and encode frames from..to */
export async function encodePart(P, media, height, from, to, { onFrame = () => {}, signal } = {}) {
  const cfg = await config(P, height), c = document.createElement('canvas'), list = [], data = []; c.width = cfg.width; c.height = cfg.height; const g = c.getContext('2d', { alpha: false }); let bad = null, meta = null; media.whole = true; if (media.roll) media.roll(true); await voiceFor(P, media);
  const enc = new VideoEncoder({ output: (q, m) => { const b = new Uint8Array(q.byteLength); q.copyTo(b); data.push(b); list.push([q.type, q.timestamp, q.duration || 0, b.length]); if (m && m.decoderConfig && !meta) { const d = m.decoderConfig; meta = { ...d, description: d.description ? new Uint8Array(ArrayBuffer.isView(d.description) ? d.description.buffer.slice(d.description.byteOffset, d.description.byteOffset + d.description.byteLength) : d.description.slice(0)) : undefined, colorSpace: d.colorSpace ? { ...(d.colorSpace.toJSON ? d.colorSpace.toJSON() : d.colorSpace) } : undefined }; } }, error: (e) => (bad = e) }); enc.configure(cfg);
  try { for (let n = from; n < to; n++) { stop(signal); if (bad) throw bad; const t = n / P.fps; await settle(P, t, media); for (let k = 0; ; k++) { if (!(await glReady())) throw new Error('The graphics of this device stopped, so effects would be missing. Close the app fully, open it again and export once more.'); render(g, P, t, { media, final: true }); if (!glLost() || k > 3) break; } const f = new VideoFrame(c, { timestamp: Math.round(((n - from) * 1e6) / P.fps), duration: Math.round(1e6 / P.fps) }); enc.encode(f, { keyFrame: (n - from) % Math.round(P.fps * 2) === 0 }); f.close(); while (enc.encodeQueueSize > 6 && !bad) await new Promise((r) => setTimeout(r, 4)); if ((n - from) % 3 === 0) { onFrame(n - from + 1, c); await new Promise((r) => setTimeout(r)); } } await enc.flush(); if (bad) throw bad; onFrame(to - from, c); } finally { media.whole = false; if (media.roll) media.roll(false); if (enc.state !== 'closed') enc.close(); }
  return { meta, list, blob: new Blob(data), w: cfg.width, h: cfg.height };
}
const have = new Map(); /* part key -> its code, so the state of every scene is known at once */
export async function loadParts(media) { have.clear(); const pre = media.path('~r/'); for (const k of (await store.keys('files')) || []) if (String(k).startsWith(pre)) { if (media.P && !media.P.scenes.some((s) => String(k).startsWith(pre + s.id + '/'))) { store.del('files', k); continue; } const r = await store.get('files', k); if (r && r.sig) have.set(k, r.sig); } }
export const isReady = (media, p) => have.get(media.path(p.key)) === p.sig;
export const keepPart = async (media, p, r) => { const ok = await store.put('files', media.path(p.key), { sig: p.sig, ...r }); if (ok) have.set(media.path(p.key), p.sig); return ok; };
export const noteParts = (media, p) => have.set(media.path(p.key), p.sig);
/** '' nothing made yet, 'old' changed since, 'ok' ready */
export function sceneState(P, media, i, height = outHeight(P)) { const pre = media.path(`~r/${P.scenes[i].id}/`); let any = false; for (const k of have.keys()) if (String(k).startsWith(pre)) { any = true; break; } if (!any) return ''; const L = parts(P, media, height, [i]); return L.every((p) => isReady(media, p)) ? 'ok' : L.some((p) => have.has(media.path(p.key))) ? 'old' : ''; }
export async function clearParts(media) { for (const k of [...have.keys()]) await store.del('files', k); have.clear(); }
/** make every part that is missing or out of date. onProgress(share, frames done, frames in all, canvas) */
export async function makeParts(P, media, L, { height, onProgress = () => {}, signal } = {}) {
  const todo = L.filter((p) => !isReady(media, p)), all = L.reduce((s, p) => s + p.to - p.from, 0); let done = all - todo.reduce((s, p) => s + p.to - p.from, 0); onProgress(done / all, done, all, null); if (!todo.length) return new Map(); const loose = new Map();
  const rest = await helpers(P, media, todo, height, (n, c) => onProgress((done + n) / all, done + n, all, c), signal); done += todo.filter((p) => !rest.includes(p)).reduce((s, p) => s + p.to - p.from, 0);
  for (const p of rest) { stop(signal); const r = await encodePart(P, media, height, p.from, p.to, { signal, onFrame: (n, c) => onProgress((done + n) / all, done + n, all, c) }); done += p.to - p.from; if (!(await keepPart(media, p, r))) loose.set(p.key, r); } return loose;
}
const same = (a, b) => { const x = a && a.description, y = b && b.description; return !!x === !!y && (!x || (x.length === y.length && x.every((v, i) => v === y[i]))); };
/** join finished parts into one MP4, without encoding them again */
export async function joinParts(P, media, L, loose, sound, from) {
  const R = []; for (const p of L) R.push([p, loose.get(p.key) || (await store.get('files', media.path(p.key)))]); if (R.some(([, r]) => !r || !r.list) || R.some(([, r]) => !same(r.meta, R[0][1].meta))) return null; const aac = sound ? (sound.out ? sound : (await encodeSound(sound))) : null;
  const target = new ArrayBufferTarget(), one = R[0][1], mux = new Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: one.w, height: one.h }, ...(aac ? { audio: soundTrack } : {}) }); let first = true;
  for (const [p, r] of R) { const buf = new Uint8Array(await r.blob.arrayBuffer()), t0 = Math.round(((p.from - from) * 1e6) / P.fps); let at = 0; for (const [type, ts, dur, size] of r.list) { mux.addVideoChunkRaw(buf.subarray(at, at + size), type, t0 + ts, dur || Math.round(1e6 / P.fps), first ? { decoderConfig: r.meta } : undefined); first = false; at += size; } }
  if (aac) addSound(mux, aac);
  mux.finalize(); return { blob: new Blob([target.buffer], { type: 'video/mp4' }), silent: !!sound && !aac, width: one.w, height: one.h };
}
/** the whole video, or chosen scenes. Finished parts are used as they are. */
export async function exportMP4(P, media, { height = 1080, scenes = null, from = null, to = null, onProgress = () => {}, signal } = {}) {
  let L = parts(P, media, height, scenes), own = false; if (from != null) { own = true; const a = Math.round(from * P.fps), b = Math.max(a + 1, Math.round(to * P.fps)); L = [{ i: 0, k: 0, n: 1, from: a, to: b, sig: '', key: '~x' }]; } const a = L[0].from, b = L[L.length - 1].to; let sound = null, lost = []; try { sound = await mix(P, media, a / P.fps, b / P.fps, lost); } catch (e) { console.warn('sound', e); lost = ['the whole project']; }
  let loose; if (own) { const r = await encodePart(P, media, height, a, b, { signal, onFrame: (n, c) => onProgress(n / (b - a), n, b - a, c) }); loose = new Map([['~x', r]]); } else loose = await makeParts(P, media, L, { height, onProgress, signal }); stop(signal); let r = await joinParts(P, media, L, loose, sound, a);
  if (!r) { loose = new Map(); let d = 0; for (const p of L) { loose.set(p.key, await encodePart(P, media, height, p.from, p.to, { signal, onFrame: (n, c) => onProgress((d + n) / (b - a), d + n, b - a, c) })); d += p.to - p.from; } r = await joinParts(P, media, L, loose, sound, a); if (!r) { const q = await encodePart(P, media, height, a, b, { signal, onFrame: (n, c) => onProgress(n / (b - a), n, b - a, c) }); r = await joinParts(P, media, [{ from: a, to: b, key: '~x' }], new Map([['~x', q]]), sound, a); } }
  if (r) r.lost = lost; return r;
}
/** one scene as a small video, for smooth playback in the preview */
export async function sceneClip(P, media, i, height = outHeight(P)) { const L = parts(P, media, height, [i]); if (!L.every((p) => isReady(media, p))) return null; const r = await joinParts(P, media, L, new Map(), null, L[0].from); return r && { blob: r.blob, from: L[0].from / P.fps, sig: L[0].sig }; }
/** a single frame exactly as it will be in the finished video */
export async function stillFrame(P, media, t, height = outHeight(P)) { const [W, H] = heightOf(P, height), c = document.createElement('canvas'); c.width = W; c.height = H; media.whole = true; try { await voiceFor(P, media); await settle(P, t, media); render(c.getContext('2d', { alpha: false }), P, t, { media, final: true }); } finally { media.whole = false; } return c; }

/* ---- several helpers at once (the Windows app): hidden copies of the editor, each drawing some of the parts ---- */
let count = 0; try { count = +localStorage.getItem('dc2-help') || 0; } catch {} export const helperCount = () => (window.dcNative && window.dcNative.rwStart ? count || Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 4))) : 0); export const setHelpers = (n) => { count = n; try { localStorage.setItem('dc2-help', String(n)); } catch {} };
let wired = false, hear = () => {};
/** returns the parts that still have to be made here */
async function helpers(P, media, todo, height, tell, signal) {
  const N = window.dcNative, frames = todo.reduce((s, p) => s + p.to - p.from, 0), n = Math.min(helperCount(), todo.length); if (!N || !N.rwStart || n < 2 || frames < P.fps * 4) return todo; if (!wired) { wired = true; N.onRw((m) => hear(m)); }
  return new Promise((res, rej) => { const q = [...todo], live = new Map(), got = new Map(), left = new Set(todo); let dead = 0, quiet = 0, over = false; const end = (f) => { if (over) return; over = true; clearInterval(iv); hear = () => {}; N.rwStop(); f(); }, sum = () => { let s = 0; for (const v of got.values()) s += v; return s; };
    hear = (m) => { quiet = 0; if (over) return; if (m.type === 'ready' || m.type === 'done') { if (m.type === 'done') { const p = live.get(m.id); if (p) { got.set(p, p.to - p.from); noteParts(media, p); left.delete(p); live.delete(m.id); } } tell(sum()); if (!left.size) return end(() => res([])); const p = q.shift(); if (p) { live.set(m.id, p); N.rwSend(m.id, { part: p }); } } else if (m.type === 'at') { const p = live.get(m.id); if (p) { got.set(p, m.n); tell(sum()); } } else if (m.type === 'error') { console.warn('helper', m.msg); const p = live.get(m.id); if (p) { got.delete(p); live.delete(m.id); q.push(p); } if (++dead >= n) end(() => res([...left])); } };
    const iv = setInterval(() => { if (signal && signal.aborted) end(() => rej(new DOMException('Stopped', 'AbortError'))); else if (++quiet > 90) end(() => res([...left])); }, 1000); N.rwStart(n, { id: media.scope, P: JSON.stringify(P), height }).catch(() => end(() => res(todo))); });
}
