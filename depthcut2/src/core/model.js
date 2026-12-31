// The project model (format 6). Plain JSON, so it saves, undoes and travels between devices as is.
//
// item = { id, type, name, start, end, parent, space, plate, depth, a:{base values}, k:{prop:[keys]}, … }
//   type   image | text | shape | ink | mark | callout | char | group | fx | adj (an effect layer: changes every row under it) | part (particles) | nul (an invisible handle) | light | legacy
//          image also holds videos, animations (.dcanim.html) and 3D models (.glb); m3 is the view of a model, ap the settings of an animation
//   layers effect layers · hl highlights · erase cut-outs · rig pins and moves · pcs pieces of a cut-up clip
//   space  'world' (the scene camera sees it) or 'screen' (fixed on the frame)
//   plate  true for a full-frame picture placed at a depth behind the items
//   depth  0 = the subject plane, + farther, − nearer
import { aim, keepOn, nowOn, settle } from './focus.js';
import { clamp } from './ease.js';
import { valueAt, keyTimes, changeAt, setKey, glideAt } from './keys.js';
import { flowAt, flows } from './flow.js';
import { wayAt, begin as beginWay } from './way.js';
import { inside } from './stretch.js';
import { picsNow } from './pics.js';

export const FORMAT = 6;
export const PROPS = {
  x: { d: 0.5, n: 'Across', g: 'pos', min: -0.5, max: 1.5, step: 0.001, pct: 1 },
  y: { d: 0.5, n: 'Down', g: 'pos', min: -0.5, max: 1.5, step: 0.001, pct: 1 },
  sc: { d: 1, n: 'Scale', g: 'sc', min: 0, max: 4, step: 0.01, pct: 1 },
  rot: { d: 0, n: 'Rotate', g: 'rot', min: -180, max: 180, step: 0.5, u: '°' },
  sx: { d: 1, n: 'Width', g: 'st', min: 0, max: 4, step: 0.01, pct: 1 },
  sy: { d: 1, n: 'Height', g: 'st', min: 0, max: 4, step: 0.01, pct: 1 },
  op: { d: 1, n: 'Opacity', g: 'op', min: 0, max: 1, step: 0.01, pct: 1 },
  dz: { d: 0, n: 'Depth (Z)', g: 'dz', min: -2000, max: 6000, step: 10, u: 'px' },
  rx: { d: 0, n: 'Tilt up', g: 'tilt', min: -180, max: 180, step: 1, u: '°' },
  ry: { d: 0, n: 'Turn', g: 'tilt', min: -180, max: 180, step: 1, u: '°' },
  blur: { d: 0, n: 'Blur', g: 'blur', min: 0, max: 80, step: 0.5, u: 'px' },
  bri: { d: 1, n: 'Brightness', g: 'bri', min: 0, max: 2, step: 0.01, pct: 1 },
};
export const KEYS = Object.keys(PROPS);
export const CAM = {
  x: { d: 0, n: 'Slide', min: -3000, max: 3000, step: 5, u: 'px' },
  y: { d: 0, n: 'Up and down', min: -2000, max: 2000, step: 5, u: 'px' },
  z: { d: 0, n: 'Closer', min: -5, max: 5, step: 0.01 },
  zoom: { d: 50, n: 'Lens', min: 14, max: 200, step: 1, u: 'mm' },
  pan: { d: 0, n: 'Pan', min: -180, max: 180, step: 0.5, u: '°' },
  tilt: { d: 0, n: 'Tilt', min: -180, max: 180, step: 0.5, u: '°' },
  roll: { d: 0, n: 'Roll', min: -180, max: 180, step: 0.5, u: '°' },
  focus: { d: 0, n: 'Focus on depth', min: -1, max: 5, step: 0.01 },
  fstop: { d: 4, n: 'Aperture f/', min: 0.7, max: 22, step: 0.1 },
};
export const CAMK = Object.keys(CAM);

let seq = 0;
export const uid = (p) => p + Date.now().toString(36).slice(-5) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
export const r3 = (v) => Math.round(v * 1000) / 1000;

export const LOOK = () => ({ shadow: 0, glow: 0, glowC: '#f2b705', edge: 0, edgeC: '#ffffff', card: false, bw: false, mblur: false, blend: 'source-over', key: null, wig: 0 });
export const TX = () => ({ font: 'Montserrat', weight: 800, italic: false, track: 0, lh: 1.08, align: 'center', tcase: 'none', fill: 'solid', c2: '#ff8a00', ang: 90, stroke: 0, strokeC: '#000000', shadow: false, shC: '#000000', shB: 14, shX: 0, shY: 6, ext: 0, extC: '#7a5200', extA: 45, box: false, boxC: '#111111', boxPad: 0.35, boxR: 0.25, boxA: 0.92, hi: '#ffd21f', curve: 0, anim: 'none', adur: 0.5, stag: 0.06, rgb: 0, hud: false, acc: false, accC: '#f2b705', bubble: false, glass: false, boxS: 0, boxSC: '#000000', boxL: false, ul: 0, ulC: '#f2b705', ulS: false, hiF: '', hiW: 400, hiI: false, hiZ: 1 });

/** how a scene leaves: a hard cut, until a transition is chosen */
export const cutOut = () => ({ type: 'cut', dur: 0.6, tdir: '', ease: 'inout', str: 0.5, mblur: true, fill: 1, swap: 'hard', zdir: 'in', zio: 'in', soft: 6, edge: 'outline', dir: 'auto', fx: {} });
export function mkScene(o = {}) {
  return Object.assign({ id: uid('s'), name: 'Scene', dur: 4, note: '', bg: '#000000', dof: 0, drift: 0, grade: 'none', choppy: 0, moves: [], flow: true, lead: 0.35, c3: 1, cover: 1, /* its farthest backdrop never ends */ cam: { on: true, dof: false, smooth: true, begin: false, end: 0, a: Object.fromEntries(CAMK.map((q) => [q, CAM[q].d])), k: {} }, blur: 'auto', lights: null, out: cutOut() }, o);
}
/** a moment kept to thousandths, never later than the frame it belongs to, so an item is there from its very first frame */
/** item times are kept to the microsecond, never past the frame they belong to */
export function t3(v) { return Math.floor(v * 1e6 + 0.02) / 1e6; }
/** a start this close to a scene's edge is on the edge (older projects kept milliseconds) */
const NEAR = 2e-3;
/** pulls starts and ends that sit just beside a scene's edge back onto it, so a backdrop never falls into the scene before */
export function snapEdges(P) { const a = starts(P), E = [...a, a.total], tol = Math.min(0.012, 0.45 / P.fps), near = (t) => E.find((x) => Math.abs(x - t) < tol && Math.abs(x - t) > 1e-6); for (const it of P.items) { if (it.caps) continue; const s = near(it.start), e = near(it.end); if (s != null) it.start = t3(s); if (e != null) it.end = t3(e); } return P; }
export function mkItem(type, start, end, o = {}) {
  const it = { id: uid('i'), type, name: '', start: t3(start), end: t3(end), parent: null, space: 'world', plate: false, depth: 0, hidden: false, locked: false, size: 640, color: '#ffffff', in: { k: 'none', d: 0.35 }, out: { k: 'none', d: 0.3 }, look: LOOK(), a: Object.fromEntries(KEYS.map((q) => [q, PROPS[q].d])), k: {} };
  if (type === 'text') { it.text = 'Your title'; it.tx = TX(); it.size = 110; it.space = 'screen'; }
  if (type === 'shape') { it.shape = 'rect'; it.size = 420; it.color = '#f2b705'; }
  if (type === 'nul') { it.size = 120; it.color = '#f2b705'; }
  if (type === 'ink') { it.strokes = []; it.w = 8; it.draw = 0.6; it.space = 'world'; }
  if (type === 'fx' || type === 'callout') it.space = 'screen';
  const a = Object.assign(it.a, o.a), l = Object.assign(it.look, o.look), t = it.tx && Object.assign(it.tx, o.tx);
  Object.assign(it, o, { a, look: l });
  if (t) it.tx = t;
  return it;
}
export function mkProject(o = {}) {
  return Object.assign({ app: 'Depth Cut', format: FORMAT, nz: 1, /* nearer things are in front */ ov2: 1, free: 1, /* backgrounds are ordinary pictures */ /* overlays keep to the order of the rows */ name: 'Untitled', size: [1920, 1080], fps: 30, shutter: 0.5, camBlur: true, scenes: [mkScene({ name: 'Scene 1' })], items: [], markers: [], comments: [], voice: null, main: null, chars: [], styles: [] }, o);
}

