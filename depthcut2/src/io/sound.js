// Music and sound effects: where they sit, how loud they are at every moment, and how the music makes room for the voice.
// sound = { id, kind: 'music' | 'fx', media, name, at: when it starts, s: from which second of the file, d: how long, vol, fi: fade in, fo: fade out, loop, duck }
import { uid, r3, starts, pieceLen, pieceAt, evenly, trackAt } from '../core/model.js';
import { valueAt } from '../core/keys.js';
import { srcSlice, wsola } from '../pack/draw.js';
import { autoSounds } from '../core/autosound.js';
import { pack, loadPack, lay, place } from './sfxpack.js';

export const mkSound = (o) => ({ id: uid('n'), kind: 'music', media: '', name: '', at: 0, s: 0, d: 5, vol: 1, fi: 0, fo: 0, loop: false, duck: false, ...o });
/** how far the music drops under the voice (1 = not at all), and how fast it gets out of the way and comes back */
export const DUCK = { to: 0.22, down: 0.3, up: 0.8 };

/* ---- when somebody is speaking ---- */
const talkOf = new WeakMap();
/** stretches with speech in a voice recording: [[from, to], …] in seconds of the file */
export function speech(b) {
  if (talkOf.has(b)) return talkOf.get(b); const d = b.getChannelData(0), r = b.sampleRate, w = Math.max(1, Math.floor(r * 0.03)), e = []; for (let i = 0; i < d.length; i += w) { let s = 0, n = 0; for (let j = i; j < i + w && j < d.length; j += 3) { s += d[j] * d[j]; n++; } e.push(Math.sqrt(s / Math.max(1, n))); }
  const so = [...e].sort((x, y) => x - y), lo = so[Math.floor(so.length * 0.08)] || 0, hi = so[Math.floor(so.length * 0.92)] || 0, th = Math.max(0.004, lo + (hi - lo) * 0.13), out = []; let a = -1, q = 0; const step = w / r;
  e.forEach((v, i) => { if (v > th) { if (a < 0) a = i; q = i; } else if (a >= 0 && (i - q) * step > 0.55) { if ((q - a) * step > 0.08) out.push([a * step, (q + 1) * step]); a = -1; } }); if (a >= 0) out.push([a * step, (q + 1) * step]); talkOf.set(b, out); return out;
}
/** everything spoken in the project, on its own clock: the voiceover, or the main video when there is none */
export async function spoken(P, media) {
  try { if (P.voice && media.get(P.voice.media)) { const o = P.voice.at || 0; return speech(await media.decode(P.voice.media)).map(([a, b]) => [a + o, b + o]); } if (P.main && media.get(P.main.media)) { const L = speech(await media.decode(P.main.media)), out = []; for (const p of P.main.snd || P.main.pcs) if ((p.v ?? 1) > 0) for (const [a, b] of L) { const x = Math.max(a, p.s), y = Math.min(b, p.s + p.d); if (y > x) out.push([p.t + (x - p.s) / (p.r || 1), p.t + (y - p.s) / (p.r || 1)]); } return out; } } catch { /* no sound in it */ } return [];
}
/** how far a piece of the separated sound is faded, u seconds after its start */
export const fadeOf = (p, u) => { const L = pieceLen(p); let v = 1; if (p.fi > 0) v *= Math.min(1, Math.max(0, u / p.fi)); if (p.fo > 0) v *= Math.min(1, Math.max(0, (L - u) / p.fo)); return v; };
/** is somebody speaking at t? 0 to 1, with a soft beginning and end */
const talking = (talk, t, D) => { let k = 0; for (const [a, b] of talk) { if (t < a - D.down || t > b + D.up) continue; k = Math.max(k, t < a ? (t - a + D.down) / D.down : t <= b ? 1 : 1 - (t - b) / D.up); } return k * k * (3 - 2 * k); };
/** the level of one sound at time t, 0 and up */
export function levelAt(P, s, t, talk) {
  const u = t - s.at; if (u < 0 || u > s.d) return 0; let v = s.k && s.k.vol && s.k.vol.length ? Math.max(0, valueAt(s.k.vol, u, s.vol ?? 1)) : s.vol ?? 1; if (s.fi > 0) v *= Math.min(1, u / s.fi); if (s.fo > 0) v *= Math.min(1, (s.d - u) / s.fo);
  if (s.duck && talk.length) { const D = { ...DUCK, ...(P.duck || {}) }; v *= 1 - (1 - D.to) * talking(talk, t, D); } return v;
}

