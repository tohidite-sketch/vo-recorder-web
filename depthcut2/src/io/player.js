// The sound of the editor while it plays: one player for everything. The videos themselves are silent, so two of them never fight over the loudspeaker.
import { needsOf, planSounds, stretched, overlaps, LIMUP, autoPlan, underVoice, placeAuto, spoken } from './sound.js';
import { clip } from './sfxpack.js';
import { demux, read } from './proxy.js';
import { plainConfig } from './aac.js';
const AHEAD = 7, STEP = 5, JOIN = 0.006, LONG = 75, SEG = 10;
/* ---- a stretch of the sound of a long video, without unpacking the whole of it ---- */
const maps = new WeakMap(), segs = new Map();
async function mapOf(a) {
  if (maps.has(a)) return maps.get(a); const p = (async () => {
    const D = await demux(a.blob), A = D.a; if (!A || !A.samples.length) return { none: true }; if (!/^mp4a/i.test(A.codec) || !A.desc) return null; const d = plainConfig(A.desc), ot = d[0] >> 3, sf = ((d[0] & 7) << 1) | (d[1] >> 7), ch = (d[1] >> 3) & 15; if (ot !== 2 || sf > 12 || ch < 1 || ch > 2) return null; return { A, skip: (A.shift || 0) / A.ts, sf, ch, sr: [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350][sf] };
  })().catch(() => null); maps.set(a, p); return p;
}
/** ten seconds and a little: { buf, t0: the second of the file at its start } */
async function segOf(media, a, m, n) {
  const key = a.name + '|' + a.blob.size + '|' + n; let s = segs.get(key); if (s) { segs.delete(key); segs.set(key, s); return s; }
  s = (async () => { const per = 1024 / m.sr, S = m.A.samples, i0 = Math.max(0, Math.floor((n * SEG + m.skip) / per) - 4), i1 = Math.min(S.length, Math.ceil(((n + 1) * SEG + 0.2 + m.skip) / per) + 4), L = S.slice(i0, i1); if (!L.length) return null; const D = await read(a.blob, L), size = D.reduce((t, d) => t + d.length + 7, 0), u = new Uint8Array(size); let p = 0; for (const d of D) { const len = d.length + 7; u.set([0xff, 0xf1, (1 << 6) | (m.sf << 2) | (m.ch >> 2), ((m.ch & 3) << 6) | (len >> 11), (len >> 3) & 255, ((len & 7) << 5) | 0x1f, 0xfc], p); u.set(d, p + 7); p += len; } const buf = await media.clock().decodeAudioData(u.buffer), cut = L.length * per - buf.duration; /* some decoders leave out the first moment */ return { buf, t0: i0 * per - m.skip + (cut > 0.005 && cut < 0.12 ? cut : 0) }; })();
  segs.set(key, s); while (segs.size > 14) segs.delete(segs.keys().next().value); s.catch(() => segs.delete(key)); return s;
}
/** len seconds of a file from off on, as { buf, at: where in buf it begins } */
async function piece(media, name, off, len) {
  const a = media.get(name); if (!a) return null; if (!a.buf && a.kind === 'video' && a.dur > LONG && a.blob) {
    const m = await mapOf(a); if (m && m.none) throw Object.assign(new Error('no sound'), { none: true }); if (m) { const n0 = Math.floor(off / SEG), n1 = Math.floor((off + len - 1e-4) / SEG); if (n0 === n1) { const s = await segOf(media, a, m, n0); return s && { buf: s.buf, at: off - s.t0 }; }
      const ac = media.clock(), R = ac.sampleRate, L = await Promise.all(Array.from({ length: n1 - n0 + 1 }, (_, i) => segOf(media, a, m, n0 + i))), ch = Math.max(1, ...L.filter(Boolean).map((s) => s.buf.numberOfChannels)), out = ac.createBuffer(ch, Math.max(1, Math.ceil(len * R)), R); L.forEach((s, i) => { if (!s) return; const from = Math.max(off, (n0 + i) * SEG), to = Math.min(off + len, (n0 + i + 1) * SEG); for (let c = 0; c < ch; c++) { const d = s.buf.getChannelData(Math.min(c, s.buf.numberOfChannels - 1)), x = Math.max(0, Math.round((from - s.t0) * R)), y = Math.min(d.length, Math.round((to - s.t0) * R)); if (y > x) out.copyToChannel(d.subarray(x, y), c, Math.round((from - off) * R)); } }); return { buf: out, at: 0 }; } }
  return { buf: await media.decode(name), at: off };
}
/** gets ready what is heard first, so that playing starts at once. Gives back the names of videos whose sound cannot be read here */
export async function player(ac, out, P, media, t0) {
  const need = needsOf(P, media), J = need.map((x) => ({ x, done: Math.max(x.at, t0), next: null })), lost = new Set(), nodes = new Set(); const auto = autoPlan(P).filter((q) => q.at + q.d > t0 + 0.02); let nextA = 0, lvA = null; if (auto.length) { spoken(P, media).then((k) => { lvA = underVoice(k); }); const soon = auto.filter((q) => q.at < t0 + 1.2); await Promise.all(soon.map((q) => clip(ac, q.c).catch(() => null))); } let c0 = 0, on = false, busy = false; const bus = ac.createGain(); if (overlaps(need) || (auto.length > 0 || (P.sounds || []).some((s) => !s.off))) { const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12; bus.connect(lim); if ((auto.length > 0 || (P.sounds || []).some((s) => !s.off))) lim.connect(out); else { const q = ac.createGain(); q.gain.value = LIMUP; lim.connect(q).connect(out); } } else bus.connect(out);
  const load = async (j) => { const { x } = j, a = j.done, e = Math.min(x.end, a + STEP), r = x.r, len = e - a; if (len < 0.004) return null; const off = x.off + (a - x.at) * r, extra = e < x.end - 0.004 ? JOIN : 0; let q = await piece(media, x.n, off, (len + extra) * r); if (!q) return null; if (q.at >= q.buf.duration) return { over: true }; if (Math.abs(r - 1) > 1e-3) q = { buf: stretched(ac, q.buf, q.at, (len + extra) * r, r), at: 0 }; return { ...q, a, e, len: Math.min(len + extra, q.buf.duration - q.at), extra }; };
  const put = (j, q) => {
    const { x } = j, w0 = c0 + q.a - t0, late = Math.max(0, ac.currentTime + 0.004 - w0), w = w0 + late, len = q.len - late; if (len < 0.01) return; const s = ac.createBufferSource(), g = ac.createGain(), N = Math.max(2, Math.ceil(len / 0.02) + 1), c = new Float32Array(N), first = q.a <= x.at + 1e-3 || q.a <= t0 + 1e-3; for (let i = 0; i < N; i++) { const t = q.a + late + (len * i) / (N - 1); c[i] = x.vol * (x.env ? x.env(Math.min(t, x.end - 1e-4)) : 1); }
    /* the pieces lie over each other for a moment, so that the joint is not heard */ const f = ac.createGain(); f.gain.setValueAtTime(first && !late ? 1 : 0, w); if (!(first && !late)) f.gain.linearRampToValueAtTime(1, w + JOIN); if (q.extra && len > JOIN * 3) { f.gain.setValueAtTime(1, w + len - JOIN); f.gain.linearRampToValueAtTime(0, w + len); } g.gain.setValueCurveAtTime(c, w, len); s.buffer = q.buf; s.connect(g).connect(f).connect(bus); s.start(w, q.at + late, len); nodes.add(s); s.onended = () => nodes.delete(s);
  };
  const feedA = async (t) => { while (on !== null && nextA < auto.length && auto[nextA].at < t + 3.5) { const q = auto[nextA++]; if (q.at + q.d < t) continue; placeAuto(ac, bus, q, t0, 1e6, c0, (x) => (lvA ? lvA(x) : 1)).then((L) => { for (const n of L) { if (on === null) { try { n.stop(); } catch { /* over */ } continue; } nodes.add(n); n.onended = () => nodes.delete(n); } }); } };
  const feed = async (t) => { if (busy) return; busy = true; try { for (const j of J) { while (on !== null && !lost.has(j.x.n) && j.done < Math.min(j.x.end, t + AHEAD) && j.x.at < t + AHEAD) { let q; try { q = await (j.next || load(j)); } catch (e) { if (!(e && e.none)) lost.add(j.x.n); j.done = 1e9; break; } j.next = null; if (on === null) return; if (!q || q.over) { j.done = 1e9; break; } put(j, q); j.done = q.e; } } } finally { busy = false; } };
  const first = J.filter((j) => j.x.at < t0 + 0.6 && j.x.end > t0); await Promise.all(first.map(async (j) => { try { const q = await load(j); j.next = Promise.resolve(q); } catch (e) { if (!(e && e.none)) lost.add(j.x.n); j.done = 1e9; } }));
  let other = []; return {
    lost, /** begins: the clock c shows the moment t0 */ async start(c) { c0 = c; on = true; feedA(t0); for (const j of first) if (j.next && j.done < 1e8) { const q = await j.next; j.next = null; if (!q || q.over) j.done = 1e9; else { put(j, q); j.done = q.e; } } other = await planSounds(ac, bus, P, media, t0, 1e6, c0); if (on === null) for (const n of other) try { n.stop(); } catch { /* over */ } feed(t0); },
    tick: (t) => { if (on) feedA(t); return feed(t); }, stop() { on = null; for (const n of [...nodes, ...other]) try { n.stop(); } catch { /* already over */ } nodes.clear(); try { bus.disconnect(); } catch { /* gone */ } },
  };
}