/* ---- time ---- */
export function starts(P) { const a = []; let t = 0; for (const s of P.scenes) { a.push(t); t += s.dur; } a.total = t; return a; }
export const total = (P) => P.scenes.reduce((n, s) => n + s.dur, 0);
export function sceneAt(P, t) { let e = 0; for (let i = 0; i < P.scenes.length; i++) { e += P.scenes[i].dur; if (t < e - 1e-6) return i; } return Math.max(0, P.scenes.length - 1); }
/** the scene something is in. What runs through several scenes is in the one that is looked at */
export const homeOf = (P, it) => { const r = clock.any && runOf(P, it); if (!r) return sceneAt(P, it.start + NEAR); const i = clock.side ?? sceneAt(P, clock.t ?? clock.now ?? 0); return Math.max(sceneAt(P, r.start + NEAR), Math.min(sceneAt(P, r.end - 0.02), i)); };
export const frame = (P, t) => Math.round(t * P.fps) / P.fps;

/* ---- values ---- */
export const byId = (P, id) => P.items.find((x) => x.id === id) || null;
/** something that has other things in it: a group, or a thing with a picture or words inside */
/** it lies over the whole picture, so there is nothing to take hold of */
export const wide = (x) => ((x.type === 'fx' || x.type === 'adj') && !(x.ar && x.ar.k)) || (x.type === 'part' && !!x.pt && x.pt.from !== 'point');
export const isBox = (x) => !!x && (x.type === 'group' || !!x.hold);
export const kids = (P, id) => P.items.filter((x) => x.parent === id);
const FADES = { op: 1, bri: 1, blur: 1 };
/** captions: one text item that says another line at every moment. it.caps = { list: [{ a, b, w: [[word, from, to], …] }] }, on the project's clock. Gives the line at time t as a plain text item */
export function capAt(it, t) { const L = it.caps.list; let lo = 0, hi = L.length - 1, l = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (t < L[m].a) hi = m - 1; else if (t >= L[m].b) lo = m + 1; else { l = L[m]; break; } } return l && l.w.length ? { ...it, caps: null, text: l.w.map((w) => w[0]).join(' '), start: l.a, end: l.b, capw: l.w.map((w) => [w[1] - l.a, w[2] - l.a]) } : null; }
/** glide: one flowing move through every keyframe of this item, instead of stopping at each */
export function valuesAt(it, t) { const o = {}, G = it.glide, Y = it.way ? wayAt(it, t) : null; for (const q of KEYS) { if (Y && q in Y) { o[q] = q === 'sc' || q === 'sx' || q === 'sy' ? Math.max(0, Y[q]) : Y[q]; continue; } const tr = it.k[q], d = it.a[q] ?? PROPS[q].d; const fl = !G && tr && flows(tr); let v = G && tr && tr.length > 1 ? glideAt(tr, t, d, G.begin && !FADES[q], G.end && !FADES[q] ? 3 : 0) : fl ? flowAt(tr, t, d) : valueAt(tr, t, d); if (!fl) { o[q] = v; continue; } if (q === 'op') v = clamp(v, 0, 1); else if (q === 'blur' || q === 'sc') v = Math.max(0, v); o[q] = v; } return o; }
/* ---- any other setting that moves: a track named '~' + where the value is, '~look.glow', '~tx.track', '~color' ---- */
export const GEN = '~';
const isGen = (q) => q.charCodeAt(0) === 126;
/** shapes, charts and maps that are stretched are drawn anew at that size, so their lines and corners stay as they are */
export const redrawn = (it) => (it.type === 'shape' && !!it.sh && !it.dr && it.shape !== 'pen' ? 'sh' : it.type === 'chart' ? 'ch' : it.type === 'map' ? 'map' : null);
export const genGet = (it, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), it);
/** writes a value deep inside, in copies of what lies on the way */
function genInto(c, src, path, v) { const P = path.split('.'); let o = c; for (let i = 0; i < P.length - 1; i++) { const k = P[i], was = o[k]; if (was == null || typeof was !== 'object') return; if (was === (src.get(o) || o)[k] || !src.has(was)) { const n = Array.isArray(was) ? [...was] : { ...was }; src.set(n, was); o[k] = n; } o = o[k]; } o[P.at(-1)] = v; }
export const genPut = (it, path, v) => { const P = path.split('.'); let o = it; for (let i = 0; i < P.length - 1; i++) { if (o[P[i]] == null || typeof o[P[i]] !== 'object') return; o = o[P[i]]; } o[P.at(-1)] = v; };
/** the value of one track at time t, the way the item passes through its keyframes */
export function trackAt(it, tr, t, d) { if (!tr || !tr.length) return d; if (typeof tr[0].v !== 'number') return valueAt(tr, t, d); if (it.way) { const q = tr === it.k.sx ? 'sx' : tr === it.k.sy ? 'sy' : null, Y = q && wayAt(it, t); if (Y && q in Y) return Y[q]; } const G = it.glide; return G && tr.length > 1 ? glideAt(tr, t, d, false, 0) : flows(tr) ? flowAt(tr, t, d) : valueAt(tr, t, d); }
/** the item as it is at time t: every setting that moves has its value of that moment */
export function at(it, t) { const o = at0(it, t); return it.pics && it.pics.length ? { ...o, _pn: picsNow(it, clamp(t, it.start, it.end)) } : o; }
function at0(it, t) {
  const k = it.k; if (!k) return it; let gen = false; for (const q in k) if (isGen(q)) { gen = true; break; }
  const how = redrawn(it), st = how && (k.sx || k.sy || (it.a.sx ?? 1) !== 1 || (it.a.sy ?? 1) !== 1); if (!gen && !st) return it;
  const o = { ...it, k: {} }, u = clamp(t, it.start, it.end), src = new Map([[o, it]]); for (const q in k) { if (!isGen(q)) o.k[q] = k[q]; else { const v = trackAt(it, k[q], u, undefined); if (v !== undefined) genInto(o, src, q.slice(1), v); } }
  if (gen && it.type === 'chart' && o.ch !== it.ch) { let p = -1e18; for (const q in k) if (q.startsWith('~ch.rows.')) for (const z of k[q]) p = Math.max(p, Math.abs(z.v)); if (p > -1e17) { for (const r of it.ch.rows) for (const v of r.v) p = Math.max(p, +v || 0); o.ch = { ...o.ch, _pk: p }; } } /* the scale stays while the numbers change */
  if (st) { const x = Math.max(0.001, trackAt(it, k.sx, u, it.a.sx ?? 1)), y = Math.max(0.001, trackAt(it, k.sy, u, it.a.sy ?? 1)), S = o[how]; o.size = o.size * x; o[how] = { ...S, asp: ((S.asp || 0.5625) * y) / x }; o.a = { ...o.a, sx: 1, sy: 1 }; delete o.k.sx; delete o.k.sy; }
  return o;
}
/** the whole project as it is at time t */
/** a piece of something that was split keeps the clock of the whole (it.clk = [start, end]). So everything that runs with the time goes on as if it had never been cut, and only the piece's own time decides when it is seen */
const pieceNow = (i, t) => (!i.clk ? i : t >= i.start - 1e-6 && t < i.end - 1e-6 ? { ...i, start: i.clk[0], end: i.clk[1], _win: [i.start, i.end] } : { ...i, start: i.clk[0], end: i.clk[1], hidden: true });
/** cuts one element in two at time t. ids: the chosen ones. What belongs to them (a group's parts, what is inside, their masks) is cut with them. Returns the ids of the new pieces */
export function splitItems(P, ids, t, isVideo = () => false) {
  t = frame(P, t); const min = 1 / P.fps, made = []; for (const id of ids) {
    const it = byId(P, id); if (!it || it.main || it.caps || it.who || it.locked || it.start > t - min || it.end < t + min) continue; const all = [it], more = (x) => { for (const k of P.items) if (!all.includes(k) && (k.parent === x.id || (k.fo && k.fo.id === x.id && (k.cut || (k.ar && k.ar.k === 'cut'))) || (x.map && k.geo && k.geo.id === x.id))) { all.push(k); more(k); } }; more(it); const map = new Map(all.map((x) => [x.id, uid('i')])), C = [];
    for (const x of all) { const whole = x === it || (x.start < t - min && x.end > t + min); if (!whole && x.end <= t + min) continue; const c = structuredClone(x); c.id = map.get(x.id); if (c.parent) c.parent = map.get(c.parent) || c.parent; for (const q of ['fo', 'fp']) if (c[q] && map.has(c[q].id)) c[q].id = map.get(c[q].id); for (const q of [c.cut, c.ar]) if (q && map.has(q.of)) q.of = map.get(q.of); if (c.pt && map.has(c.pt.obj)) c.pt.obj = map.get(c.pt.obj); if (c.stick && map.has(c.stick.id)) c.stick.id = map.get(c.stick.id); if (c.rep && map.has(c.rep.line)) c.rep.line = map.get(c.rep.line); if (c.geo && map.has(c.geo.id)) c.geo.id = map.get(c.geo.id); if (c.map && c.map.fol && map.has(c.map.fol.id)) c.map.fol.id = map.get(c.map.fol.id);
      if (whole) { const d = t - x.start, off = { k: 'none', d: 0.3 }; if (x.type === 'image' && isVideo(x)) { c.trim = r3((x.trim || 0) + d); if (c.lp) c.lp.o = r3((c.lp.o || 0) + d); c.wg0 = x.wg0 ?? x.start; c.start = t; if (c.look.glowT) c.look.glowT.at = r3(c.look.glowT.at - d); for (const f of c.layers || []) if (f.w && f.w.at != null) f.w.at = r3(f.w.at - d); } else if (x.type === 'map') { c.start = t; c.map.off = r3((c.map.off || 0) + d); c.map.steps = c.map.steps.filter((s) => !(s.end > 0 && s.at + s.end + 0.5 < d)).map((s) => ({ ...s, at: r3(s.at - d), ...(s.to && s.to.at != null && s.k === 'route' ? { to: { ...s.to, at: r3(s.to.at - d) } } : {}) })); x.map.steps = x.map.steps.filter((s) => s.at < d); if (c.lp) c.lp.o = r3((c.lp.o || 0) + d); } else { const K0 = x.clk || [x.start, x.end]; x.clk = [...K0]; c.clk = [...K0]; c.start = t; } x.end = t; c.in = { ...off }; x.out = { ...off }; if (x.rev && x.rev.k !== 'none') { /* it stays open */ } }
      else { P.items.splice(P.items.indexOf(x), 1); } C.push([x, c, whole]); }
    /* parts that come later belong to the second piece alone */ for (const [x, c] of C) { const at = P.items.indexOf(x); P.items.splice(at < 0 ? P.items.length : at + 1, 0, c); if (x === it) made.push(c.id); }
  } return made;
}
export function atAll(P, t) { let any = false; const L = P.items.map((i) => { const p = pieceNow(i, t), n = at(p, t); if (n !== i) any = true; return n; }); return any ? { ...P, items: L } : P; }
export const poseTimes = (o) => keyTimes(Object.values(o.k));

