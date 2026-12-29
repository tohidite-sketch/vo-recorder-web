// Reads the pictures of a video one after another while the finished video is made, instead of jumping the video to every frame.
// A jump makes the iPad decode a 4K video again from its last key picture, for every single frame. Reading on decodes each picture once.
// If anything goes wrong the editor falls back to jumping, as before.
import { demux, read } from './proxy.js';
const EPS = 50; /* µs */
/** the newest picture shown at time s, as an index into the list sorted by time */
const before = (T, s, e = EPS) => { let lo = 0, hi = T.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (T[m] <= s + e) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
export class Roll {
  /** null when this video cannot be read this way here */
  static async open(a) {
    if (typeof VideoDecoder === 'undefined' || !a.blob) return null;
    const D = await (a.dmx || (a.dmx = demux(a.blob))), V = D.v; if (!V || !V.samples.length || V.rot) return null;
    const base = { codec: V.codec, codedWidth: V.w, codedHeight: V.h, ...(V.desc ? { description: V.desc } : {}), optimizeForLatency: false }; let cfg = null;
    for (const hw of ['prefer-hardware', null]) { const q = hw ? { ...base, hardwareAcceleration: hw } : base; try { if ((await VideoDecoder.isConfigSupported(q)).supported) { cfg = q; break; } } catch {} }
    return cfg ? new Roll(a, V, cfg) : null;
  }
  constructor(a, V, cfg) {
    this.a = a; this.V = V; this.cfg = cfg; const u = 1e6 / V.ts, S = V.samples; this.S = S;
    this.pts = S.map((s) => Math.round((s.cts - V.shift) * u)); this.order = S.map((_, i) => i).sort((x, y) => this.pts[x] - this.pts[y]); this.T = this.order.map((i) => this.pts[i]);
    this.keys = []; S.forEach((s, i) => s.key && this.keys.push(i)); if (!this.keys.length || this.keys[0] !== 0) this.keys.unshift(0);
    const k = Math.min(1, 4096 / Math.max(V.w, V.h)); this.c = document.createElement('canvas'); this.c.width = Math.max(2, Math.round(V.w * k)); this.c.height = Math.max(2, Math.round(V.h * k));
    /* it stands in for the video element, so it answers the same questions */ Object.assign(this.c, { videoWidth: this.c.width, videoHeight: this.c.height, readyState: 4, seeking: false, paused: true });
    this.dec = null; this.fed = 0; this.flushed = false; this.want = -1; this.best = null; this.ahead = []; this.shown = null; this.look = 6; this.bad = null; this.wake = null;
  }
  start(from) {
    this.drop(); if (this.dec && this.dec.state !== 'closed') this.dec.close();
    this.dec = new VideoDecoder({ output: (f) => this.got(f), error: (e) => { this.bad = e; this.poke(); } }); this.dec.configure(this.cfg); this.fed = from; this.flushed = false;
  }
  got(f) { if (this.want >= 0 && f.timestamp <= this.want + EPS) { if (this.best) this.best.close(); this.best = f; } else this.ahead.push(f); this.poke(); }
  poke() { const w = this.wake; this.wake = null; if (w) w(); }
  drop() { if (this.best) this.best.close(); this.best = null; for (const f of this.ahead) f.close(); this.ahead.length = 0; }
  async feed(n) { const L = this.S.slice(this.fed, this.fed + n), d = await read(this.a.blob, L), u = 1e6 / this.V.ts; L.forEach((s, q) => this.dec.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: this.pts[this.fed + q], duration: Math.round(s.dur * u), data: d[q] }))); this.fed += L.length; }
  /** put the picture of time s (seconds) on the canvas */
  async at(s) {
    if (this.bad) throw this.bad; const j = before(this.T, Math.round(s * 1e6)), target = this.order[j], tp = this.T[j]; if (this.shown === tp) return this.c;
    let kj = before(this.keys, target, 0); while (kj > 0 && this.pts[this.keys[kj]] > tp) kj--; const ks = this.keys[kj]; /* the last key picture at or before it, in the order the file is read */
    const behind = this.shown != null && tp < this.shown;
    const kept = this.ahead.some((f) => Math.abs(f.timestamp - tp) <= EPS); if (!this.dec || (this.flushed && !kept) || behind || ks > this.fed + 12) this.start(ks); /* a key picture just ahead is simply read on to */
    this.want = tp; /* pictures already decoded */ while (this.ahead.length && this.ahead[0].timestamp <= tp + EPS) { if (this.best) this.best.close(); this.best = this.ahead.shift(); }
    const t0 = performance.now(); let idle = 0;
    while (!(this.best && Math.abs(this.best.timestamp - tp) <= EPS) && !(this.best && this.ahead.length)) {
      if (this.bad) throw this.bad; if (performance.now() - t0 > 4000) throw new Error('reading the video took too long');
      if (this.fed < this.S.length && (this.fed <= target + this.look || idle > 2) && this.dec.decodeQueueSize < 16 && this.ahead.length < 4) { /* pictures decoded ahead are held in memory, so only a few */ await this.feed(Math.min(8, this.S.length - this.fed)); if (idle > 2) { this.look = Math.min(40, this.look + 4); idle = 0; } continue; }
      if (this.fed >= this.S.length && !this.flushed && this.dec.decodeQueueSize === 0 && idle > 1) { this.flushed = true; await this.dec.flush().catch((e) => (this.bad = e)); continue; }
      if (this.flushed && idle > 2) break;
      const got = await new Promise((r) => { this.wake = () => r(true); setTimeout(() => r(false), 30); }); this.wake = null; idle = got ? 0 : idle + 1;
    }
    const f = this.best; if (!f) throw new Error('this picture of the video could not be read'); this.best = null;
    const g = this.c.getContext('2d'); g.drawImage(f, 0, 0, this.c.width, this.c.height); this.shown = tp; f.close(); return this.c;
  }
  close() { this.drop(); if (this.dec && this.dec.state !== 'closed') try { this.dec.close(); } catch {} this.dec = null; this.c.width = this.c.height = 2; this.shown = null; }
}
