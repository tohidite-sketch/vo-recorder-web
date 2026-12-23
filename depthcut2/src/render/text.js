// Text: layout, styling and the 19 word and letter animations.
import { clamp } from '../core/ease.js';
export const TXANIM = { none: 'None', bounce: 'Bounce letters', pop: 'Pop words', slide: 'Slide words', drop: 'Drop letters', type: 'Typewriter', word: 'Word by word', fadeup: 'Rise by line', wipe: 'Wipe', blur: 'Unblur', track: 'Expand spacing', slam: 'Slam', wave: 'Wave', flicker: 'Neon flicker', glitch: 'Glitch', count: 'Count up', hilite: 'Active word colour', hlword: 'Active word box', karaoke: 'Karaoke', sweep: 'Marker sweep' };
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), o3 = (x) => 1 - Math.pow(1 - x, 3), back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const bounceOut = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const m = document.createElement('canvas').getContext('2d'), cache = new Map();
export const clearText = () => cache.clear();
export const fontOf = (it) => `${it.tx.italic ? 'italic ' : ''}${it.tx.weight} ${it.size}px "${it.tx.font}", "Hanken Grotesk", "Noto Sans Devanagari", sans-serif`;
export function layout(it, tt = 1e9) {
  const x = it.tx, sz = it.size; let txt = String(it.text || ' ');
  if (x.anim === 'count') { const q = o3(clamp(tt / Math.max(0.1, x.adur * 2.4), 0, 1)); txt = txt.replace(/\d[\d,]*/, (s) => { const v = Math.round(+s.replace(/,/g, '') * q); return s.includes(',') ? v.toLocaleString('en-IN') : String(v); }); }
  const font = fontOf(it), key = [font, x.track, x.lh, x.align, x.tcase, x.box ? x.boxPad : 0, x.stroke, txt].join('|'); let L = cache.get(key); if (L) return L; if (cache.size > 300) cache.clear();
  m.font = font; const tr = (x.track * sz) / 100, lines = []; let hi = false, wi = 0, ci = 0;
  for (const raw of txt.split('\n')) {
    let s = ''; const fl = []; for (const c of raw) { if (c === '*') { hi = !hi; continue; } s += c; fl.push(hi); }
    if (x.tcase === 'upper') s = s.toUpperCase(); else if (x.tcase === 'lower') s = s.toLowerCase(); else if (x.tcase === 'title') s = s.replace(/(^|\s)(\S)/g, (a, b, c) => b + c.toUpperCase());
    const cx = /[\u0900-\u0DFF\u0E00-\u0E7F\u0600-\u06FF]/.test(s), cs = cx ? s.match(/\s+|\S+/g) || [] : [...s], ch = []; let pre = '', ps = true, fi = 0;
    cs.forEach((c, i) => { const f0 = fi; fi += c.length; const x0 = m.measureText(pre).width + i * tr; pre += c; const sp = /^\s/.test(c); if (!sp && ps && ch.length) wi++; ps = sp; ch.push({ c, x: x0, w: m.measureText(c).width, hi: !!fl[cx ? f0 : i], wi, sp, ci: sp ? ci : ci++ }); });
    lines.push({ ch, w: cs.length ? m.measureText(cs.join('')).width + (cs.length - 1) * tr : 0 }); if (ch.length) wi++;
  }
  const lh = sz * x.lh, bw = Math.max(1, ...lines.map((l) => l.w)), bh = lines.length * lh, words = {};
  lines.forEach((l, j) => { l.y = -bh / 2 + lh * (j + 0.5); l.x0 = x.align === 'left' ? -bw / 2 : x.align === 'right' ? bw / 2 - l.w : -l.w / 2; l.ch.forEach((c) => { if (c.sp) return; const w = words[c.wi] || (words[c.wi] = { x0: 1e9, x1: -1e9, y: l.y }); w.x0 = Math.min(w.x0, l.x0 + c.x); w.x1 = Math.max(w.x1, l.x0 + c.x + c.w); }); });
  const pad = x.box ? x.boxPad * sz : 0; L = { lines, words, nw: wi, nc: ci, bw, bh, hw: bw / 2 + pad + x.stroke + sz * 0.08, hh: bh / 2 + pad + x.stroke }; cache.set(key, L); return L;
}
export function drawText(g, it, tt) {
  const x = it.tx, L = layout(it, tt), sz = it.size, an = x.anim, ad = Math.max(0.05, x.adur), st = Math.max(0, x.stag), qb = an === 'none' ? 1 : clamp(tt / ad, 0, 1), fr = Math.floor(tt * 30);
  g.save(); g.font = fontOf(it); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const act = an === 'hilite' || an === 'hlword' ? Math.min(L.nw - 1, Math.floor(tt / ad)) : -1, kc = an === 'karaoke' ? (tt / (ad * Math.max(1, L.nw))) * L.nc : -1;
  if (an === 'flicker' && tt < ad) g.globalAlpha *= rnd(fr + 3) > 0.42 ? 1 : 0.12;
  if (an === 'glitch' && tt < ad) g.translate((rnd(fr) - 0.5) * sz * 0.14, (rnd(fr + 7) - 0.5) * sz * 0.05);
  if (an === 'slam') { const q = clamp(tt / ad, 0, 1), k = 2.6 - 1.6 * q * q; g.globalAlpha *= Math.min(1, q * 3); g.scale(k, k); }
  if (an === 'track' || an === 'wave' || an === 'blur') g.globalAlpha *= o3(qb);
  if (an === 'wipe') { g.beginPath(); g.rect(-L.hw - 4, -L.hh - sz, (2 * L.hw + 8) * io(qb), 2 * L.hh + 2 * sz); g.clip(); }
  if (x.box) { const p = x.boxPad * sz, w = L.bw + 2 * p, h = L.bh + 1.6 * p; g.save(); g.globalAlpha *= x.boxA; g.fillStyle = x.boxC; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, x.boxR * h)); g.fill(); g.restore(); }
  if (act >= 0 && an === 'hlword' && L.words[act]) { const w = L.words[act], q = back(clamp((tt - act * ad) / 0.14, 0, 1)); g.save(); g.fillStyle = x.hi; g.translate((w.x0 + w.x1) / 2, w.y); g.scale(0.8 + 0.2 * q, 0.8 + 0.2 * q); const ww = w.x1 - w.x0 + sz * 0.36; g.beginPath(); g.roundRect(-ww / 2, -sz * 0.6, ww, sz * 1.2, sz * 0.18); g.fill(); g.restore(); }
  const anyHi = L.lines.some((l) => l.ch.some((c) => c.hi));
  if (an === 'sweep') for (const k in L.words) { const w = L.words[k], isH = !anyHi || L.lines.some((l) => l.ch.some((c) => c.hi && c.wi == k)); if (!isH) continue; const q = io(clamp((tt - k * st) / ad, 0, 1)); g.fillStyle = x.hi; g.fillRect(w.x0 - sz * 0.08, w.y - sz * 0.02, (w.x1 - w.x0 + sz * 0.16) * q, sz * 0.46); }
  const put = (c, X, Y) => { if (x.ext > 0) { const f = g.fillStyle; g.fillStyle = x.extC; for (let i = Math.ceil(x.ext); i > 0; i -= 1) g.fillText(c, X + i * 0.6, Y + i); g.fillStyle = f; } if (x.stroke > 0) { g.lineWidth = x.stroke * 2; g.strokeStyle = x.strokeC; g.strokeText(c, X, Y); } g.fillText(c, X, Y); };
  L.lines.forEach((l, j) => {
    const plain = !l.ch.some((c) => c.hi) && ['none', 'wipe', 'blur', 'slam', 'flicker', 'glitch', 'count', 'sweep'].includes(an) && !x.track;
    if (plain) { g.fillStyle = it.color; put(l.ch.map((c) => c.c).join(''), l.x0, l.y); return; }
    for (const c of l.ch) {
      if (c.sp) continue; const i = an === 'pop' || an === 'slide' || an === 'word' ? c.wi : an === 'fadeup' ? j : c.ci, q = clamp((tt - i * st * (an === 'pop' || an === 'slide' || an === 'word' ? 2 : an === 'fadeup' ? 2.5 : 1)) / ad, 0, 1);
      let X = l.x0 + c.x, Y = l.y, k = 1, al = 1;
      if (an === 'bounce') { if (q <= 0) continue; k = 1 - Math.cos(q * Math.PI * 2.5) * Math.exp(-4 * q); if (q >= 1) k = 1; } else if (an === 'pop') { if (q <= 0) continue; k = back(q); } else if (an === 'slide') { al = o3(q); Y += (1 - o3(q)) * sz * 0.7; } else if (an === 'drop') { if (q <= 0) continue; Y -= (1 - bounceOut(q)) * sz * 1.6; al = Math.min(1, q * 5); }
      else if (an === 'type') { if (tt < c.ci * Math.max(st, 0.02)) continue; } else if (an === 'word') { if (tt < c.wi * Math.max(st * 3, ad * 0.6)) continue; } else if (an === 'fadeup') { al = o3(q); Y += (1 - o3(q)) * sz * 0.5; } else if (an === 'track') X *= 1 + (1 - o3(qb)) * 0.6; else if (an === 'wave') Y += Math.sin(tt * 5 + c.ci * 0.55) * sz * 0.09;
      g.fillStyle = act >= 0 && an === 'hilite' && c.wi === act ? x.hi : an === 'karaoke' ? (c.ci < kc ? x.hi : it.color) : c.hi && an !== 'sweep' ? x.hi : it.color;
      if (al < 1) { g.save(); g.globalAlpha *= al; } if (k !== 1) { g.save(); g.translate(X + c.w / 2, Y); g.scale(k, k); put(c.c, -c.w / 2, 0); g.restore(); } else put(c.c, X, Y); if (al < 1) g.restore();
    }
  });
  if (an === 'type' && tt < L.nc * Math.max(st, 0.02) + 0.6 && Math.floor(tt * 3) % 2 === 0) { let p = null; for (const l of L.lines) for (const c of l.ch) if (!c.sp && tt >= c.ci * Math.max(st, 0.02)) p = [l.x0 + c.x + c.w, l.y]; if (p) { g.fillStyle = it.color; g.fillRect(p[0] + sz * 0.06, p[1] - sz * 0.42, sz * 0.06, sz * 0.84); } }
  g.restore();
}