/** change a property at time t (keys it when the item is animated) */
export function setProp(o, q, t, v, { auto = false, start = 0, table = PROPS } = {}) { if (o.old9 && ['x', 'y', 'sc', 'rot', 'sx', 'sy'].includes(q)) delete o.old9;
  const g = isGen(q), tr = o.k[q] || (o.k[q] = []), old = valueAt(tr, t, g ? genGet(o, q.slice(1)) : o.a[q] ?? table[q].d);
  if (!changeAt(tr, t, old, v, { poseTimes: poseTimes(o), autoKey: auto, start })) g ? genPut(o, q.slice(1), v) : (o.a[q] = v);
  if (!tr.length) delete o.k[q];
}
/** save a pose: key every property that already moves, or position + scale + rotation the first time */
export function addPose(o, t, table = PROPS) {
  const ks = Object.keys(o.k), qs = o.geo ? [...new Set([...ks, 'glon', 'glat'])] : ks.some((q) => !isGen(q)) || (ks.length && table !== PROPS) ? ks : ks.length ? [...ks, 'x', 'y', 'sc', 'rot'] : table === PROPS ? ['x', 'y', 'sc', 'rot'] : ['x', 'y', 'z', 'zoom'];
  for (const q of qs) { const tr = o.k[q] || (o.k[q] = []); setKey(tr, t, valueAt(tr, t, o.a[q] ?? table[q]?.d ?? 0)); }
}
export function removePose(o, t) { for (const q of Object.keys(o.k)) { if (o.geo && (q === 'glon' || q === 'glat')) o.a[q] = valueAt(o.k[q], t, o.a[q]); o.k[q] = o.k[q].filter((k) => Math.abs(k.t - t) > 1 / 120); if (!o.k[q].length) delete o.k[q]; } }
export function keysAt(o, t) { const r = []; for (const q in o.k) for (const k of o.k[q]) if (Math.abs(k.t - t) < 1 / 120) r.push(k); return r; }
export function shiftItem(it, dt) { it.start = t3(it.start + dt); it.end = t3(it.end + dt); if (it.clk) it.clk = it.clk.map((v) => r3(v + dt)); for (const q in it.k) for (const k of it.k[q]) k.t = r3(k.t + dt); if (it.shp) for (const g of it.shp) if (g.t != null) g.t = r3(g.t + dt); if (it.pics) for (const p of it.pics) p.t = r3(p.t + dt); }