/* ---- playing: the same plan for the preview and the finished video ---- */
export const stretched = (ac, b, off, len, r) => { const o = ac.createBuffer(b.numberOfChannels, Math.max(1, Math.ceil((len / r) * 48000)), 48000); for (let c = 0; c < b.numberOfChannels; c++) { const y = wsola(srcSlice(b.getChannelData(c), b.sampleRate, 48000, off, len), r, 48000); o.copyToChannel(y.subarray(0, o.length), c); } return o; };
/** put every music and effect between from and to on an audio clock; at is the clock's time for the moment `from` */
export async function planSounds(ac, out, P, media, from, to, at) {
  const L = (P.sounds || []).filter((s) => !s.off && s.at < to && s.at + s.d > from && media.get(s.media)), nodes = []; if (!L.length) return nodes; const talk = L.some((s) => s.duck) ? await spoken(P, media) : [];
  for (const s of L) try {
    let b = await media.decode(s.media); const r = s.loop ? 1 : s.r || 1, a = Math.max(from, s.at), e = Math.min(to, s.at + s.d, s.loop ? 1e9 : s.at + (b.duration - s.s) / r); if (e - a < 0.005) continue; let off = s.s + (a - s.at) * r; if (Math.abs(r - 1) > 1e-3) { b = stretched(ac, b, off, (e - a) * r, r); off = 0; } const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b;
    const n = Math.max(2, Math.min(60000, Math.ceil((e - a) / 0.05) + 1)), c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = levelAt(P, s, a + ((e - a) * i) / (n - 1), talk);
    const w = at + a - from; g.gain.value = c[0]; const now = Math.max(w, ac.currentTime || 0); g.gain.setValueCurveAtTime(c, now, Math.max(0.01, e - a)); src.connect(g).connect(out); const len = b.duration - s.s;
    if (s.loop && len > 0.1) { src.loop = true; src.loopStart = s.s; src.loopEnd = b.duration; off = s.s + ((a - s.at) % len); src.start(now, off); src.stop(now + e - a); } else src.start(now, off, e - a); nodes.push(src);
  } catch (x) { console.warn('sound', x); }
  return nodes;
}
/* ---- the sounds that come with the animations ---- */
/** how loud they still are while somebody speaks */
const UNDER = 0.55;
export const autoOn = (P) => !!(P.sfx && P.sfx.on && pack.ready);
/** all of them, ready to be played: where, how long, how loud */
export function autoPlan(P) { if (!autoOn(P)) return []; const nr = new Map(), last = {}, vol = P.sfx.vol ?? 1, o = []; for (const e of autoSounds(P)) { const k = e.o + e.sl, i = nr.get(k) || 0; nr.set(k, i + 1); const q = lay(e, i, vol, last[e.k] && e.t - last[e.k][1] < 2 ? last[e.k][0] : ''); if (q) last[e.k] = [q.c.n, e.t]; if (q && q.g > 0.0005) o.push(q); } return o.sort((a, b) => a.at - b.at); }
export const underVoice = (talk) => (talk.length ? (t) => 1 - (1 - UNDER) * talking(talk, t, DUCK) : null);
export async function placeAuto(ac, out, q, from, to, at, level) { try { return await place(ac, out, q, from, to, at, level); } catch (e) { console.warn('sound', e); return []; } }
/** which file gives the sound of a video: its own, or the cleaned copy */
const heard = (n, c, media) => (c && c.file && media.get(c.file) ? c.file : n);
/** how far the sound of a whole video item is faded at a moment of the project */
export const itemFade = (i, t) => { let v = 1; if (i.fi > 0) v *= Math.min(1, Math.max(0, (t - i.start) / i.fi)); if (i.fo > 0) v *= Math.min(1, Math.max(0, (i.end - t) / i.fo)); if (i.k && i.k['~vol']) v *= Math.max(0, trackAt(i, i.k['~vol'], t, i.vol ?? 1)) / Math.max(0.01, i.vol ?? 1); return v; };
const varies = (i) => !!(i.fi || i.fo || (i.k && i.k['~vol']));
/** how loud the voice and the music are at a moment, 0 to 1, for light that beats with them */
export function loudness(P, media, t) { let v = 0; const add = (n, f, k) => { const m = media.get(n), p = m && m.peaks; if (!p || f < 0 || f >= m.dur) return; const top = m.pk ?? (m.pk = Math.max(0.05, p.reduce((x, y) => (y > x ? y : x), 0))), i = Math.floor((f / m.dur) * p.length), w = Math.max(1, Math.round((p.length / m.dur) * 0.03)); let s = 0, c = 0; for (let j = Math.max(0, i - w); j <= Math.min(p.length - 1, i + w); j++) { s += p[j]; c++; } v = Math.max(v, Math.pow(s / c / top, 1.3) * k); }; for (const s of P.sounds || []) if (!s.off && s.kind === 'music' && t >= s.at && t < s.at + s.d) { const m = media.get(s.media), u = t - s.at; if (m && m.dur) add(s.media, s.loop ? s.s + (u % Math.max(0.05, m.dur - s.s)) : s.s + u * (s.r || 1), 1); } if (P.voice) add(P.voice.media, t - (P.voice.at || 0), 0.9); else if (P.main) { const k = pieceAt(P.main.snd || P.main.pcs, t); if (k && k.v > 0) { media.wave && media.wave(P.main.media); add(P.main.media, k.s, 0.9); } } return v; }
/** every stretch of voice and video sound. filed: only the videos that play from a cleaned copy */
export function needsOf(P, media, filed) {
  const need = [], voice = P.voice && media.get(P.voice.media); if (voice && !filed) need.push({ voice: true, n: P.voice.media, at: P.voice.at || 0, off: 0, vol: P.voice.vol ?? 1, end: 1e9, r: 1 });
  const pieces = (n, pcs0, base, vol, a, b, it) => { const whole = (p) => pcs0.find((q) => p.t >= q.t - 1e-6 && p.t < q.t + pieceLen(q) - 1e-6) || p, pcs = pcs0.flatMap(evenly); for (const p of pcs) { const P0 = whole(p), s = base + p.t, e = s + pieceLen(p), x = Math.max(s, a), y = Math.min(e, b), f = P0.fi || P0.fo, g = it && varies(it); if (y - x > 0.01 && (p.v ?? 1) > 0) need.push({ n, at: x, off: p.s + (x - s) * (p.r || 1), vol: vol * (p.v ?? 1), end: y, r: p.r || 1, ...(f || g ? { env: (t) => (f ? fadeOf(P0, t - base - P0.t) : 1) * (g ? itemFade(it, t) : 1) } : {}) }); } };
  if (P.main && media.get(P.main.media)) { const n = heard(P.main.media, P.main.clean, media); if (!filed || n !== P.main.media) pieces(n, P.main.snd || P.main.pcs, 0, P.main.vol ?? 1, 0, 1e9); }
  for (const i of P.items) { const a = media.get(i.media); if (!a || a.kind !== 'video' || i.hidden || i.mute || i.main) continue; const n = heard(i.media, i.clean, media); if (filed && n === i.media) continue; if (i.pcs) pieces(n, i.pcs, i.start - (i.trim || 0), i.vol ?? 1, i.start, i.end, i); else need.push({ n, at: i.start, off: i.trim || 0, vol: i.vol ?? 1, end: i.end, r: 1, ...(varies(i) ? { env: (t) => itemFade(i, t) } : {}) }); }
  return lapped(P, need, media);
}
/** the limiter makes everything a little louder by itself; this takes it back */
export const LIMUP = 0.913;
/** do any two of them sound at the same time? */
export const overlaps = (L) => { const S = [...L].sort((a, b) => a.at - b.at); let e = -1; for (const x of S) { if (x.at < e - 0.01) return true; e = Math.max(e, x.end); } return false; };
/* ---- J cut and L cut: the sound does not change at the same moment as the picture. scene.out.snd = { k: 'j' | 'l', d: seconds } ----
   j: the next scene is heard before it is seen. l: this scene is heard on after it is gone. */
