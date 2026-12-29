// Choosing a part of a picture: the whole object, an area up to the lines around it, a line with the pen; adding and taking away; snapping to edges.
// The choice becomes a mask that holds other things, the place of an effect, or a highlighted part.
import { KEY } from './look.js';
import { A, on, emit, select, commit, items, redraw, newSpan, hooks } from './state.js';
import * as M from '../core/model.js';
import * as K from '../core/pick9.js';
import { cutOf, objOf, boxOf, outlineOf, keepUp } from '../core/cut.js';
import { drawItem, geom, base, hit, half } from '../render/frame.js';
import { setEnv } from '../pack/env.js';
import { contours, soften } from '../render/field.js';
import { seen } from '../io/seen.js';
import { h, icon, drag, toast, menu, touch, btn } from './dom.js';
import { sec, hint, tog, gap } from './controls.js';
import { addMode, setMode, box } from './hands.js';
import { follow, unfollow, canFollow } from './link.js';
import { putMenu, insideSec, newIn } from './extras.js';
import { target, openGroup } from './groups.js';
import { nameOf } from './panels.js';
import * as D from '../pack/draw.js';
const cv = (w, h1) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h1)); return c; }, r4 = (v) => Math.round(v * 1e4) / 1e4, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TOOLS = [['whole', 'Whole object', 'sbody', 'Press an object: all of it is chosen'], ['tap', 'Area select', 'asel', 'Press inside an area: it is chosen up to the lines around it'], ['pen', 'Pen', 'nib', 'Press for points, or draw around it']];
let S = null, last = 'whole', snap = true;
/** can it be the thing a mask is made on? */
const good = (it) => !!it && !it.cut && !M.wide(it) && !['adj', 'fx', 'part', 'nul', 'light', 'group', 'legacy'].includes(it.type) && !it.caps && !it.hidden && A.t >= it.start - 1e-4 && A.t < it.end;
/** the picture of one thing by itself, straight and without what lies around it */
function pictureOf1(it, W, H, k) {
  const P = A.P, st = M.starts(P), c = cv(W, H), g = c.getContext('2d', { willReadFrequently: true }), none = { k: 'none', d: 0.3 }, G = geom(P, it, A.t, A.media), q = { ...it, parent: null, ins: null, fo: null, fp: null, lp: null, stick: null, on: null, hl: [], rep: null, space: 'screen', depth: 0, plate: false, in: none, out: none, a: { ...it.a, x: 0.5, y: 0.5, rot: 0, sc: 1, op: 1, blur: 0, bri: 1, rx: 0, ry: 0, dz: 0, sx: G.kx || 1, sy: G.ky || 1 }, k: Object.fromEntries(Object.entries(it.k).filter(([n]) => n[0] === '~')) };
  const P2 = { ...P, items: [...P.items.filter((x) => x.parent === it.id && x.ins), q] }; setEnv({ P: P2, st }); g.setTransform(k, 0, 0, k, W / 2 - (P.size[0] / 2) * k, H / 2 - (P.size[1] / 2) * k); try { drawItem(g, P2, q, A.t, { media: A.media, st, k, ox: W / 2 - (P.size[0] / 2) * k, oy: H / 2 - (P.size[1] / 2) * k, mbl: 0 }); } finally { setEnv({ P, st }); } return c;
}
/** starts on a thing, or on the picture as it is when there is none */
function open(it, was) {
  const P = A.P, B = it ? box(it, true) : { G: { hw: P.size[0] / 2, hh: P.size[1] / 2, sc: 1, rot: 0 }, to: (x, y) => [x + P.size[0] / 2, y + P.size[1] / 2], from: (x, y) => [x - P.size[0] / 2, y - P.size[1] / 2] }, { hw, hh } = B.G, most = touch() ? 860 : 1000, k = Math.min(most / Math.max(2 * hw, 2 * hh), 3), w = Math.max(16, Math.round(2 * hw * k)), h1 = Math.max(16, Math.round(2 * hh * k)); let pic; if (it) pic = pictureOf1(it, w, h1, k); else { pic = cv(w, h1); const e = document.getElementById('pic'); pic.getContext('2d', { willReadFrequently: true }).drawImage(e, 0, 0, w, h1); }
  const d = pic.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h1).data, sel = new Uint8Array(w * h1); if (was) { const c = cv(w, h1), g = c.getContext('2d', { willReadFrequently: true }); g.translate(w / 2, h1 / 2); outlineOf(g, was, w / 2, h1 / 2); g.fill('evenodd'); const a = g.getImageData(0, 0, w, h1).data; for (let i = 0; i < sel.length; i++) sel[i] = a[i * 4 + 3] > 127 ? 255 : 0; }
  Object.assign(S, { it, w, h: h1, k, pic, d, sel, was: [], pts: [], line: [], ways: null, hover: null, know: null, E: null }); lines();
}
/** the frame the picture lies in, as it is now */
const place = () => { const B = S.it ? box(M.byId(A.P, S.it.id) || S.it, true) : { G: { hw: A.P.size[0] / 2, hh: A.P.size[1] / 2 }, to: (x, y) => [x + A.P.size[0] / 2, y + A.P.size[1] / 2], from: (x, y) => [x - A.P.size[0] / 2, y - A.P.size[1] / 2] }, { hw, hh } = B.G; return { to: (u, v) => B.to((u / S.w) * 2 * hw - hw, (v / S.h) * 2 * hh - hh), from: (x, y) => { const p = B.from(x, y); return [((p[0] + hw) / (2 * hw)) * S.w, ((p[1] + hh) / (2 * hh)) * S.h]; } }; };
const edges = () => (S.E = S.E || K.edgesOf(S.d, S.w, S.h)), some = () => { for (const v of S.sel) if (v) return true; return false; };
/** outlines of what is chosen, in the points of the picture */
function lines() { const { w, h: h1, sel } = S, W = w + 4, H = h1 + 4, D9 = new Float32Array(W * H); for (let y = 0; y < h1; y++) for (let x = 0; x < w; x++) if (sel[y * w + x]) D9[(y + 2) * W + x + 2] = 1; soften(D9, W, H, 1); S.cs = contours(D9, W, H, 0.5).map((L) => L.map(([x, y]) => [clamp(x - 1.5, 0, w), clamp(y - 1.5, 0, h1)])).filter((L) => L.length > 11); redraw(); }
/** m is added to the choice, or taken away from it */
function put(m, sub = S.sub) { if (!m) return; if (sub && !some()) return void toast('Nothing is chosen yet. Choose something first, then take away from it.'); S.was.push(S.sel.slice()); if (S.was.length > 30) S.was.shift(); const o = S.sel; let n = 0; for (let i = 0; i < o.length; i++) if (m[i]) { const v = sub ? 0 : 255; if (o[i] !== v) { o[i] = v; n++; } } if (!n) S.was.pop(); lines(); emit('tools'); }
const back = () => { if (S.pts.length) { S.pts.pop(); S.line.pop(); S.ways = null; ready(); redraw(); return emit('tools'); } const o = S.was.pop(); if (o) { S.sel = o; lines(); emit('tools'); } };
const fillOf = (L) => { const c = cv(S.w, S.h), g = c.getContext('2d', { willReadFrequently: true }); g.beginPath(); L.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); const a = g.getImageData(0, 0, S.w, S.h).data, m = new Uint8Array(S.w * S.h); for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 127 ? 255 : 0; return m; };
/* ---- the tools ---- */
async function whole(x, y) {
  if (S.busy) return; const me = S; let m = await K.whole(S.d, S.w, S.h, x, y, [], 'plain'); if (!m) { if (!S.know) { S.busy = 'Looking at the picture'; emit('tools'); redraw(); await new Promise((r) => setTimeout(r, 40)); try { S.know = await seen(S.pic); } catch { me.know = {}; } } if (S !== me) return; S.busy = 'Finding its outline'; emit('tools'); await new Promise((r) => setTimeout(r, 20)); m = await K.whole(S.d, S.w, S.h, x, y, [], S.know); if (S !== me) return; S.busy = null; emit('tools'); } if (S !== me) return; if (!m) return toast('Nothing was found there. Try Area select or the pen.'); put(m);
}
/** the way the next piece of the line would go, worked out once for each point */
function ready() { if (!snap || !S.pts.length) return; const p = S.pts.at(-1); setTimeout(() => { if (S && S.pts.at(-1) === p && !S.ways) { S.ways = K.ways(edges(), S.w, S.h, p[0], p[1]); redraw(); } }, 0); }
const inPic = (p) => [clamp(p[0], 0, S.w - 1), clamp(p[1], 0, S.h - 1)], piece = (p) => { const a = S.pts.at(-1); if (!a) return []; if (snap && Math.hypot(p[0] - a[0], p[1] - a[1]) > 4) { S.ways = S.ways || K.ways(edges(), S.w, S.h, a[0], a[1]); const q = inPic(p); return K.wayTo(S.ways, S.w, q[0], q[1]); } return [a, p]; };
function close() { if (S.pts.length < 3 && S.line.flat().length < 20) return void toast('Put at least three points around it.'); const e = piece(S.pts[0]), L = [...S.line.flat(), ...e]; S.pts = []; S.line = []; S.ways = null; put(fillOf(L)); emit('tools'); }
/** how far a press may be off, in points of the picture */
let V = null; const near = (px) => (px / (V ? V.S() : 1)) * S.k / (S.it ? Math.max(0.05, box(S.it, true).G.sc) : 1);
function down(e, X, Y, it0, two) {
  if (S.busy) return; if (!S.pic) { const o = target(hit(A.P, A.t, X, Y, A.media)); open(good(o) ? o : null); S.name = S.it ? nameOf(S.it) : ''; emit('tools'); if (S.it) select([S.it.id]); }
  const F = place(), p0 = F.from(X, Y), out = p0[0] < 0 || p0[1] < 0 || p0[0] >= S.w || p0[1] >= S.h, t = S.tool, sc = () => (V ? V.S() : 1);
  if (t === 'whole' || t === 'tap') return drag(e, { slop: 8, move: () => {}, up: (on1) => { if (on1 || two()) return; if (out) return void toast(S.it ? `Press on ${S.name}.` : 'Press on the picture.'); if (t === 'whole') return void whole(p0[0], p0[1]); const m = K.area(S.d, S.w, S.h, p0[0], p0[1], A.wand); put(m); } });
  /* the pen: a press is a point, a drag is a line drawn freely */ const first = S.pts[0]; if (S.pts.length > 1 && first && Math.hypot(p0[0] - first[0], p0[1] - first[1]) < near(touch() ? 26 : 12)) return drag(e, { slop: 8, move: () => {}, up: (on1) => !on1 && !two() && close() });
  let free = null; return drag(e, { slop: e.pointerType === 'mouse' ? 4 : 7, cancel: () => { S.free = null; redraw(); }, move: (dx, dy, m) => { if (two()) { S.free = null; free = null; return redraw(); } free = free || [p0]; for (const c of m.getCoalescedEvents && m.getCoalescedEvents().length ? m.getCoalescedEvents() : [m]) { const q = F.from(X + (c.clientX - e.clientX) / sc(), Y + (c.clientY - e.clientY) / sc()), l = free.at(-1); if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.5) free.push(q); } S.free = free; S.hover = null; redraw(); },
    up: () => { S.free = null; if (two()) return redraw(); if (free && free.length > 3) { if (S.pts.length) { S.line.push(piece(free[0]), free); S.pts.push(free[0], free.at(-1)); S.line.push(); S.ways = null; ready(); emit('tools'); return redraw(); } let L = free; const a = L[0], b = L.at(-1), len = L.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < Math.max(near(40), len * 0.3)) { if (snap) L = K.onEdges(L, edges(), S.w, S.h, Math.round(clamp(near(touch() ? 16 : 11), 4, 26))); return put(fillOf(L)); } S.pts = [a, b]; S.line = [free]; S.ways = null; ready(); emit('tools'); return redraw(); }
      let q = inPic(p0); if (snap) q = K.snapPoint(edges(), S.w, S.h, q[0], q[1], clamp(near(touch() ? 16 : 9), 3, 24)); if (S.pts.length) S.line.push(piece(q)); S.pts.push(q); S.ways = null; ready(); redraw(); emit('tools'); } });
}
/* ---- what is seen over the picture ---- */
function overlay(g, _, V9) {
  V = V9; if (!S || !S.pic) return; const F = place(), P = (p) => V.px(...F.to(p[0], p[1])), way = (L, shut) => { g.beginPath(); L.forEach((p) => g.lineTo(...P(p))); if (shut) g.closePath(); }, ink = (c, w = 1.8, d) => { g.setLineDash([]); g.strokeStyle = '#000b'; g.lineWidth = w + 2.4; g.stroke(); if (d) g.setLineDash(d); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
  g.save(); g.lineJoin = 'round'; if (S.it) { way([[0, 0], [S.w, 0], [S.w, S.h], [0, S.h]], true); g.strokeStyle = '#ffffff70'; g.lineWidth = 1; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]); }
  if (S.cs.length) { g.beginPath(); for (const L of S.cs) { L.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p)))); g.closePath(); } g.fillStyle = KEY + '4d'; g.fill('evenodd'); ink('#fff', 1.8, [7, 6]); }
  const c = S.sub ? '#ff8b7c' : KEY; if (S.free) { way(S.free); ink(c, 2.2); } if (S.line.length) { way(S.line.flat()); ink(c, 2.2); } if (S.pts.length && S.hover && !S.free) { const L = S.ways && snap ? K.wayTo(S.ways, S.w, ...inPic(S.hover)) : [S.pts.at(-1), S.hover]; way(L); ink('#ffffff', 1.4); }
  S.pts.forEach((p, i) => { const q = P(p); g.beginPath(); g.arc(q[0], q[1], i ? 4 : touch() ? 9 : 6.5, 0, 7); g.fillStyle = i ? '#fff' : c; g.fill(); g.strokeStyle = '#16171a'; g.lineWidth = 1.5; g.stroke(); }); g.restore();
}
/* ---- the bar ---- */
const say = () => { if (!S) return ''; if (S.busy) return S.busy + '…'; if (S.pts.length) return S.pts.length < 3 ? 'Go on around it' : 'Press the first point to close it'; return { whole: 'Press the object', tap: 'Press inside an area', pen: 'Press for points, or draw around it' }[S.tool]; };
function bar() {
  if (!S) return null;
  /* one line on every screen: the words go first when there is little room */ requestAnimationFrame(() => { const b = document.querySelector('.s9bar'); if (!b) return; b.classList.remove('tight', 'tiny', 'nano'); for (const c of ['tight', 'tiny', 'nano']) if (b.scrollWidth > b.clientWidth + 1) b.classList.add(c); });
  const t = (on1, ic, name, tip, f, c = '') => h('button.t3', { type: 'button', cls: (on1 ? 'on ' : '') + c, title: tip || name, 'aria-label': name, 'aria-pressed': String(!!on1), onclick: f }, ic && icon(ic), h('span', null, name)), pick = (k) => { S.tool = last = k; S.pts = []; S.line = []; S.ways = null; S.hover = null; emit('tools'); redraw(); }, change = S.was.length > 0 || S.pts.length > 0;
  return [h('div.s9g', null, TOOLS.map(([k, n, ic, tip]) => t(S.tool === k, ic, n, tip, () => pick(k), 'nm'))), h('i.bsep'), h('div.s9g', null, t(!S.sub, 'join2', 'Add', 'What you choose is added', () => { S.sub = false; emit('tools'); redraw(); }, 'sq'), t(S.sub, 'cut2', 'Subtract', 'What you choose is taken away', () => { S.sub = true; emit('tools'); redraw(); }, 'sq'), S.tool === 'pen' && t(snap, 'magnet', 'Snap to edge', 'The line sticks to the edges in the picture', () => { snap = !snap; S.ways = null; ready(); emit('tools'); redraw(); }, 'sq')),
    S.tool === 'tap' && h('label.smb', { title: 'More: it also takes colours that differ a little' }, h('span', null, 'Reach'), h('input', { type: 'range', min: 6, max: 120, value: String(A.wand), 'aria-label': 'Reach', style: { '--v': (A.wand - 6) / 1.14 + '%' }, oninput: (e) => { A.wand = +e.target.value; e.target.style.setProperty('--v', (A.wand - 6) / 1.14 + '%'); } })), h('i.bsep'), h('div.s9g', null, h('button.ib', { type: 'button', title: 'One step back', 'aria-label': 'One step back', disabled: !change, onclick: back }, icon('undo')), h('button.ib', { type: 'button', title: 'Start over', 'aria-label': 'Start over', disabled: !change && !(S.pic && some()), onclick: () => { if (!S.pic) return; S.was.push(S.sel.slice()); S.sel = new Uint8Array(S.w * S.h); S.pts = []; S.line = []; lines(); emit('tools'); } }, icon('trash')), h('button.ib', { type: 'button', title: 'Cancel', 'aria-label': 'Cancel', onclick: () => emit('mode', null) }, icon('x')), h('button.t3.key', { type: 'button', disabled: !!S.busy, onclick: done }, 'Done'))];
}
addMode('sel9', { free: true, done: false, whole: true, text: say, bar, down, overlay, leave() { S = null; redraw(); }, undo: () => { if (S.was.length || S.pts.length) back(); return true; }, enter: () => { if (S.pts.length > 2) close(); else done(); }, move(x, y) { if (!S || !S.pic || !S.pts.length) return; S.hover = place().from(x, y); redraw(); } });
/* ---- from the choice to a mask ---- */
const outlines = () => S.cs.map((L) => K.fewer(L, 0.4).flatMap((p) => [r4((p[0] / S.w) * 2 - 1), r4((p[1] / S.h) * 2 - 1)])).filter((c) => c.length > 7);
function done() {
  if (S.pts.length > 2) close(); if (!S.pic || !some()) return void toast('Nothing is chosen yet.'); const { it, then, edit, on: on9, w, h: h1 } = S, cs = outlines(); if (!cs.length) return void toast('That is too small.');
  if (then) { const G = it ? box(it, true).G : { hw: A.P.size[0] / 2, hh: A.P.size[1] / 2 }, reg = { kind: 'mask', x: M.r3(-G.hw), y: M.r3(-G.hh), w: M.r3(2 * G.hw), h: M.r3(2 * G.hh), mw: w, mh: h1, rle: D.rleEnc(Uint8Array.from(S.sel, (v) => (v ? 1 : 0))) }; emit('mode', null); return then(on9 || it, reg); }
  if (edit) { const m = M.byId(A.P, edit); emit('mode', null); if (!m) return; const C = cutOf(m); C.cs = cs; C.b = boxOf(cs); commit('Changed the mask'); select([m.id]); return; }
  if (S.spot) { emit('mode', null); return void spotOn(it, cs); }
  emit('mode', null); const m = make(it, cs, w, h1); menu(spot(m), [{ t: 'What goes inside?', off: true }, { t: 'A shape', i: 'shape', f: () => { openGroup(m); emit('library', 'shape'); } }, { t: 'Words', i: 'text', f: () => wordsIn(m) }, { t: 'A photo or a video', i: 'img', f: () => putMenu(spot(m), m) }, { t: 'An effect', i: 'fx', f: () => toEffect(m) }, '-', { t: 'Later', f: () => {} }]);
}
const spot = (m) => { const G = geom(A.P, m, A.t, A.media), b = document.getElementById('pic').getBoundingClientRect(), C = cutOf(m), u = (C.b[0] + C.b[2]) / 2, v = (C.b[1] + C.b[3]) / 2, k = b.width / A.P.size[0]; return { x: clamp(b.left + (G.X + u * G.hw * G.sc) * k - 90, 10, innerWidth - 220), y: clamp(b.top + (G.Y + v * G.hh * G.sc) * k - 60, 10, innerHeight - 330) }; };
const wordsIn = (m) => { newIn(m, { text: 'Your words', tx: {}, color: '#ffffff', size: 110 }, 'text'); const k = A.P.items.filter((x) => x.parent === m.id).at(-1); if (k) openGroup(m, k); };
/** the frame of the object, so that the mask fits in every size and turn */
function frameOf(it) { const [W, H] = A.P.size; if (it && canFollow({ type: 'shape', id: '' }, it)) { const N = base(A.P, it, clamp(A.t, it.start, it.end - 1e-3)), [a, b] = half(A.P, it, A.media); return { on: 1, start: it.start, end: it.end, space: it.space, depth: it.depth || 0, size: Math.max(4, Math.round(2 * a)), asp: r4(b / a), a: { x: N.X / W, y: N.Y / H, sc: N.sc, rot: N.rot, dz: N.dz || 0, rx: N.rx || 0, ry: N.ry || 0 } }; }
  const [s, e] = it ? [it.start, it.end] : newSpan(), G = it ? geom(A.P, it, A.t, A.media) : { X: W / 2, Y: H / 2, sc: 1, rot: 0, hw: W / 2, hh: H / 2 }; return { on: 0, start: s, end: e, space: 'screen', depth: 0, size: Math.round(2 * G.hw), asp: r4(G.hh / G.hw), a: { x: G.X / W, y: G.Y / H, sc: G.sc, rot: G.rot } }; }