/* ---- clips cut into pieces: {t: where it starts, s: from which second of the file, d: how much of the file, r: speed, v: volume} ---- */
/* q: the speed at its end, when it gets faster or slower on the way */
export const pieceLen = (p) => p.d / (p.q ? ((p.r || 1) + p.q) / 2 : p.r || 1);
/** the speed x seconds after a piece began, and how much of the file has passed */
export const rateIn = (p, x) => (p.q ? (p.r || 1) + ((p.q - (p.r || 1)) * clamp(x, 0, pieceLen(p))) / pieceLen(p) : p.r || 1);
export const fileIn = (p, x) => (p.q ? (p.r || 1) * x + ((p.q - (p.r || 1)) * x * x) / (2 * pieceLen(p)) : x * (p.r || 1));
/** the other way round: when a second of the file is shown */
export const whenIn = (p, f) => { if (!p.q || Math.abs(p.q - (p.r || 1)) < 1e-4) return f / (p.r || 1); const a = (p.q - (p.r || 1)) / (2 * pieceLen(p)), b = p.r || 1; return (-b + Math.sqrt(Math.max(0, b * b + 4 * a * f))) / (2 * a); };
/** a piece whose speed changes, as short pieces that each have one speed (for its sound) */
export function evenly(p) { if (!p.q) return [p]; const L = pieceLen(p), n = Math.max(2, Math.min(40, Math.ceil(L / 0.25))), o = []; for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n, f = fileIn(p, a), g = fileIn(p, b); o.push({ ...p, q: undefined, fi: 0, fo: 0, t: p.t + a, s: p.s + f, d: g - f, r: (g - f) / (b - a) }); } return o; }
export function pieceAt(pcs, u) { for (const p of pcs || []) { if (u < p.t - 1e-6) return null; if (u < p.t + pieceLen(p) - 1e-6) return { s: p.s + fileIn(p, u - p.t), r: rateIn(p, u - p.t), v: p.v ?? 1, p }; } return null; }
/** which second of its file a video item shows at time t; null in a gap */
export function clipTime(P, it, t) { if (it.who) { const q = videoOf(P, it); return q && clipTime(P, { ...q, who: null }, t); } if (it.main) return P.main ? pieceAt(P.main.pcs, t) : null; if (it.pcs) return pieceAt(it.pcs, t - it.start + (it.trim || 0)); return { s: t - it.start + (it.trim || 0), r: 1, v: 1 }; }
export const cleanPieces = (a) => (Array.isArray(a) ? a : []).map((p) => ({ t: r3(Math.max(0, +p.t || 0)), s: r3(Math.max(0, +p.s || 0)), d: r3(Math.max(0, +p.d || 0)), r: clamp(+p.r || 1, 0.1, 8), v: clamp(p.v == null ? 1 : +p.v, 0, 2), ...(p.fi ? { fi: +p.fi } : {}), ...(p.fo ? { fo: +p.fo } : {}), ...(p.adj ? { adj: p.adj } : {}), ...(p.q ? { q: clamp(+p.q, 0.1, 8) } : {}) })).filter((p) => p.d > 0.01).sort((a, b) => a.t - b.t);
export function splitPiece(pcs, u) { const m = pieceAt(pcs, u); if (!m) return false; const p = m.p, a = fileIn(p, u - p.t); if (a < 0.03 || p.d - a < 0.03) return false; const n = { ...p, t: r3(u), s: r3(p.s + a), d: r3(p.d - a) }; if (p.q) { const q = m.r; n.r = q; p.q = q; } p.d = r3(a); pcs.splice(pcs.indexOf(p) + 1, 0, n); return true; }
/** take a piece out; close = pull everything after it back */
export function dropPiece(pcs, p, close) { const i = pcs.indexOf(p), next = pcs[i + 1], gap = next ? next.t - p.t : 0; pcs.splice(i, 1); if (close) for (const q of pcs.slice(i)) q.t = r3(q.t - gap); }
export function speedPiece(pcs, p, r, ripple_, end) { const was = pieceLen(p); p.r = clamp(r, 0.1, 8); if (end != null) { if (end) p.q = clamp(end, 0.1, 8); else delete p.q; } const d = pieceLen(p) - was, i = pcs.indexOf(p); if (ripple_ || d > 0) { let push = d; if (!ripple_) { const n = pcs[i + 1]; push = n ? Math.max(0, p.t + pieceLen(p) - n.t) : 0; } for (const q of pcs.slice(i + 1)) q.t = r3(q.t + push); } }
/** the main video plays through every scene: keep one item for it in each, the length of the scene */
/** the video a cut-out person was taken from. it.who = { of: 'main' or the id of a video item, scene, edge } */
export const videoOf = (P, it) => (it.who.of === 'main' ? P.main && (P.items.find((i) => i.main && i.scene === it.who.scene) || { ...it, who: null, main: true, media: P.main.media, size: P.size[0], a: { ...it.a, x: 0.5, y: 0.5, sc: 1, rot: 0 }, k: {} }) : byId(P, it.who.of)) || null;
/** the person is one with the video: same place, size and depth. An item with who.bg holds what is changed on the background alone; it is never drawn itself */
export const personFor = (P, v) => P.items.find((i) => i.who && !i.who.bg && (v.main ? i.who.of === 'main' && i.who.scene === v.scene : i.who.of === v.id)) || null;
export const backFor = (P, v) => P.items.find((i) => i.who && i.who.bg && (v.main ? i.who.of === 'main' && i.who.scene === v.scene : i.who.of === v.id)) || null;
const OUTER = new Set(['glow', 'shadow', 'stroke']), LK0 = LOOK();
/** nothing was changed on this part alone */
export const plainPart = (w) => !w || ((w.a.op ?? 1) === 1 && !(w.a.blur > 0) && (w.a.bri ?? 1) === 1 && !Object.keys(w.k).some((q) => w.k[q].length) && !(w.layers && w.layers.some((x) => x.on !== false)) && !(w.hl && w.hl.length) && !Object.keys(w.look).some((q) => w.look[q] && w.look[q] !== LK0[q] && !(q === 'glowT' && !w.look.glow) && !/C$/.test(q)));
/** v with what is changed on one part (w) added to what is changed on the whole video. t: at this moment, otherwise with the keyframes of the part */
function partOf(v, w, t, body) {
  const a = { ...v.a }, k = { ...v.k }; if (t != null) { const V = valuesAt(v, clamp(t, v.start, v.end)), B = valuesAt(w, clamp(t, w.start, w.end)); a.op = V.op * B.op; a.blur = V.blur + B.blur; a.bri = V.bri * B.bri; for (const q of ['op', 'blur', 'bri']) delete k[q]; } else for (const q of ['op', 'blur', 'bri']) { a[q] = w.a[q]; if (w.k[q]) k[q] = w.k[q]; else if (body) delete k[q]; }
  const L = v.look, Q = w.look, look = body ? { ...Q, bw: L.bw || Q.bw, blend: Q.blend && Q.blend !== 'source-over' ? Q.blend : L.blend, glowT: null, mblur: L.mblur, wig: (L.wig || 0) + (Q.wig || 0), key: L.key, card: false } : { ...L, ...Object.fromEntries(Object.entries(Q).filter(([q, x]) => x && x !== LK0[q])), bw: L.bw || Q.bw, wig: (L.wig || 0) + (Q.wig || 0), glowT: null }, layers = [...(v.layers || []).filter((x) => !body || !OUTER.has(x.type)), ...(w.layers || [])], d = w.start - v.start;
  return { ...v, a, k, look, layers: layers.length ? layers : undefined, hl: body ? w.hl && w.hl.map((h) => ({ ...h, at: (h.at || 0) + d })) : [...(v.hl || []), ...(w.hl || [])] };
}
/** the person as an item to draw: it stands exactly where its video stands, but keeps its own look, opacity, blur and light */
export function personOf(P, it, t) { const v = videoOf(P, it); if (!v) return null; return { ...partOf(v, it, t, true), id: it.id, name: it.name, who: it.who, hidden: it.hidden, tile: null, rig: undefined, mo: undefined }; }
/** something changes the person so that the same person in the video under it would show: then that place is filled with what is around it */
const shifts = (w) => (w.a.op ?? 1) < 0.995 || !!(w.k.op && w.k.op.length) || w.a.blur > 0.3 || !!(w.k.blur && w.k.blur.length) || w.look.wig > 0 || (w.look.blend && w.look.blend !== 'source-over') || (w.layers || []).some((x) => x.on !== false && !['glow', 'shadow', 'stroke', 'color', 'gradient', 'tint', 'grain', 'overlay'].includes(x.type));
/** the video as it is drawn under a person: with what is changed on the background, and without the person where that is needed */
export function behindOf(P, v, t) { const w = personFor(P, v); if (!w) return v; const b = backFor(P, v), own = !plainPart(b), fill = (own && shifts(b)) || (!w.hidden && shifts(w)) || w.hidden === 2; if (!own && !fill) return v; return { ...(own ? partOf(v, b, t, false) : v), nobody: fill ? w : null, dressed: 1 }; }
/** a cut-out person lives as long as its video in that scene */
export function syncWho(P) { if (!P.items.some((i) => i.who)) return; const a = starts(P); P.items = P.items.filter((i) => { if (!i.who) return true; if (i.who.of !== 'main') { const v = byId(P, i.who.of); if (!v) return false; i.start = v.start; i.end = v.end; i.space = v.space; i.depth = v.depth; return true; } const j = P.scenes.findIndex((s) => s.id === i.who.scene); if (!P.main || j < 0) return false; const d = a[j] - i.start; if (Math.abs(d) > NEAR) shiftItem(i, d); i.start = t3(a[j]); i.end = t3(a[j] + P.scenes[j].dur); const v = videoOf(P, i); i.space = v.space; i.depth = v.depth; return true; }); P.items = P.items.filter((i) => !(i.who && i.who.bg) || P.items.some((w) => w.who && !w.who.bg && w.who.of === i.who.of && w.who.scene === i.who.scene)); }
export function syncMain(P) { syncMain0(P); syncWho(P); layWho(P); syncOn(P); }
/** what is written on a 3D object goes when the object goes */
function syncOn(P) { if (P.items.some((i) => i.on && !byId(P, i.on.id))) P.items = P.items.filter((i) => !i.on || byId(P, i.on.id)); }
/** the things written on an object */
export const onIt = (P, id) => P.items.filter((x) => x.on && x.on.id === id);
/** moves an item in time, and what is written on it */
export function shiftAll(P, it, dt) { shiftItem(it, dt); if (isBox(it)) for (const k of P.items) if (k.parent === it.id) shiftAll(P, k, dt); if (it.m3) for (const k of onIt(P, it.id)) shiftItem(k, dt); }
/** a cut-out person stands right in front of its video. Only what is marked for it (bh) stands between the two; everything else is in front of the person */
export function layWho(P) {
  const W = P.items.filter((i) => i.who && !i.who.bg); if (!W.length) return; const meets = (i, w) => i.start < w.end - 0.02 && i.end > w.start + 0.02, free = (i) => !(i.who && !i.who.bg) && !i.main && !i.plate && !i.caps && i.type !== 'fx', back = (i) => !!(i.bh || (i.parent && (byId(P, i.parent) || {}).bh));
  for (const w of W) if (!w.who.v) { const v = videoOf(P, w), hi = P.items.indexOf(w), lo = v ? P.items.indexOf(v) : -1; /* made before the marks: what stood behind stays there */ P.items.forEach((i, n) => { if (n < hi && (n > lo || (v && v.plate)) && free(i) && !i.parent && meets(i, w) && !W.some((q) => q.who.of === i.id)) i.bh = true; }); w.who.v = 2; }
  /* what is behind the person is as far away as the person, and comes along when the video goes nearer or farther */ for (const w of W) { const v = videoOf(P, w); if (!v) continue; const L = P.items.filter((i) => i.bh && !i.who && meets(i, w)); for (const i of L.flatMap((x) => (x.type === 'group' ? [x, ...P.items.filter((k) => k.parent === x.id)] : [x]))) { if (i.type !== 'group' && !i.bhz) i.bhz = { d: i.depth, s: i.space }; if (i.type !== 'group') { i.depth = v.depth; i.space = v.space; } } }
  /* the main video can stand at another place in every scene; scenes where nothing lies between them are laid out together */ const near = []; { let c = null; for (const i of P.items) { if (i.main) { if (!c) near.push((c = [])); c.push(i.scene); } else if (free(i) && !back(i)) c = null; } } const mains = near.map((c) => W.filter((w) => w.who.of === 'main' && c.includes(w.who.scene))), rest = W.filter((w) => !mains.some((c) => c.includes(w))); for (const S of [...mains, ...rest.map((w) => [w])]) { if (!S.length) continue; let L = P.items.filter((i) => !S.includes(i)); const V = S[0].who.of === 'main' ? L.filter((i) => i.main && S.some((w) => w.who.scene === i.scene)) : [byId(P, S[0].who.of)].filter(Boolean), G = L.filter((i) => free(i) && !V.includes(i) && back(i) && S.some((w) => meets(i, w))); L = L.filter((i) => !G.includes(i)); const f = L.findIndex(free), at = V.length && !V[0].plate ? Math.max(...V.map((v) => L.indexOf(v))) + 1 : f < 0 ? L.length : f; L.splice(at, 0, ...G, ...S); P.items = L; }
}
function syncMain0(P) {
  const M = P.main; if (!M) { if (P.items.some((i) => i.main)) P.items = P.items.filter((i) => !i.main); return; }
  M.off = M.off || {}; const a = starts(P), seen = new Set(), ids = new Set(P.scenes.map((s) => s.id));
  P.items = P.items.filter((i) => { if (!i.main) return true; if (!ids.has(i.scene) || seen.has(i.scene)) return false; seen.add(i.scene); return true; });
  P.scenes.forEach((s, j) => { let it = P.items.find((i) => i.main && i.scene === s.id); if (!it) { if (M.off[s.id]) return; const like = (j > 0 && P.items.find((i) => i.main && i.scene === P.scenes[j - 1].id)) || P.items.find((i) => i.main); it = like ? structuredClone(like) : mkItem('image', 0, 1, { name: 'Main video', size: P.size[0], space: 'screen' }); Object.assign(it, { id: uid('i'), main: true, scene: s.id, k: {} }); const pv = j > 0 ? P.items.findIndex((i) => i.main && i.scene === P.scenes[j - 1].id) : -1; P.items.splice(pv + 1, 0, it); /* as far in front as in the scene before */ } it.media = M.media; const d = a[j] - it.start; if (Math.abs(d) > NEAR) shiftItem(it, d); it.start = t3(a[j]); it.end = t3(a[j] + s.dur); });
}