const EDGE = 0.07, soft = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/** what there is to work with at the end of scene i: before, after: the stretches of sound; room: how many seconds are left of the one that has to be longer */
export function atCut(P, i, media, need = rawNeeds(P, media)) { const s = P.scenes[i], T = starts(P)[i + 1], k = s && s.out.snd && s.out.snd.k, before = need.filter((x) => Math.abs(x.end - T) < EDGE && x.at < T - 0.05 && !x.voice), after = need.filter((x) => Math.abs(x.at - T) < EDGE && x.end > T + 0.05 && !x.voice), dur = (x) => (media.get(x.n) || {}).dur || 1e9, on = (x, y) => x.n === y.n && Math.abs(x.off + (x.end - x.at) * x.r - y.off) < 0.05;
  const B = before.filter((x) => !after.some((y) => on(x, y))), A = after.filter((y) => !before.some((x) => on(x, y))); return { T, before: B, after: A, room: k === 'j' ? Math.max(0, ...A.map((x) => x.off / x.r)) : Math.max(0, ...B.map((x) => (dur(x) - x.off) / x.r - (x.end - x.at))) }; }
let raw = false; const rawNeeds = (P, media) => { raw = true; try { return needsOf(P, media); } finally { raw = false; } };
function lapped(P, need, media) {
  if (raw || !P.scenes.some((s) => s.out && s.out.snd)) return need; const by = (x, f) => { const e = x.env; x.env = e ? (t) => e(t) * f(t) : f; };
  P.scenes.forEach((s, i) => { const o = s.out && s.out.snd; if (!o || i >= P.scenes.length - 1) return; const C = atCut(P, i, media, need), T = C.T, prev = P.scenes[i].dur, next = P.scenes[i + 1].dur, d = Math.min(o.d || 0.7, C.room, (o.k === 'j' ? prev : next) * 0.95); if (d < 0.04) return;
    if (o.k === 'j') { const f = Math.min(0.5, d * 0.6); for (const x of C.after) { const e = Math.min(d, x.off / x.r); x.at0 = x.at; const env = x.env, at = x.at; x.off -= e * x.r; x.at -= e; if (env) x.env = (t) => env(Math.max(at, t)); by(x, (t) => soft((t - (T - e)) / f)); } for (const x of C.before) by(x, (t) => 1 - soft((t - (T - d)) / f)); }
    else { const f = Math.min(0.5, d * 0.6); for (const x of C.before) { const L = (media.get(x.n) || {}).dur || 1e9, e = Math.min(d, (L - x.off) / x.r - (x.end - x.at)), env = x.env, end = x.end; if (e < 0.03) continue; x.end += e; if (env) x.env = (t) => env(Math.min(end - 1e-3, t)); by(x, (t) => 1 - soft((t - (T + e - f)) / f)); } for (const x of C.after) by(x, (t) => soft((t - (T + d - f)) / f)); }
  }); return need;
}
/** puts them on an audio clock; `at` is its time for the moment `from`. A file that cannot be read is named in lost */
async function plan(ac, out, need, media, from, to, at, lost) {
  const nodes = []; for (const x of need) { try { let b = await media.decode(x.n); const st = Math.max(x.at, from), len = Math.min(x.end, to, x.at + (b.duration - x.off) / x.r) - st; if (len <= 0) continue; let off = x.off + (st - x.at) * x.r; if (Math.abs(x.r - 1) > 1e-3) { b = stretched(ac, b, off, len * x.r, x.r); off = 0; } const s = ac.createBufferSource(), g = ac.createGain(), w = Math.max(at + st - from, ac.currentTime || 0); s.buffer = b; g.gain.value = x.vol; if (x.env) { const N = Math.max(2, Math.min(20000, Math.ceil(len / 0.02) + 1)), c = new Float32Array(N); for (let i = 0; i < N; i++) c[i] = x.vol * x.env(st + (len * i) / (N - 1)); g.gain.setValueCurveAtTime(c, w, len); } s.connect(g).connect(out); s.start(w, off, len); nodes.push(s); } catch (e) { /* a video without sound is fine */ if (!(e && e.none) && !lost.includes(x.n)) lost.push(x.n); } } return nodes;
}
/** the videos with a cleaned sound, for playing in the editor: their own sound is silent then */
export const cleanedVideo = (c, media) => !!(c && c.file && media.get(c.file));
export const planCleaned = (ac, out, P, media, from, to, at) => plan(ac, out, needsOf(P, media, true).filter((x) => x.at < to && x.end > from), media, from, to, at, []);
/** the whole sound of the video between two moments: voiceover, videos, music and effects */
export async function mix(P, media, from, to, lost = []) {
  if (P.sfx && P.sfx.on) await loadPack(); const auto = autoPlan(P).filter((q) => q.at < to && q.at + q.d > from), need = needsOf(P, media), own = auto.length > 0 || (P.sounds || []).some((s) => !s.off && s.at < to && s.at + s.d > from && media.get(s.media)); if ((!need.length && !own) || typeof OfflineAudioContext === 'undefined') return null; const oc = new OfflineAudioContext(2, Math.max(1, Math.ceil((to - from) * 48000)), 48000); let out = oc.destination;
  if (own || overlaps(need)) { const lim = oc.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12; if (own) lim.connect(oc.destination); else { const q = oc.createGain(); q.gain.value = LIMUP; lim.connect(q).connect(oc.destination); } out = lim; }
  const n = (await plan(oc, out, need, media, from, to, 0, lost)).length + (await planSounds(oc, out, P, media, from, to, 0)).length + (await layAuto(oc, out, P, media, auto, from, to)); return n ? oc.startRendering() : null;
}
async function layAuto(oc, out, P, media, L, from, to) { if (!L.length) return 0; const lv = underVoice(await spoken(P, media)); let n = 0; for (const q of L) n += (await placeAuto(oc, out, q, from, to, 0, lv)).length; return n; }
/** a stretch of sound at another speed, with its own pitch */
export const atSpeed = (x, r, rate = 48000) => wsola(x, r, rate);