function make(it, cs) { const F = frameOf(it), m = M.mkItem('shape', F.start, F.end, { name: it ? 'Mask on ' + nameOf(it).slice(0, 24) : 'Mask', shape: 'rect', space: F.space, depth: F.depth, size: F.size, cut: { cs, b: boxOf(cs), asp: F.asp, ...(F.on ? { on: 1, of: it.id } : {}) }, hold: { soft: 0 }, in: { k: 'none', d: 0.3 }, out: { k: 'none', d: 0.3 }, a: F.a }); A.P.items.push(m); if (F.on) follow([m], it.id, true); keepUp(A.P); select([m.id]); commit('Made a mask'); return m; }
/** a Spotlight on what was chosen: it goes along with the object, and everything else goes back */
function spotOn(it, cs) { const F = frameOf(it), W = A.P.size[0], b = Math.min(F.end, A.t + 4), a = Math.max(F.start, Math.min(A.t, F.end - 0.5)), m = M.mkItem('callout', a, Math.max(b, a + 0.5), { name: 'Spotlight' + (it ? ' on ' + nameOf(it).slice(0, 24) : ''), space: F.space, depth: F.depth, size: F.size, co: D.cleanCo({ kind: 'contrast' }), ar: { k: 'cut', cs, b: boxOf(cs), asp: F.asp, soft: 0, ...(F.on ? { on: 1, of: it.id } : {}) }, out: { k: 'fade', d: 0.4 }, a: F.a }); void W; A.P.items.push(m); if (F.on) follow([m], it.id, true); m.ar.space = m.space; m.space = 'screen'; select([m.id]); commit('Made a spotlight'); emit('tab', 'look'); return m; }
/** the mask becomes the place of an effect layer */
function toEffect(m) { const C = m.cut, L = M.mkItem('adj', m.start, m.end, { name: 'Effects, ' + m.name.toLowerCase(), space: m.space, depth: m.depth, size: m.size, a: { ...m.a }, ar: { k: 'cut', cs: C.cs, b: C.b, asp: C.asp, soft: 0.01, ...(C.on ? { on: 1, of: C.of } : {}) }, layers: [] }); L.in = { k: 'none', d: 0.3 }; L.out = { k: 'none', d: 0.3 }; if (m.fo) L.fo = m.fo; A.P.items = A.P.items.map((x) => (x === m ? L : x)); select([L.id]); commit('A mask for an effect'); emit('tab', 'fx'); toast('Choose an effect. It shows only inside the mask.', 4200); }
/** starts the tools. o.edit: a mask to change; o.then(it, region): gives the choice back instead of making a mask */
export function startSel(o = {}) { let it = o.it && M.wide(o.it) ? null : o.it || null; const m = o.edit && M.byId(A.P, o.edit); if (m) { it = objOf(A.P, m); if (!it || !cutOf(m).on) it = m; } else if (!o.it) { const L = items(); it = L.length === 1 && good(L[0]) ? L[0] : null; } if (A.playing) emit('stop'); if (A.space) emit('space3', false); if (A.inG && !(o.it || m)) emit('outgroup'); setMode(null); const S9 = { tool: o.tool || last, sub: false, edit: m ? m.id : null, then: o.then || null, spot: !!o.spot, on: o.it || null, cs: [], pts: [], line: [], was: [] }; setMode({ k: 'sel9' }); S = S9; if (it) { S.name = nameOf(it); if (m && it === m) openMask(m); else open(it, m ? cutOf(m) : null); select([m ? m.id : it.id]); } else if (o.it) open(null, null); emit('tools'); redraw(); }
/** a mask that belongs to nothing: the picture under it is what is worked on */
function openMask(m) { const C = cutOf(m), e = document.getElementById('pic'); open(m, C); const B = box(m, true), g = S.pic.getContext('2d', { willReadFrequently: true }), G = B.G, k = e.width / A.P.size[0], q = S.w / (2 * G.hw * G.sc); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S.w, S.h); g.translate(S.w / 2, S.h / 2); g.rotate((-G.rot * Math.PI) / 180); g.scale(q, q); g.translate(-G.X, -G.Y); g.drawImage(e, 0, 0, e.width, e.height, 0, 0, e.width / k, e.height / k); g.restore(); S.d = g.getImageData(0, 0, S.w, S.h).data; }
on('selpart', startSel);
/* ---- in the panel ---- */
export function cutSec(it, prop) {
  const C = cutOf(it), o = objOf(A.P, it), was = C.of && M.byId(A.P, C.of), t = o || was; return [sec(null, btn('Edit the mask', () => startSel({ edit: it.id }), 'full', 'mask'), hint('Its outline: add to it, take away from it, or draw it again.')), it.cut && insideSec(it),
    t && t !== it && sec('Goes along', tog('Linked to ' + nameOf(t).slice(0, 26), !!o, (v) => { if (v) { if (follow([it], t.id, true)) commit('Linked the mask'); } else unfollow([it]); }, 'It moves, turns, grows and fades together with it')), it.cut && prop && sec('Mask', prop(it, 'op'), gap())].filter(Boolean);
}
/* the way back works inside the tools too */
hooks.free = (it) => unfollow([it]);
hooks.cutSec = (it) => cutSec(it);
{ const more = hooks.undo; hooks.undo = () => { if (!S || !A.mode || A.mode.k !== 'sel9') return !!more && more(); back(); return true; }; }