/** captions belong to the voice, not to a scene: they always span the video */
export function syncCaps(P) { syncRuns(P); const T = total(P); for (const i of P.items) if (i.caps) { i.start = 0; i.end = t3(T); i.parent = null; } }
/** music that runs to the end of the video follows its length */
export function syncSound(P) { const T = total(P); for (const s of P.sounds || []) if (s.full) s.d = r3(Math.max(0.1, T - s.at)); }

/* ---- scene edits ---- */
/** shift everything that begins at or after time T */
export function ripple(P, T, dt, more) { /* more: a scene came in between; long bars over that place take it in */ const long = clock.any || P.items.some((x) => x.run) ? runSet(P) : null; if (long) for (const x of P.items) if (long.has(x.id)) { if (more && x.start < T - NEAR && x.end > T + NEAR) x.end = t3(x.end + dt); } for (const s of P.sounds || []) if (s.kind === 'fx' && s.at >= T - NEAR) s.at = r3(s.at + dt); for (const it of P.items) { if (!it.caps && it.start >= T - NEAR && !(it.run && it.run.a)) shiftItem(it, dt); } for (const m of P.markers) if (m.t >= T - NEAR) m.t = r3(m.t + dt); for (const c of P.comments) if (c.t >= T - NEAR) c.t = r3(c.t + dt); }
function shiftCam(s, dt, drop) { for (const q in s.cam.k) s.cam.k[q].forEach((k) => (k.t += dt)); s.moves.forEach((m) => (m.at += dt)); if (drop) s.moves = s.moves.filter((m) => m.at + m.dur > 0 || /^(goto|around|fly|path)$/.test(m.k)); /* after these the camera stays where it went */ }
export function splitScene(P, t) {
  const a = starts(P), i = sceneAt(P, t), s = P.scenes[i], u = frame(P, t - a[i]), min = 1 / P.fps;
  if (u < min || s.dur - u < min) return -1;
  const n = structuredClone(s); n.id = uid('s'); n.cont = s.id; n.dur = s.dur - u; s.dur = u; n.name = s.name; { const on = nowOn(s.cam, u); shiftCam(n, -u, true); if (on && on.id) { if (n.cam.k.focus) keepOn(n.cam, 0, on); else aim(n.cam, 0, n.cam.a.focus, on.id, on.n); } settle(n.cam); settle(s.cam); } s.out = cutOut();
  P.scenes.splice(i + 1, 0, n);
  for (const x of P.items) if (x.run && x.run.at && x.run.at[s.id]) x.run.at[n.id] = { ...x.run.at[s.id] };
  for (const it of [...P.items]) if (it.plate && !runOf(P, it) && it.start < a[i] + u - NEAR && it.end > a[i] + u + NEAR) { const c = structuredClone(it); c.id = uid('i'); c.start = t3(a[i] + u); it.end = t3(a[i] + u); for (const k of n.cam.k.focus || []) if (k.id === it.id) k.id = c.id; P.items.splice(P.items.indexOf(it) + 1, 0, c); }
  for (const it of [...P.items]) if (it.who && it.who.scene === s.id) { const c = structuredClone(it); c.id = uid('i'); c.who.scene = n.id; P.items.splice(P.items.indexOf(it) + 1, 0, c); }
  return i + 1;
}
export function joinScenes(P, i, j) {
  for (let n = i + 1; n <= j; n++) {
    const A = P.scenes[i], B = P.scenes[i + 1]; if (!B) break;
    const d = A.dur, B2 = structuredClone(B); shiftCam(B2, d); if (A.cam.way || B2.cam.way) { beginWay(A.cam); beginWay(B2.cam); }
    if (B2.cam.on && A.cam.on) for (const q of CAMK) { const kb = B2.cam.k[q], va = valueAt(A.cam.k[q], d, A.cam.a[q]), vb = B2.cam.a[q]; if (kb || va !== vb) { A.cam.k[q] = (A.cam.k[q] || [{ t: 0, v: va }]).filter((k) => k.t < d); A.cam.k[q].push({ t: d - 1e-3, v: va }, { t: d, v: kb ? kb[0].v : vb, e: 'hold' }, ...(kb || []).filter((k) => k.t > d)); } }
    { const had = P.items.some((x) => x.who && x.who.scene === A.id); for (const x of P.items) if (!had && x.who && x.who.scene === B.id) x.who.scene = A.id; }
    A.moves.push(...B2.moves); A.out = B.out; A.dur = r3(A.dur + B.dur); P.scenes.splice(i + 1, 1);
  }
}
export function removeScene(P, i) {
  if (P.scenes.length < 2) return false;
  const a = starts(P)[i], d = P.scenes[i].dur, long = runSet(P), gone = new Set(P.items.filter((x) => !x.caps && !(long.has(x.id) && x.end > a + d + NEAR) && x.start >= a - NEAR && x.start < a + d - NEAR).map((x) => x.id));
  P.items = P.items.filter((x) => !gone.has(x.id)); for (const it of P.items) { if (gone.has(it.parent)) it.parent = null; if (!it.caps && it.start < a && it.end > a) it.end = t3(Math.max(a, it.end - d)); else if (long.has(it.id) && it.start >= a - NEAR && it.start < a + d - NEAR) { it.start = a; it.end = t3(it.end - d); } }
  if (P.sounds) P.sounds = P.sounds.filter((x) => x.kind !== 'fx' || x.at < a - NEAR || x.at >= a + d - NEAR); P.scenes.splice(i, 1); ripple(P, a + d, -d); return true;
}
export function resizeScene(P, i, dur) {
  dur = Math.max(1 / P.fps, frame(P, dur)); const a = starts(P)[i], s = P.scenes[i], end = a + s.dur, dt = dur - s.dur, to = a + dur, one = 1 / P.fps; if (Math.abs(dt) < 1e-6) return;
  for (const it of P.items) { if (it.caps || it.start >= end - NEAR) continue; const inside = it.start >= a - NEAR; if (dt < 0 && inside && !it.main && it.start > to - one / 2 && it.end <= end + 0.02) { shiftItem(it, Math.max(a, to - (it.end - it.start)) - it.start); it.end = t3(Math.min(it.end, to)); continue; } if (it.end > end - 0.02) it.end = t3(Math.max(it.start + one, it.end + dt)); // it stays to the end of the scene, or runs on into the next one
    if (dt < 0 && inside && !it.main) { if (it.start > to - one / 2) shiftItem(it, Math.max(a, to - (it.end - it.start)) - it.start); if (it.end > to && it.end <= end + NEAR) it.end = t3(to); } }
  if (dt < 0) for (const x of P.sounds || []) if (x.kind === 'fx' && x.at >= to && x.at < end - NEAR) x.at = r3(Math.max(a, to - x.d));
  ripple(P, end, dt); s.dur = dur;
}
export function duplicateScene(P, i) {
  const a = starts(P)[i], s = P.scenes[i], n = structuredClone(s), end = a + s.dur, map = {}; n.id = uid('s'); n.name = s.name + ' copy'; const aim = n.moves;
  const long = runSet(P), cp = P.items.filter((x) => !x.caps && !long.has(x.id) && x.start >= a - NEAR && x.start < end - NEAR).map((x) => structuredClone(x)), sn = (P.sounds || []).filter((x) => x.kind === 'fx' && x.at >= a - NEAR && x.at < end - NEAR).map((x) => ({ ...x, id: uid('n'), at: r3(x.at + s.dur) })); ripple(P, end, s.dur, true); if (sn.length) P.sounds.push(...sn); P.scenes.splice(i + 1, 0, n);
  cp.forEach((c) => { map[c.id] = uid('i'); }); aim.forEach((m) => { if (m.el) m.el = map[m.el] || m.el; }); cp.forEach((c) => { c.id = map[c.id]; if (c.who) { if (c.who.scene) c.who.scene = n.id; c.who.of = map[c.who.of] || c.who.of; } c.parent = map[c.parent] || c.parent; if (c.stick) c.stick = { ...c.stick, id: map[c.stick.id] || c.stick.id }; if (c.on) c.on = { ...c.on, id: map[c.on.id] || c.on.id }; for (const q of ['fo', 'fp']) if (c[q]) c[q] = { ...c[q], id: map[c[q].id] || c[q].id }; for (const q of ['cut', 'ar']) if (c[q] && c[q].of) c[q].of = map[c[q].of] || c[q].of; shiftItem(c, s.dur); P.items.push(c); }); for (const x of P.items) if (x.run && x.run.at && x.run.at[s.id]) { const q = x.run.at[s.id]; x.run.at[n.id] = { ...q, a: map[q.a] || q.a }; } for (const k of n.cam.k.focus || []) if (k.id) k.id = map[k.id] || k.id; if (n.cam.fo) n.cam.fo = { ...n.cam.fo, id: map[n.cam.fo.id] || n.cam.fo.id };
}
/* ---- things that run through several scenes: one bar, and its own place among the rows in every scene ----
   it.run = { a: 1 from the start of the video, z: 1 to its end, d: 'top' | 'low' where it stands in a scene that knows nothing else, at: { scene: { a: the row right under it ('' = none), n: how many rows are under it } }, T: how long the video was } */