/* ---- sound effects made here, note by note: nothing to download and free to use ---- */
const R = 48000, make = (d, f) => { const n = Math.ceil(d * R), o = new Float32Array(n); f(o, n); let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); const k = m > 0 ? 0.85 / m : 1, q = Math.min(n, 240); for (let i = 0; i < n; i++) o[i] *= k * Math.min(1, (n - i) / q); return o; };
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; };
/** noise through a band that moves: fc(t) is the pitch of the band, q how narrow it is, a(t) its level */
const band = (o, seed, fc, q, a) => { const z = rnd(seed); let l = 0, b = 0; for (let i = 0; i < o.length; i++) { const t = i / R, f = 2 * Math.sin(Math.PI * Math.min(0.24, fc(t) / R)), h = z() - l - q * b; b += f * h; l += f * b; o[i] += b * a(t); } };
const tone = (o, f, a, w = Math.sin) => { let p = 0; for (let i = 0; i < o.length; i++) { const t = i / R; p += (2 * Math.PI * f(t)) / R; o[i] += w(p) * a(t); } };
const hump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2)), exp = (t, k) => Math.exp(-t * k), at = (t, s, f) => (t < s ? 0 : f(t - s));
export const EFFECTS = {
  whoosh: ['Whoosh', 0.7, (o) => band(o, 7, (t) => 350 + 3600 * hump(t, 0.36, 0.16), 0.55, (t) => hump(t, 0.34, 0.15))],
  swish: ['Quick swish', 0.32, (o) => band(o, 11, (t) => 1500 + 6500 * (t / 0.32), 0.5, (t) => hump(t, 0.13, 0.065))],
  whooshlow: ['Deep whoosh', 1.3, (o) => { band(o, 5, (t) => 90 + 700 * hump(t, 0.7, 0.3), 0.5, (t) => hump(t, 0.68, 0.28)); tone(o, () => 46, (t) => 0.12 * hump(t, 0.7, 0.3)); }],
  pop: ['Pop', 0.14, (o) => tone(o, (t) => 260 + 900 * exp(t, 45), (t) => Math.min(1, t * 900) * exp(t, 34))],
  click: ['Click', 0.05, (o) => { band(o, 3, () => 3800, 0.5, (t) => exp(t, 260)); tone(o, () => 1900, (t) => 0.3 * exp(t, 210)); }],
  hit: ['Impact', 1.6, (o) => { tone(o, (t) => 44 + 95 * exp(t, 17), (t) => Math.min(1, t * 500) * exp(t, 3.4)); band(o, 13, (t) => 260 + 2600 * exp(t, 22), 0.9, (t) => 0.5 * exp(t, 15)); }],
  boom: ['Cinema boom', 3, (o) => { tone(o, (t) => 32 + 42 * exp(t, 6), (t) => Math.min(1, t * 200) * exp(t, 1.5), (p) => Math.tanh(1.8 * Math.sin(p))); band(o, 17, (t) => 90 + 900 * exp(t, 5), 0.8, (t) => 0.5 * exp(t, 2.6)); }],
  riser: ['Riser', 2.4, (o) => { band(o, 19, (t) => 250 * Math.pow(24, t / 2.4), 0.35, (t) => Math.pow(t / 2.4, 2.2) * (t > 2.36 ? 0 : 1)); tone(o, (t) => 110 * Math.pow(4, t / 2.4), (t) => 0.12 * Math.pow(t / 2.4, 2)); }],
  ding: ['Ding', 1.5, (o) => { for (const [f, g, k] of [[1318.5, 1, 3.4], [2637, 0.4, 5], [3951, 0.18, 7.5], [5600, 0.07, 11]]) tone(o, () => f, (t) => g * Math.min(1, t * 900) * exp(t, k)); }],
  coin: ['Coins', 0.75, (o) => { for (const [s, f] of [[0, 2093], [0.075, 2794], [0.16, 2349]]) { tone(o, () => f, (t) => at(t, s, (u) => exp(u, 9))); tone(o, () => f * 2.76, (t) => at(t, s, (u) => 0.4 * exp(u, 15))); } }],
  type: ['Typing', 1.2, (o) => { const z = rnd(29); for (let k = 0; k < 11; k++) { const s = 0.02 + k * 0.105 + z() * 0.018, g = 0.75 + z() * 0.25, p = new Float32Array(o.length); band(p, 31 + k * 7, () => 2700 + k * 90, 0.45, (t) => at(t, s, (u) => g * exp(u, 170))); tone(p, () => 210, (t) => at(t, s, (u) => 0.25 * g * exp(u, 90))); for (let i = 0; i < o.length; i++) o[i] += p[i]; } }],
  shutter: ['Camera shutter', 0.3, (o) => { for (const [s, f, g] of [[0, 3300, 1], [0.018, 1700, 0.7], [0.115, 2500, 0.85], [0.135, 1300, 0.6]]) band(o, 37 + s * 1000, () => f, 0.6, (t) => at(t, s, (u) => g * exp(u, 95))); }],
  paper: ['Paper', 0.6, (o) => { const z = rnd(41), e = Array.from({ length: 60 }, () => Math.abs(z()) ** 2); band(o, 43, (t) => 3200 + 2400 * Math.sin(t * 21), 0.6, (t) => hump(t, 0.27, 0.17) * (0.25 + e[Math.floor(t * 100) % 60])); }],
  glitch: ['Glitch', 0.5, (o) => { const z = rnd(47), f = Array.from({ length: 26 }, () => 120 + Math.abs(z()) * 2600), g = Array.from({ length: 26 }, () => (z() > -0.25 ? 1 : 0)); tone(o, (t) => f[Math.floor(t * 50) % 26], (t) => g[Math.floor(t * 50) % 26] * 0.8 * (1 - t / 0.5), (p) => Math.sign(Math.sin(p))); band(o, 53, () => 5200, 0.8, (t) => 0.5 * g[(Math.floor(t * 50) + 7) % 26] * (1 - t / 0.5)); }],
  heart: ['Heartbeat', 1.7, (o) => { for (const [s, g] of [[0.03, 1], [0.28, 0.65], [0.88, 1], [1.13, 0.65]]) tone(o, (t) => 46 + 34 * exp(Math.max(0, t - s), 26), (t) => at(t, s, (u) => g * Math.min(1, u * 160) * exp(u, 13))); }],
  tick: ['Clock ticking', 2, (o) => { for (let k = 0; k < 4; k++) band(o, 59 + k, () => (k % 2 ? 2500 : 3300), 0.2, (t) => at(t, k * 0.5 + 0.01, (u) => exp(u, 105))); }],
  drum: ['War drum', 1.5, (o) => { tone(o, (t) => 68 + 55 * exp(t, 26), (t) => Math.min(1, t * 700) * exp(t, 4.6), (p) => Math.tanh(1.4 * Math.sin(p))); band(o, 61, () => 420, 0.7, (t) => 0.55 * exp(t, 26)); }],
  crowd: ['Crowd', 3.5, (o) => { const z = rnd(67), v = Array.from({ length: 9 }, () => [300 + Math.abs(z()) * 1100, 0.6 + Math.abs(z()) * 2.2, z() * 6]); v.forEach(([f, s, ph], i) => band(o, 71 + i * 3, (t) => f * (1 + 0.16 * Math.sin(t * s * 3 + ph)), 0.22, (t) => (0.45 + 0.4 * Math.sin(t * s * 5 + ph)) * Math.min(1, t * 1.6) * Math.min(1, (3.5 - t) * 1.2))); }],
};
const made = new Map(); export function effectSamples(k) { if (!made.has(k)) made.set(k, make(EFFECTS[k][1], EFFECTS[k][2])); return made.get(k); }
/** several channels as one .wav file */
export function wavOf(L, rate = R) { const n = L[0].length, c = L.length, b = new ArrayBuffer(44 + n * c * 2), v = new DataView(b), w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2 * c, true); v.setUint16(32, 2 * c, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * c * 2, true); const o = new Int16Array(b, 44); for (let k = 0; k < c; k++) for (let i = 0, d = L[k]; i < n; i++) o[i * c + k] = Math.max(-1, Math.min(1, d[i])) * 32767; return new Blob([b], { type: 'audio/wav' }); }
/** one channel of samples as a .wav file */
export function wav(o, rate = R) { const b = new ArrayBuffer(44 + o.length * 2), v = new DataView(b), w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + o.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, o.length * 2, true); for (let i = 0; i < o.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, o[i])) * 32767, true); return new Blob([b], { type: 'audio/wav' }); }
export const effectFile = (k) => wav(effectSamples(k));
let one = null; /** hear one effect */
export function tryEffect(k) { try { one = one || new (window.AudioContext || window.webkitAudioContext)(); one.resume(); const o = effectSamples(k), b = one.createBuffer(1, o.length, R), s = one.createBufferSource(), g = one.createGain(); b.copyToChannel(o, 0); g.gain.value = 0.6; s.buffer = b; s.connect(g).connect(one.destination); s.start(); } catch { /* no sound on this device */ } }
export const sceneOfSound = (P, s) => { const a = starts(P); for (let i = P.scenes.length - 1; i >= 0; i--) if (s.at >= a[i] - 1e-4) return i; return 0; };
export { r3 };
