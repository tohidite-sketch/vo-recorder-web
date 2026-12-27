// Marks: underline, circle, arrow, tick … drawn as with a real pen. A mark is one or more strokes, one after another; the ink has pressure, darker edges, streaks and a dry end.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (v == null || !isFinite(+v) ? d : +v), r1 = (v) => Math.round(v * 10) / 10, TAU = Math.PI * 2;
export const MKN = { line: 'Pen underline', line2: 'Pen double underline', wave: 'Pen wavy line', circle: 'Pen circle', circle2: 'Pen double circle', box: 'Pen box', brack: 'Pen brackets', arrow: 'Pen arrow', curve: 'Pen curved arrow', tick: 'Pen tick', cross: 'Pen cross', star: 'Pen star', rays: 'Pen attention lines', excl: 'Pen exclamation mark', strike: 'Pen strike-through', scrub: 'Pen scribble out', free: 'Free pen', hl: 'Highlighter' };
export const INKS = { marker: 'Marker', brush: 'Brush', pen: 'Ballpoint', chalk: 'Chalk' };
const HEAD = { arrow: 1, curve: 1 };
/* ---- the shapes, as a hand would draw them. Half a width of 240 ---- */
const arcs = (a, b, rx, ry, n, grow = 0, cx = 0, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n, r = 1 + (grow * i) / n; return [r1(cx + Math.cos(t) * rx * r), r1(cy + Math.sin(t) * ry * r)]; });
/** straight lines from corner to corner, a little bent, with tight corners */
const edges = (P, bow = 2) => { const o = []; P.forEach((p, i) => { if (!i) return void o.push(p); const a = P[i - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, nx = -(p[1] - a[1]) / L, ny = (p[0] - a[0]) / L, s = i % 2 ? 1 : -1; for (const f of [0.03, 0.3, 0.7, 0.97, 1]) { const b = Math.sin(f * Math.PI) * bow * s; o.push([r1(a[0] + (p[0] - a[0]) * f + nx * b), r1(a[1] + (p[1] - a[1]) * f + ny * b)]); } }); return o; };
const SHAPES = {
  line: () => [[[-240, 5], [-150, -1], [-40, -3], [90, -1], [240, -7]]],
  line2: () => [[[-240, -10], [-100, -15], [60, -14], [236, -20]], [[-196, 14], [-60, 9], [80, 9], [204, 3]]],
  wave: () => [Array.from({ length: 41 }, (_, i) => [r1(-240 + i * 12), r1(Math.sin(i * 0.785) * 11 * (0.9 + 0.2 * Math.sin(i * 1.7)) - i * 0.12)])],
  circle: () => [arcs(-2.25, 4.45, 226, 106, 34, 0.075, 0, 2)],
  circle2: () => [arcs(-2.3, 10.4, 222, 102, 62, 0.085, 0, 0).map(([x, y], i) => [r1(x + Math.sin(i * 0.16) * 5), r1(y - Math.cos(i * 0.12) * 5)])],
  box: () => [edges([[-214, -108], [218, -114], [214, 110], [-220, 106], [-217, -122]], 3)],
  brack: () => [edges([[-170, -112], [-226, -110], [-228, 110], [-168, 113]], 2), edges([[170, -113], [228, -111], [226, 111], [168, 112]], -2)],
  arrow: () => [[[-226, 80], [-130, 22], [0, -22], [120, -48], [212, -62]]],
  curve: () => [[[-200, 96], [-216, 10], [-150, -72], [-30, -96], [86, -62], [160, 6], [184, 74]]],
  tick: () => [edges([[-104, 2], [-34, 82], [116, -96]], 5)],
  cross: () => [[[-92, -90], [-20, -14], [96, 94]], [[90, -96], [10, -6], [-94, 90]]],
  star: () => [edges([0, 2, 4, 1, 3, 5].map((k) => { const t = -Math.PI / 2 + (k * TAU) / 5, r = k === 5 ? 128 : 120; return [r1(Math.cos(t) * r), r1(Math.sin(t) * r + 8)]; }), 2)],
  rays: () => [[[-96, 26], [-126, -30]], [[-22, 6], [-26, -76]], [[56, 14], [92, -58]], [[112, 58], [174, 30]]].map((s) => [s[0], [(s[0][0] + s[1][0]) / 2 + 2, (s[0][1] + s[1][1]) / 2], s[1]]),
  excl: () => [[[6, -118], [2, -40], [-4, 40]], [[-8, 92], [-3, 96], [-7, 100], [-10, 95]]],
  strike: () => [[[-240, 14], [-90, 4], [80, -4], [240, -15]]],
  scrub: () => [Array.from({ length: 19 }, (_, i) => [r1(-226 + i * 25), r1((i % 2 ? 44 : -44) * (0.86 + 0.2 * Math.sin(i * 2.3)))])],
  free: () => [[[-200, 0], [-100, -60], [0, 40], [100, -50], [200, 0]]],
  hl: () => [[[-240, 3], [0, -1], [240, -4]]],
};
/** the strokes of a kind, for half a width hw when given */
export function marksOf(kind, hw) { const S = (SHAPES[kind] || SHAPES.line)(); if (!hw) return S; const w = Math.max(...S.flat().map((p) => Math.abs(p[0]))), k = hw / w; return S.map((s) => s.map(([x, y]) => [r1(x * k), r1(y * k)])); }
const way = (P) => (Array.isArray(P) ? P.filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [+p[0] || 0, +p[1] || 0]) : []);
export function cleanMk(m) {
  m = m && typeof m === 'object' ? m : {}; const kind = MKN[m.kind] ? m.kind : 'line', hl = kind === 'hl', o = { kind, pts: Array.isArray(m.pts) ? way(m.pts) : [[-100, 0], [100, 0]], color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : hl ? '#ffd21f' : '#2b5fd9', w: clamp(num(m.w, hl ? 30 : 8), 1, 200), rough: clamp(num(m.rough, hl ? 2 : 3.5), 0, 10), boil: m.boil !== false, hz: clamp(num(m.hz, 4), 0.5, 24), din: clamp(num(m.din, 0.6), 0.05, 20), off: !!m.off, offAt: Math.max(0, num(m.offAt, 2)), offD: clamp(num(m.offD, 0.4), 0.05, 10), steady: m.steady == null ? hl : !!m.steady, ink: INKS[m.ink] ? m.ink : 'marker' };
  const more = Array.isArray(m.more) ? m.more.map(way).filter((s) => s.length > 1) : []; if (more.length) o.more = more; return o;
}
/* ---- the ways of the strokes ---- */
const smooth = (P) => { if (P.length < 3) return P; const o = [], n = P.length, g = (i) => P[clamp(i, 0, n - 1)]; for (let i = 0; i < n - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let s = 0; s < 6; s++) { const t = s / 6, t2 = t * t, t3 = t2 * t, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); o.push([f(0), f(1)]); } } o.push(P[n - 1]); return o; };
const evenly = (P, step) => { const o = [[P[0][0], P[0][1], 0]]; let L = 0, next = step; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-6) continue; while (next <= L + d) { const u = (next - L) / d; o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, next]); next += step; } L += d; } const e = P[P.length - 1]; if (L - o[o.length - 1][2] > step * 0.2 || o.length < 2) o.push([e[0], e[1], Math.max(L, 0.01)]); return o; };
const ways = new Map();
function geo(m) {
  const key = m.kind + '|' + m.w + '|' + JSON.stringify([m.pts, m.more]); let r = ways.get(key); if (r) return r; const step = clamp(m.w * 0.22, 1.2, 5), S = [m.pts, ...(m.more || [])].filter((s) => s.length > 1).map((s) => evenly(smooth(s), step));
  if (HEAD[m.kind] && S.length) { const s = S[0], e = s[s.length - 1], n = Math.max(1, Math.round((m.w * 2.4) / step)), b = s[Math.max(0, s.length - 1 - n)], a = Math.atan2(e[1] - b[1], e[0] - b[0]), l = Math.max(30, m.w * 4.8), at = (d, q) => [e[0] - Math.cos(a + d) * l * q, e[1] - Math.sin(a + d) * l * q]; S.push(evenly(smooth([at(0.56, 1), at(0.5, 0.55), at(0.3, 0.06), [e[0] + Math.cos(a) * m.w * 0.2, e[1] + Math.sin(a) * m.w * 0.2], at(-0.3, 0.06), at(-0.46, 0.5), at(-0.5, 0.94)]), step)); }
  let L = 0; const T = S.map((s) => { const l = s[s.length - 1][2], a = L; L += l + Math.max(14, l * 0.12); return [a, l]; }); L = T.length ? T[T.length - 1][0] + T[T.length - 1][1] : 1; r = { S, T, L }; ways.set(key, r); if (ways.size > 80) ways.delete(ways.keys().next().value); return r;
}
/* ---- the ink ---- */
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (rnd(i + s * 57.3) * (1 - u) + rnd(i + 1 + s * 57.3) * u) * 2 - 1; };
const dark = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return `rgb(${c.map((v) => Math.round(k > 0 ? v * (1 - k) : v + (255 - v) * -k)).join(',')})`; };
let grit = null; const chalky = () => { if (grit) return grit; const c = (grit = document.createElement('canvas')); c.width = c.height = 192; const g = c.getContext('2d'), d = g.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * 0.37 + 3); d.data[i + 3] = v < 0.3 ? 240 : v < 0.46 ? 130 : 0; } g.putImageData(d, 0, 0); return c; };
/** one stroke, from the length s0 to s1 */
function lay(z, S, s0, s1, m, seed, still) {
  const L = S[S.length - 1][2], w = m.w, hl = m.kind === 'hl', ink = hl ? 'hl' : m.ink, rough = m.rough, A = [], B = [], C = []; let i0 = 0, i1 = 0; for (let i = 0; i < S.length; i++) { if (S[i][2] <= s0) i0 = i; if (S[i][2] <= s1) i1 = i; } if (i1 <= i0) i1 = Math.min(S.length - 1, i0 + 1);
  const press = (s) => { const n = wave(s / (w * 5), still); if (ink === 'brush') return clamp(0.5 + s / (w * 3.5), 0, 1) * (0.86 + 0.26 * n) * (0.1 + 0.9 * Math.pow(clamp((L - s) / Math.min(L * 0.45, w * 7), 0, 1), 0.75)); if (ink === 'pen') return 0.62 + 0.1 * n; if (ink === 'chalk') return 0.98 + 0.12 * n; if (ink === 'hl') return 1 + 0.035 * n; return (1 + 0.12 * n) * (0.78 + 0.22 * clamp((L - s) / (w * 2), 0, 1)) * (1 + 0.04 * Math.max(0, 1 - s / (2 * w))); };
  const slant = hl ? w * 0.16 : 0, fine = rough * (ink === 'chalk' ? 0.16 : ink === 'hl' ? 0.05 : ink === 'pen' ? 0.03 : 0.07), hand = rough * (hl ? 0.18 : 0.3);
  for (let i = i0; i <= i1; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], p = S[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / d, ty = (b[1] - a[1]) / d, nx = -ty, ny = tx, h = Math.max(0.3, (w / 2) * press(p[2])), o = hand * wave(p[2] / (w * 3 + 18), seed + 5), l = h + (rnd(seed * 17 + i) - 0.5) * 2 * fine + rough * 0.05 * wave(p[2] / (w * 0.7), seed + 9), r = h + (rnd(seed * 31 + i + 0.5) - 0.5) * 2 * fine + rough * 0.05 * wave(p[2] / (w * 0.7), seed + 13), x = p[0] + nx * o, y = p[1] + ny * o; C.push([x, y, nx, ny, h, p[2]]); A.push([x + nx * l + tx * slant, y + ny * l + ty * slant]); B.push([x - nx * r - tx * slant, y - ny * r - ty * slant]); }
  const line = (P, on) => P.forEach((p, i) => (i || on ? z.lineTo(p[0], p[1]) : z.moveTo(p[0], p[1]))), body = () => { z.beginPath(); line(A); line([...B].reverse(), true); z.closePath(); }, a = C[0], e = C[C.length - 1], n = C.length;
  z.globalCompositeOperation = 'source-over'; z.fillStyle = m.color; body(); z.fill(); if (!hl) { z.beginPath(); z.arc(a[0], a[1], a[4] * 0.99, 0, TAU); z.arc(e[0], e[1], e[4] * 0.99, 0, TAU); z.fill(); }
  const off = (k, f = 1) => C.map((c) => [c[0] + c[2] * c[4] * k * f, c[1] + c[3] * c[4] * k * f]);
  /* a path along the stroke that comes and goes */ const streak = (k, sd, gate, from = 0) => { const P = off(k); let on = false; z.beginPath(); for (let i = 0; i < n; i++) { const s = C[i][5], g = wave(s / (w * 2.4), sd) * 0.5 + 0.5 > gate && s >= from; if (g) { if (on) z.lineTo(P[i][0], P[i][1]); else z.moveTo(P[i][0], P[i][1]); } on = g; } z.stroke(); };
  z.lineCap = 'round'; z.lineJoin = 'round';
  if (ink === 'marker' || ink === 'hl') { z.globalCompositeOperation = 'source-atop'; const E = hl ? 0.3 : 0.42; z.strokeStyle = dark(m.color, hl ? 0.2 : 0.4); z.lineWidth = Math.max(0.8, w * 0.13); z.globalAlpha = E; z.beginPath(); line(A); z.stroke(); z.beginPath(); line(B); z.stroke(); z.strokeStyle = dark(m.color, -0.55); z.lineWidth = Math.max(0.6, w * 0.07); for (let j = 0; j < 4; j++) { z.globalAlpha = 0.16 + 0.12 * rnd(still + j); streak(-0.6 + j * 0.4 + (rnd(still * 3 + j) - 0.5) * 0.2, still + j * 7, 0.45); } z.globalAlpha = 1; for (const [c, q] of [[a, 0.2], [e, 0.14]]) { const R = w * 1.3, g = z.createRadialGradient(c[0], c[1], 0, c[0], c[1], R); g.addColorStop(0, dark(m.color, 0.35).replace('rgb', 'rgba').replace(')', `,${q})`)); g.addColorStop(1, 'rgba(0,0,0,0)'); if (hl) continue; z.fillStyle = g; z.fillRect(c[0] - R, c[1] - R, 2 * R, 2 * R); } }
  if (ink === 'brush') { z.globalCompositeOperation = 'destination-out'; const k = clamp(Math.round(w / 1.6), 4, 16); for (let j = 0; j < k; j++) { const q = -0.94 + (1.88 * j) / (k - 1); z.lineWidth = Math.max(0.5, w * (0.03 + 0.05 * rnd(still + j * 3))); z.globalAlpha = 0.75; streak(q, still + j * 11, 0.62 - 0.3 * Math.abs(q), L * (0.42 + 0.35 * rnd(still * 5 + j))); z.globalAlpha = 0.35; streak(q, still + j * 13 + 4, 0.8, L * 0.12); } }
  if (ink === 'pen') { z.globalCompositeOperation = 'source-atop'; z.strokeStyle = dark(m.color, -0.5); z.lineWidth = Math.max(0.5, w * 0.12); z.globalAlpha = 0.5; streak(0.15, still + 2, 0.55); z.globalAlpha = 0.3; streak(-0.35, still + 8, 0.6); }
  if (ink === 'chalk') { z.globalCompositeOperation = 'destination-out'; const f = z.createPattern(chalky(), 'repeat'), k = clamp(w / 8, 0.8, 2.6); try { f.setTransform(new DOMMatrix().translate(rnd(still) * 190, rnd(still + 1) * 190).scale(k)); } catch { /* the grain stays small */ } z.fillStyle = f; z.globalAlpha = 0.8; const X = C.map((c) => c[0]), Y = C.map((c) => c[1]), x0 = Math.min(...X) - w, y0 = Math.min(...Y) - w; z.fillRect(x0, y0, Math.max(...X) - x0 + w, Math.max(...Y) - y0 + w); }
  z.globalAlpha = 1; z.globalCompositeOperation = 'source-over';
}
/* ---- the whole mark. When it stands still it is drawn once and kept ---- */
const kept = new Map(); let keptPx = 0, work = null, one = null; const hash = (s) => { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 997; }, ease = (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
export function mkHalf(el) { const m = el.mk; if (!m) return [40, 40]; let x = 1, y = 1; for (const s of geo(m).S.length ? [m.pts, ...(m.more || [])] : [m.pts]) for (const p of s) { x = Math.max(x, Math.abs(p[0])); y = Math.max(y, Math.abs(p[1])); } const pad = m.w * 0.7 + (HEAD[m.kind] ? Math.max(18, m.w * 2.8) : 2); return [x + pad, y + pad]; }
export function drawMarkup(q, el, tt, live) {
  const m = el.mk.ink ? el.mk : { ...el.mk, ink: 'marker' }, G = geo(m); if (!G.S.length) return; const at = el.start + tt; let on = live ? 1 : clamp(tt / m.din, 0, 1); on = m.steady ? on : 0.45 * on + 0.55 * ease(on); let off = 0; if (m.off && !live) off = ease(clamp((tt - m.offAt) / m.offD, 0, 1)); if (on <= 0 || off >= 1) return;
  const still = hash(el.id), step = m.boil && m.rough > 0 ? Math.floor(at * m.hz) : 0, seed = step * 1.31 + still, M = q.getTransform(), k0 = Math.max(Math.hypot(M.a, M.b), Math.hypot(M.c, M.d)) || 1, [hw0, hh0] = mkHalf(el), hw = hw0 + m.w + m.rough * 2, hh = hh0 + m.w + m.rough * 2, k = Math.min(Math.exp(Math.ceil(Math.log(k0) / 0.06) * 0.06), 3600 / (2 * hw), 3600 / (2 * hh)), w = Math.max(2, Math.ceil(2 * hw * k)), h = Math.max(2, Math.ceil(2 * hh * k)), whole = on >= 1 && off <= 0, key = whole ? [el.id, step, k.toFixed(3), m.color, m.w, m.rough, m.ink, m.kind, JSON.stringify([m.pts, m.more])].join('|') : ''; let c = whole && kept.get(key);
  if (!c) {
    c = whole ? document.createElement('canvas') : work || (work = document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const z = c.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, w, h); const s1 = on * G.L, s0 = off * G.L, put = (x) => x.setTransform(k, 0, 0, k, w / 2, h / 2), many = G.S.length > 1; let t = z, d = null; if (many) { d = one || (one = document.createElement('canvas')); if (d.width !== w || d.height !== h) { d.width = w; d.height = h; } t = d.getContext('2d'); }
    G.S.forEach((S, i) => { const [a, l] = G.T[i], e = Math.min(l, s1 - a), b = Math.max(0, s0 - a); if (e <= 0 || b >= l) return; if (many) { t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, w, h); } put(t); lay(t, S, b, e, m, seed + i * 3.7, still + i * 5); if (many) z.drawImage(d, 0, 0); });
    if (whole) { kept.set(key, c); keptPx += w * h; for (const [n, x] of kept) { if ((keptPx < 1.6e7 && kept.size < 60) || n === key) break; kept.delete(n); keptPx -= x.width * x.height; } }
  } else { kept.delete(key); kept.set(key, c); }
  q.save(); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, w, h, -w / k / 2, -h / k / 2, w / k, h / k); q.restore();
}