/** the moment that is looked at, for what is in more than one scene. side: the scene that is being drawn */
export const clock = { t: null, side: null, any: false };
/** what something belongs to, one step up: its group, what it was cut out of, or the object its mask goes along with */
const hangsOn = (x) => x.parent || (x.who && x.who.of) || (x.on && x.on.id) || (x.fo && (x.cut || (x.ar && x.ar.k === 'cut')) && x.fo.id) || null;
/** the thing with the long bar that it belongs to (often itself), or null */
export function runOf(P, it) { if (!clock.any) return null; let q = it; for (let n = 0; q && n < 9; n++) { if (q.run) return q; const id = hangsOn(q); q = id ? byId(P, id) : null; } return null; }
/** it and everything that hangs on it, in the order of the rows */
export function blockOf(P, r) { const S = new Set([r.id]); for (let n = 0, more = true; more && n < 9; n++) { more = false; for (const x of P.items) { const h = !S.has(x.id) && hangsOn(x); if (h && S.has(h)) { S.add(x.id); more = true; } } } return P.items.filter((x) => S.has(x.id)); }
/** everything that belongs to long bars: scenes that come, go or move leave it alone */
export function runSet(P) { const S = new Set(); for (const r of P.items) if (r.run) for (const x of blockOf(P, r)) S.add(x.id); return S; }
const spanOfScene = (P, i) => { const a = starts(P)[i]; return [a, a + P.scenes[i].dur]; }, inSpan = (x, a, b) => x.start < b - 1e-3 && x.end > a + 1e-3;
/** the project with its rows in the order they have in scene i. Without long bars it is the project itself */
export function ordered(P, i) {
  clock.any = P.items.some((x) => x.run); if (!clock.any || !P.scenes[i]) return P; const sid = P.scenes[i].id, R = P.items.filter((x) => x.run), B = new Map(R.map((r) => [r, blockOf(P, r)])), all = new Set([...B.values()].flat()); let L = P.items.filter((x) => !all.has(x)); const [a, b] = spanOfScene(P, i), base = new Set(L), row = (x) => base.has(x) && !x.caps && !x.parent && !x.on && !x.who && inSpan(x, a, b);
  const after = (id) => { let n = -1; const t = byId(P, id); if (!t) return -1; const S = new Set(blockOf(P, t).map((x) => x.id)); L.forEach((x, k) => { if (S.has(x.id)) n = k; }); return n; }, put = (r, at) => { L.splice(at, 0, ...B.get(r)); wait.delete(r); }, wait = new Set(R), firstRow = () => 0;
  for (const r of [...R].reverse()) { const p = r.run.at && r.run.at[sid]; if (p ? p.a === '' : r.run.d === 'low') put(r, firstRow()); } for (let n = 0, more = true; more && n < 60; n++) { more = false; for (const r of [...wait]) { const p = r.run.at && r.run.at[sid]; if (!p || !p.a) continue; const k = after(p.a); if (k >= 0) { put(r, k + 1); more = true; } } }
  for (const r of [...wait]) { const p = r.run.at && r.run.at[sid]; if (!p) { put(r, L.length); continue; } /* the row under it was deleted: it keeps to as many rows as before */ let k = 0, n = 0; L.forEach((x, j) => { if (row(x) && n < p.n) { n++; k = j + 1; } }); put(r, k); } return { ...P, items: L };
}
/** notes where the long bars stand in scene i when its rows are in the order of L */
export function placeRuns(P, i, L) { const s = P.scenes[i], [a, b] = spanOfScene(P, i), pos = (id) => L.findIndex((x) => x.id === id), top = (x) => !x.caps && !x.on && !x.who && inSpan(x, a, b) && (!x.parent || !byId(P, x.parent)) && !(x.fo && (x.cut || (x.ar && x.ar.k === 'cut')) && byId(P, x.fo.id)); for (const r of P.items) { if (!r.run || !inSpan(r, a, b)) continue; const own = new Set(blockOf(P, r).map((x) => x.id)); let under = '', n = 0; for (let k = 0; k < pos(r.id); k++) { const x = L[k]; if (own.has(x.id) || !top(x)) continue; under = x.id; if (!x.run) n++; } r.run.at = { ...(r.run.at || {}), [s.id]: { a: under, n } }; } }
/** what runs along: a bar that ended with r ends with it again */
function along(P, r, s0, e0) { for (const x of blockOf(P, r)) { if (x === r) continue; if (Math.abs(x.start - s0) < 0.05) x.start = r.start; if (Math.abs(x.end - e0) < 0.05) x.end = r.end; } }
/** the thing that gets the long bar when it is asked for `it` */
export const runRoot = (P, it) => { let q = it; for (let n = 0; q && n < 9; n++) { const id = hangsOn(q), up = id && byId(P, id); if (!up || up.main) return up && up.main ? null : q; q = up; } return q; };
export const canRun = (P, it) => { const r = it && runRoot(P, it); return !!r && !r.caps && !r.main && r.type !== 'legacy'; };
/** it runs through the whole video from now on. i: the scene it is in */
export function runThrough(P, it, i) {
  const r = runRoot(P, it), L = ordered(P, i).items, [a, b] = spanOfScene(P, i), k = L.indexOf(r), rows = L.filter((x) => !x.caps && !x.parent && !x.on && !x.who && inSpan(x, a, b) && !blockOf(P, r).includes(x)), below = rows.filter((x) => L.indexOf(x) < k).length, d = below * 2 >= rows.length && rows.length && below ? 'top' : rows.length ? 'low' : r.plate || r.depth > 0.3 ? 'low' : 'top'; const s0 = r.start, e0 = r.end, B = blockOf(P, r), dt = -r.start; for (const x of B) shiftItem(x, dt);
  const T = t3(total(P)), e1 = r.end; r.start = 0; r.end = T; r.run = { a: 1, z: 1, d, at: {}, T }; void s0; void e0; along(P, r, 0, e1); clock.any = true; placeRuns(P, i, L); return r;
}
/** it is only in scene i again, at the place it has there */
export function onlyHere(P, it, i) { const r = runOf(P, it); if (!r) return; const L = ordered(P, i).items, [a, b] = spanOfScene(P, i), e0 = r.end, B = blockOf(P, r); for (const x of B) shiftItem(x, a - r.start); const e1 = r.end; r.end = t3(b); delete r.run; along(P, r, r.start, e1); void e0; for (const x of B) if (x.end > r.end) x.end = r.end; for (const x of B) if (x.start > r.end - 0.05) x.start = r.start; P.items = L; clock.any = P.items.some((x) => x.run); return r; }
/** after every change: bars that go to the end of the video still do, unless their end was pulled away */
export function syncRuns(P) {
  clock.any = false; const T = t3(total(P)); for (const r of P.items) { const R = r.run; if (!R) continue; clock.any = true; const s0 = r.start, e0 = r.end, same = R.T == null || Math.abs(R.T - T) < 0.004; if (same) { R.a = r.start < 0.04 ? 1 : 0; R.z = Math.abs(r.end - T) < 0.04 || r.end > T ? 1 : 0; } if (R.a) r.start = 0; if (R.z) r.end = T; R.T = T; if (r.start !== s0 || r.end !== e0) along(P, r, s0, e0); if (R.at) for (const id of Object.keys(R.at)) if (!P.scenes.some((s) => s.id === id)) delete R.at[id]; }
  for (const r of P.items) if (r.lap) lapped(r);
}
/** a video that begins again when it is over: its pieces are laid one after the other up to the end of its bar. it.lap = { base: its pieces once, len } */
export function lapped(it) { const { base, len } = it.lap, need = it.end - it.start; if (!(len > 0.2)) return; const o = []; for (let n = 0; n * len < need + 0.05 && n < 400; n++) for (const p of base) o.push({ ...p, t: r3(p.t + n * len) }); it.pcs = o; it.trim = 0; }
/** a full picture that has nothing behind it: it stays behind everything, and never lets the frame run empty */
export function atBack(P, it) { if (it.low) return true; const n = P.items.indexOf(it), z = it.depth || 0, F = P.size[0] * 1.3889; for (let i = 0; i < P.items.length; i++) { const x = P.items[i]; if (x === it || x.hidden || x.caps || x.who || x.on || x.ins || x.bh || ['fx', 'adj', 'group', 'nul', 'light', 'legacy', 'part'].includes(x.type) || x.start >= it.end - 1e-3 || x.end <= it.start + 1e-3) continue; if (x.space !== 'world') { if (i < n && !x.parent) return false; continue; } const y = (x.depth || 0) + ((x.a && x.a.dz) || 0) / F; if (y > z + 1e-4 || (Math.abs(y - z) <= 1e-4 && i < n)) return false; } return true; }
/** backgrounds used to be something special. They are pictures like all others now, which fill the frame and stand at the back; what was made before looks the same */
export function freePlates(P) {
  const S = starts(P); for (const it of P.items) { if (!it.plate) continue; const i = sceneAt(P, it.start + NEAR), b = t3(S[i] + P.scenes[i].dur); if (it.end > b + 1e-3) it.end = b; else if (it.end < b - 1e-3 && !it.main && (!it.out || it.out.k === 'none')) it.end = b; } const pl = P.items.filter((x) => x.plate && !x.parent), rest = P.items.filter((x) => !pl.includes(x)); P.items = [...pl.sort((p, q) => (q.depth || 0) - (p.depth || 0)), ...rest];
  P.scenes.forEach((s, i) => { const f = pl.filter((x) => sceneAt(P, x.start + NEAR) === i)[0]; if (f) { f.old9 = 1; if (!atBack(P, f)) f.low = 1; } }); return P;
}
/** depth 0..1 for the colour scale: 0 near, 1 far */
export const depthN = (z) => clamp((Math.atan(z * 1.1) / Math.PI + 0.5 - 0.22) / 0.7, 0, 1);
/* ---- taking stretches of time out of the whole video ---- */
/** cuts: [[from, to], …] in project time, in order. Returns where every old moment lands; scene starts stay on whole frames */
export function timeMap(P, cuts, gone_) {
  const gone = (t) => cuts.reduce((s, [a, b]) => s + Math.max(0, Math.min(t, b) - a), 0), f = (t) => t - gone(t), a = starts(P), E = [...a, a.total], N = [0], one = 1 / P.fps; for (let i = 1; i < E.length; i++) N.push(gone_ && gone_.has(P.scenes[i - 1].id) ? N[i - 1] : Math.max(N[i - 1] + one, frame(P, f(E[i]))));
  return { N, E, at: (t) => { if (t >= a.total) return N.at(-1) + f(t) - f(a.total); let i = P.scenes.length - 1; while (i > 0 && t < E[i] - NEAR) i--; return Math.min(N[i + 1], Math.max(N[i], N[i] + f(t) - f(E[i]))); } };
}
/** out: scenes (ids) that are wholly cut away and disappear */
export function cutTime(P, cuts, out) {
  if (!cuts.length) return 0; const m = timeMap(P, cuts, out), g = m.at, a = starts(P), T0 = a.total, one = 1 / P.fps;
  P.scenes.forEach((s, i) => { for (const q in s.cam.k) { s.cam.k[q].forEach((k) => (k.t = r3(g(a[i] + k.t) - m.N[i]))); s.cam.k[q] = s.cam.k[q].filter((k, n, L) => !n || k.t > L[n - 1].t + 1e-3); } s.moves.forEach((v) => { const e = g(a[i] + v.at + v.dur); v.at = r3(g(a[i] + v.at) - m.N[i]); v.dur = r3(Math.max(0.15, e - m.N[i] - v.at)); }); });
  for (const it of P.items) { if (it.caps) { for (const l of it.caps.list) { l.a = r3(g(l.a)); l.b = r3(g(l.b)); l.w.forEach((w) => { w[1] = r3(g(w[1])); w[2] = r3(g(w[2])); }); } it.caps.list = it.caps.list.filter((l) => l.b > l.a + 0.02); continue; } const s0 = it.start, S = g(it.start), E = Math.max(S + one, g(it.end)); inside(it, s0, S, g); for (const q in it.k) { it.k[q].forEach((k) => (k.t = r3(g(k.t)))); it.k[q] = it.k[q].filter((k, n, L) => !n || k.t > L[n - 1].t + 1e-3); } if (it.shp) for (const h of it.shp) if (h.t != null) h.t = r3(g(h.t)); it.start = t3(S); it.end = t3(E); }
  for (const s of P.sounds || []) if (s.kind === 'fx') s.at = r3(g(s.at)); for (const x of [...P.markers, ...P.comments]) x.t = r3(g(x.t));
  if (P.main) for (const [x, y] of [...cuts].reverse()) for (const L of [P.main.pcs, P.main.snd].filter(Boolean)) { splitPiece(L, x); splitPiece(L, y); L.splice(0, L.length, ...L.filter((p) => !(p.t >= x - 0.04 && p.t + pieceLen(p) <= y + 0.04))); for (const p of L) if (p.t >= y - 0.04) p.t = r3(p.t - (y - x)); }
  P.scenes.forEach((s, i) => { s.dur = m.N[i + 1] - m.N[i]; }); if (out && out.size) P.scenes = P.scenes.filter((s) => !out.has(s.id)); syncMain(P); syncCaps(P); syncSound(P); snapEdges(P); return T0 - total(P);
}
