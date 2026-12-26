// The sound track of a finished video. It is always AAC, because iPads, iPhones and QuickTime play nothing else inside an MP4.
import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
const SR = 48000, RATE = 192000, CFG = { codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: RATE };
/** Safari reads and writes sound with bugs of its own */
export const apple = () => typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);
/** two bytes that say how the sound is packed. Safari 26 hands over a whole block around them (WebKit bug 302253), and a file with that block in it plays silently on an iPad */
export function plainConfig(d) {
  const u = d ? new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d) : new Uint8Array(0); if (u.length >= 2 && u.length <= 64 && u[0] !== 3) return u;
  for (let i = 0; i < u.length - 2; i++) if (u[i] === 5) { let j = i + 1, n = 0; while (j < u.length) { n = (n << 7) | (u[j] & 127); if (!(u[j++] & 128)) break; } if (n >= 2 && n <= 64 && j + n <= u.length && u[j] >> 3 === 2) return u.slice(j, j + n); } return new Uint8Array([0x11, 0x90]);
}
const rest = (ms) => new Promise((r, j) => setTimeout(() => j(new Error('the sound encoder does not answer')), ms));
/** the encoder of the device */
async function device(buf) {
  if (typeof AudioEncoder === 'undefined' || !(await AudioEncoder.isConfigSupported(CFG)).supported) throw new Error('no AAC on this device'); const out = []; let bad = null, conf = null; const ae = new AudioEncoder({ output: (q, m) => { const d = new Uint8Array(q.byteLength); q.copyTo(d); if (m && m.decoderConfig) conf = m.decoderConfig; out.push([d, q.timestamp, q.duration || 21333]); }, error: (e) => (bad = e) });
  ae.configure(CFG); const l = buf.getChannelData(0), r = buf.getChannelData(1), S = 8192; for (let i = 0; i < l.length; i += S) { if (bad) throw bad; const m = Math.min(S, l.length - i), d = new Float32Array(m * 2); d.set(l.subarray(i, i + m), 0); d.set(r.subarray(i, i + m), m); const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round((i / SR) * 1e6), data: d }); ae.encode(ad); ad.close(); }
  await Promise.race([ae.flush(), rest(20000 + (l.length / SR) * 500)]); if (ae.state !== 'closed') ae.close(); if (bad) throw bad; if (out.length < Math.floor(l.length / 1024) * 0.9) throw new Error('a part of the sound was lost'); return { conf: plainConfig(conf && conf.description), out };
}
/** the encoder that comes with the app */
async function own(buf) {
  const { default: make } = await import('../../vendor/aac/aac.mjs'), W = await make(), f = (n, a = 1) => W.cwrap(n, 'number', Array(a).fill('number')), x = f('init_encoder', 3)(2, SR, RATE); if (!x) throw new Error('the sound encoder did not start');
  const N = f('get_encoder_frame_size')(x), e = f('get_encoder_extradata')(x), conf = plainConfig(W.HEAPU8.slice(e, e + 2)), send = f('send_frame', 2), get = f('receive_packet'), data = f('get_encoded_data'), pts = f('get_encoded_pts'), room = f('get_encode_input_ptr', 2), l = buf.getChannelData(0), r = buf.getChannelData(1), F = new Float32Array(N * 2), B = new Uint8Array(F.buffer), out = [];
  const drain = () => { let n; while ((n = get(x)) > 0) { const p = data(x), t = Number(pts(x)); if (t >= 0) out.push([W.HEAPU8.slice(p, p + n), Math.round((t / SR) * 1e6), Math.round((N / SR) * 1e6)]); } if (n < 0) throw new Error('the sound could not be written'); }; let last = performance.now();
  for (let i = 0; i < l.length; i += N) { for (let k = 0; k < N; k++) { F[k * 2] = l[i + k] || 0; F[k * 2 + 1] = r[i + k] || 0; } W.HEAPU8.set(B, room(x, B.length)); if (send(x, BigInt(i)) < 0) throw new Error('the sound could not be written'); drain(); if (performance.now() - last > 40) { await new Promise((q) => setTimeout(q, 0)); last = performance.now(); } }
  W._flush_encoder_start(x); drain(); if (W._close_encoder) W._close_encoder(x); if (!out.length) throw new Error('the sound came out empty'); return { conf, out };
}
/** the sound as finished AAC: { conf, out: [[bytes, start, length], …] in microseconds }, or null when nothing on this device can make it */
export async function encodeSound(buf) { for (const f of apple() ? [own, device] : [device, own]) { try { return await f(buf); } catch (e) { console.info('sound:', e && e.message); } } return null; }
export const soundTrack = { codec: 'aac', sampleRate: SR, numberOfChannels: 2 };
export function addSound(mux, S) { S.out.forEach(([d, t, n], i) => mux.addAudioChunkRaw(d, 'key', t, n, i ? undefined : { decoderConfig: { codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, description: S.conf } })); }
/** only the sound of a video, as a small file that every browser can decode. Safari cannot take it out of the .mov files of an iPhone */
export async function soundOnly(blob) {
  const { demux, read } = await import('./proxy.js'), D = await demux(blob), A = D.a; if (!A || !A.samples.length) throw Object.assign(new Error('no sound in it'), { none: true }); if (!/^mp4a/i.test(A.codec) || !A.desc) throw Object.assign(new Error('its sound is of an unusual kind'), { has: true });
  const target = new ArrayBufferTarget(), mux = new Muxer({ target, audio: { codec: 'aac', numberOfChannels: A.ch, sampleRate: A.sr }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' }), u = 1e6 / A.ts, meta = { decoderConfig: { codec: A.codec, sampleRate: A.sr, numberOfChannels: A.ch, description: plainConfig(A.desc) } };
  for (let i = 0; i < A.samples.length; i += 512) { const L = A.samples.slice(i, i + 512), d = await read(blob, L); L.forEach((s, q) => mux.addAudioChunkRaw(d[q], 'key', Math.round(s.dts * u), Math.round(s.dur * u), i + q ? undefined : meta)); } mux.finalize(); return target.buffer;
}
