// Working on things directly on the preview: 3D models, pins and body parts, callouts, cut-outs, highlighted parts, lights and zoom areas.
import { KEY } from './look.js';
import { A, on, emit, select, commit, item, redraw, sceneI, sceneU } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import * as T3 from '../pack/model.js';
import { view_ as view, setEnv } from '../pack/env.js';
import { geom, pictureOf, cameraAt } from '../render/frame.js';
import { h, ib, icon, drag, toast, finger } from './dom.js';
import { sync, mkHL } from './make.js';
import * as Nodes from './nodes.js';
import { isReal, touch3, shotCam, ready3 } from '../render/stage3.js';
let V = null; // { px(x,y) -> screen, toP(event) -> project, S() -> scale, drawBar() } from the stage
export const useStage = (v) => { V = v; Nodes.useNodes(v, box, outlined); };
let line = null, rect = null, live3 = false, near = null; const r3 = M.r3, R = Math.PI / 180;
const tolOf = () => (finger() ? 24 : 12) / V.S();
A.tool3 = 'orbit'; A.wand = 40; A.area3 = -1;
export const isModel = (it) => !!(it && it.type === 'image' && it.m3 && !it.plate);
const setup = () => setEnv({ P: A.P, st: M.starts(A.P) });
/* ---- between the frame and an item's own space ---- */
/* ---- ways of working added by other files: { text, done, bar, down, wheel, pinch, … } ---- */
const MODES = {}; export const addMode = (k, o) => { MODES[k] = o; }; export const own = () => (A.mode && MODES[A.mode.k]) || null; export const stageS = () => V.S(); /** a project point on the screen */ export const where = (x, y) => { const q = V.px(x, y), b = document.querySelector('.stage canvas:last-of-type').getBoundingClientRect(); return [q[0] + b.left, q[1] + b.top]; };
/** screen: as it is seen, without the mirror. Highlighted parts are kept that way */
export const box = (it, screen) => { const G = geom(A.P, it, Math.max(it.start, Math.min(it.end - 1e-3, A.t)), A.media), a = G.rot * R, f = it.flip && !screen ? -1 : 1; return { G, f, to: (x, y) => { const X = f * x * G.sc, Y = y * G.sc; return [G.X + X * Math.cos(a) - Y * Math.sin(a), G.Y + X * Math.sin(a) + Y * Math.cos(a)]; }, from: (x, y) => { const X = x - G.X, Y = y - G.Y; return [(f * (X * Math.cos(a) + Y * Math.sin(a))) / G.sc, (-X * Math.sin(a) + Y * Math.cos(a)) / G.sc]; } }; };
const thin = (L, d) => { const o = []; for (const p of L) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= d) o.push(p); } return o; };
const ttOf = (it) => r3(Math.max(it.start, Math.min(it.end, A.t)) - it.start + (it.trim || 0));

/* ---- an outline is drawn by hand (Apple Pencil, finger) or set point by point (mouse) ---- */
let by = { touch: 'draw', mouse: 'points' }; try { by = { ...by, ...JSON.parse(localStorage.getItem('dc2-outline') || '{}') }; } catch { /* private window */ }
const outl = (m) => !!m && ((m.k === 'region' && m.how === 'lasso') || m.k === 'erase' || m.k === 'part'), way = () => by[finger() ? 'touch' : 'mouse'];
function setWay(v) { by[finger() ? 'touch' : 'mouse'] = v; try { localStorage.setItem('dc2-outline', JSON.stringify(by)); } catch { /* only for now */ } const m = A.mode; setMode({ ...(m.into || m), by: v }); }
const wayBar = (v) => h('div.seg.way', null, [['draw', 'pen', 'Draw'], ['points', 'nib', 'Pen tool']].map(([k, ic, t]) => h('button', { type: 'button', cls: v === k ? 'on' : '', onclick: () => v !== k && setWay(k) }, icon(ic), t)));
/** a finished outline from the pen tool, in project pixels */
function outlined(m, N) { const it = M.byId(A.P, m.id); if (!it) return setMode(null); const B = box(it, m.k === 'region' || m.k === 'co'), L = N.map((n) => { const p = B.from(n.x, n.y), i = B.from(n.x + n.ix, n.y + n.iy), o = B.from(n.x + n.ox, n.y + n.oy); return { x: r3(p[0]), y: r3(p[1]), ix: r3(i[0] - p[0]), iy: r3(i[1] - p[1]), ox: r3(o[0] - p[0]), oy: r3(o[1] - p[1]) }; }); keepOutline(it, m, L); }

/* ---- modes ---- */
const SAY = { region: { rect: 'Drag a box over the part', ellipse: 'Drag an oval over the part', lasso: 'Draw around the part', wand: 'Click a colour in the item' }, erase: { keep: 'Draw around what should stay', remove: 'Draw around what should go' }, part: 'Draw around the part that should move', mouth: 'Drag from between the lips to below the chin', redraw: 'Draw the mark again', area: 'Drag over the part the camera flies into', pins: 'Drag the pins', joint: 'Click where the part should bend', path: 'Click for corners, drag for curves', into: 'Click points around it, drag for curves', nodes: 'Drag points. Click the line to add one', pose: 'Drag a part to pose it', build: 'Drag a part to place it' };
export function modeText() { const m = A.mode; if (!m) return ''; if (MODES[m.k]) return MODES[m.k].text(m); if (m.k === 'co') { const it = M.byId(A.P, m.id); return it && it.co.kind === 'focus' ? 'Click the spots in order' : it && it.co.kind === 'text' ? 'Drag over each key word' : 'Draw around the part that stays clear'; } const s = m.into ? SAY.into : SAY[m.k]; return typeof s === 'string' ? s : s[m.how]; }
export function setMode(m) { if (outl(m) && (m.by || way()) === 'points') m = { k: 'path', nodes: [], id: m.id, into: m }; const old = own(); if (old && old.leave && m !== A.mode) old.leave(); if (A.mode && A.mode.k === 'co' && (!m || m.k !== 'co')) endCo(); A.mode = m; line = rect = null; if (m && m.id) { if (A.sel[0] !== m.id || A.sel.length !== 1) select([m.id]); const it = M.byId(A.P, m.id); if (it && it.co && m.k === 'co') { m.first = true; if (it.co.kind === 'focus') toast('Click each spot on the preview, then press Done.'); } } A.tool = 'pick'; redraw(); emit('tools'); }
function endCo() { const it = M.byId(A.P, A.mode.id); if (it && it.co && !A.mode.first) recentre(it); }
function recentre(it) { const c = it.co, L = c.pts.length ? c.pts : c.boxes.flatMap((b) => [[b.x, b.y], [b.x + b.w, b.y + b.h]]); if (!L.length) return; const xs = L.map((p) => p[0]), ys = L.map((p) => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2, B = box(it), [X, Y] = B.to(x, y); c.pts.forEach((p) => { p[0] = r3(p[0] - x); p[1] = r3(p[1] - y); }); c.boxes.forEach((b) => { b.x = r3(b.x - x); b.y = r3(b.y - y); }); it.a.x = r3(it.a.x + (X - B.G.X) / A.P.size[0]); it.a.y = r3(it.a.y + (Y - B.G.Y) / A.P.size[1]); }
export function edit() { const it = item(); return it && it.rig && it.rig.mode === 'place' && A.mode && ['pins', 'build'].includes(A.mode.k) ? it.id : null; }
on('sel', () => { if (A.mode && A.mode.id && A.sel[0] !== A.mode.id) { const m = A.mode; A.mode = null; if (m.k === 'co') { A.mode = m; endCo(); A.mode = null; } emit('tools'); } const it = item(); if (it && it.id !== near) { near = it.id; A.area3 = -1; if (it.type === 'char') { A.mode = { k: it.rig.mode === 'pose' ? 'pose' : 'build', id: it.id }; emit('tools'); } else if (it.rig && it.rig.kind === 'parts' && it.rig.parts.length) { A.mode = { k: 'pose', id: it.id }; emit('tools'); } else if (it.rig && Object.keys(it.rig.pins).length) { A.mode = { k: 'pins', id: it.id }; emit('tools'); } } if (!it) near = null; });
on('mode', setMode);

/* ---- the bar over the preview ---- */
const T3N = { orbit: 'Turn', pan: 'Move', zoom: 'Size', layer: 'Move the card' };
export function barParts() {
  if (A.mode && (A.mode.k === 'path' || A.mode.k === 'nodes')) { const p = A.mode.k === 'path', b = (t, f, c = '') => h('button.t3', { type: 'button', cls: c, onclick: f }, t); return [h('span', { style: { padding: '4px 10px', whiteSpace: 'nowrap' } }, modeText()), p ? A.mode.nodes.length > 0 && b('Undo point', () => { Nodes.removePoint(); emit('tools'); }) : [Nodes.hasPoint() && b('Corner or curve', Nodes.turnPoint), Nodes.hasPoint() && b('Remove point', Nodes.removePoint)], p && !A.mode.into && A.mode.nodes.length > 2 && b('Close it', () => Nodes.finish(true)), p && A.mode.into && wayBar('points'), !(p && A.mode.into && A.mode.nodes.length < 3) && h('button.btn.key', { type: 'button', onclick: () => (p ? Nodes.finish(false) : setMode(null)) }, 'Done'), p && A.mode.into && ib('x', 'Cancel', () => setMode(null))]; }
  if (own()) { const o = own(), it = M.byId(A.P, A.mode.id); return [h('span', { style: { padding: '4px 10px', whiteSpace: 'nowrap' } }, modeText()), it && o.bar && o.bar(it), o.done ? h('button.btn.key', { type: 'button', onclick: () => setMode(null) }, 'Done') : ib('x', 'Cancel', () => setMode(null))]; }
  if (A.mode) return [h('span', { style: { padding: '4px 10px', whiteSpace: 'nowrap' } }, modeText()), outl(A.mode) && wayBar('draw'), A.mode.how === 'wand' && h('input', { type: 'range', min: 4, max: 140, value: String(A.wand), title: 'How alike the colours must be', 'aria-label': 'Colour tolerance', style: { width: '90px', '--v': (A.wand - 4) / 1.36 + '%' }, oninput: (e) => { A.wand = +e.target.value; e.target.style.setProperty('--v', (A.wand - 4) / 1.36 + '%'); } }), ['pins', 'pose', 'build', 'co'].includes(A.mode.k) ? h('button.btn.key', { type: 'button', onclick: () => { const c = A.mode.k === 'co'; setMode(null); if (c) commit('Callout'); } }, 'Done') : ib('x', 'Cancel', () => setMode(null))];
  const it = item(); if (!isModel(it) || A.tool !== 'pick') return null; const r3d = isReal(it); if (!T3N[A.tool3] || (r3d && A.tool3 === 'layer')) A.tool3 = 'orbit'; const b = (k) => h('button.t3', { type: 'button', cls: A.tool3 === k ? 'on' : '', title: { orbit: 'Drag to turn the object', pan: 'Drag to move the object', zoom: 'Drag up or down, or scroll', layer: 'Move the whole picture of the object in the frame' }[k], onclick: () => { A.tool3 = k; emit('tools'); redraw(); } }, T3N[k]);
  return [b('orbit'), b('pan'), b('zoom'), !r3d && h('i.bsep'), !r3d && b('layer'), h('i.bsep'), h('button.t3', { type: 'button', title: 'Write and draw on the planes of this object', onclick: () => emit('deck', it) }, 'Write on it')];
}

/* ---- pointer down: returns true when it has been dealt with ---- */
export function down(e, x, y, two) {
  /* the Pencil draws, unless the pen tool was chosen for it */ if (e.pointerType === 'pen' && A.mode && A.mode.into && !A.mode.nodes.length && !A.mode.into.by) setMode({ ...A.mode.into, by: 'draw' });
  setup(); const m = A.mode, it = m && m.id ? M.byId(A.P, m.id) : item();
  if (m) {
    if (m.k === 'path' || m.k === 'nodes') return Nodes.down(e, x, y);
    if (m.k === 'joint' && it) { const c = it.cb && it.cb.parts.find((p) => p.id === A.part), B0 = box(it), hh = B0.G.hh; if (c) { const q = B0.from(x, y).map((v) => v / hh), el = view(it); D.cjSet(el, c, [...(c.joints || []).map((j) => { const d = D.cjDisp(c, j); return D.charGeo(c).L(d[0], d[1]); }), q]); sync(it); setMode({ k: 'build', id: it.id }); commit('Added a bend'); emit('sel'); } return true; }
    if (m.k === 'area') { rect = { x, y, w: 0, h: 0 }; const [W, H] = A.P.size; drag(e, { slop: 0, move: (dx, dy) => { const s = V.S(), w = Math.max(20, Math.abs(dx) / s, (Math.abs(dy) / s) * (W / H)), hh = (w * H) / W; rect = { x: dx < 0 ? x - w : x, y: dy < 0 ? y - hh : y, w, h: hh }; redraw(); }, up: () => { const q = rect, s = A.P.scenes.find((z) => z.id === m.scene); rect = null; if (s && q && q.w > 40) { s.out.area = { x: r3(q.x / W), y: r3(q.y / H), w: r3(q.w / W), h: r3(q.h / H) }; setMode(null); commit('Transition area'); } else redraw(); } }); return true; }
    if (!it) { setMode(null); return false; }
    if (MODES[m.k]) { MODES[m.k].down(e, x, y, it, two); return true; }
    if (m.k === 'region' && m.how === 'wand') { wand(it, x, y, m); return true; }
    if ((m.k === 'region' && m.how !== 'lasso') || m.k === 'mouth' || (m.k === 'co' && it.co.kind === 'text')) { rect = { x, y, w: 0, h: 0, oval: m.how === 'ellipse' }; drag(e, { slop: 0, move: (dx, dy) => { const s = V.S(); rect = { x: Math.min(x, x + dx / s), y: Math.min(y, y + dy / s), w: Math.abs(dx / s), h: Math.abs(dy / s), oval: rect.oval }; redraw(); }, up: () => { const q = rect; rect = null; redraw(); if (q.w < 6 || q.h < 6) return; const B = box(it, m.k !== 'mouth'), a = B.from(q.x, q.y), b = B.from(q.x + q.w, q.y + q.h), o = { x: r3(Math.min(a[0], b[0])), y: r3(Math.min(a[1], b[1])), w: r3(Math.abs(b[0] - a[0])), h: r3(Math.abs(b[1] - a[1])) }; if (m.k === 'mouth') { const hh = B.G.hh; it.rig.talk.box = [o.x / hh, o.y / hh, (o.x + o.w) / hh, (o.y + o.h) / hh].map(r3); it.rig.talk.on = true; setMode(null); commit('Marked the mouth'); if (!A.P.voice) toast('Add a voiceover, and the mouth follows it.'); } else if (m.k === 'co') { if (m.first) { it.co.boxes = []; m.first = false; } it.co.boxes.push(o); commit('Marked a word'); } else part(it, m, { kind: 'shape', k: m.how, ...o }); } }); return true; }
    if (m.k === 'co' && it.co.kind === 'focus') { const B = box(it), p = B.from(x, y).map(r3); if (m.first) { it.co.pts = []; m.first = false; } it.co.pts.push(p); commit('Added a spot'); return true; }
    if (['region', 'erase', 'part', 'redraw', 'co'].includes(m.k)) { line = [[x, y]]; drag(e, { slop: 0, move: (dx, dy, q) => { for (const c of q.getCoalescedEvents ? q.getCoalescedEvents() : [q]) line.push(V.toP(c)); redraw(); }, up: () => { const L = thin(line, 3 / V.S()); line = null; redraw(); if (L.length < 6) return; drawn(it, m, L); } }); return true; }
    if (m.k === 'pins') return pins(e, it, x, y); if (m.k === 'pose') return poseParts(e, it, x, y); if (m.k === 'build') return build(e, it, x, y);
  }
  if (!it) return lights(e, x, y); if (it.locked || A.t < it.start || A.t > it.end) return false;
  if (it.type === 'callout' && it.co) { const c = it.co, B = box(it), P = c.kind === 'label' ? [[c.tx, c.ty]] : c.kind === 'focus' ? c.pts : c.kind === 'contrast' && c.pts.length < 13 ? c.pts : []; const i = P.findIndex((p) => { const q = B.to(p[0], p[1]); return Math.hypot(q[0] - x, q[1] - y) < tolOf() * 1.3; }); if (i >= 0) { const p0 = [...P[i]]; drag(e, { move: (dx, dy) => { const s = V.S() * B.G.sc, a = -B.G.rot * R, X = dx / s, Y = dy / s, nx = r3(p0[0] + X * Math.cos(a) - Y * Math.sin(a)), ny = r3(p0[1] + X * Math.sin(a) + Y * Math.cos(a)); if (c.kind === 'label') { c.tx = nx; c.ty = ny; } else c.pts[i] = [nx, ny]; redraw(); }, up: (on) => on && commit('Moved a point') }); return true; } }
  if (isModel(it) && A.tool3 !== 'layer') return model(e, it, x, y, two);
  return false;
}
function part(it, m, region) { if (m.hl) { const q = (it.hl || []).find((z) => z.id === m.hl); if (q) q.region = region; } else it.hl = [...(it.hl || []), mkHL({ region, edge: 'trace', ov: 'none', spot: 'dim', din: 0.5 })]; setMode(null); commit('Highlighted a part'); }
function drawn(it, m, L) {
  const B = box(it, m.k === 'region' || m.k === 'co'), hh = B.G.hh, loc = L.map((p) => B.from(p[0], p[1]));
  if (m.k === 'redraw') { const c = [0, 1].map((k) => (Math.min(...L.map((p) => p[k])) + Math.max(...L.map((p) => p[k]))) / 2), o = B.from(c[0], c[1]); it.mk.pts = thin(loc, 4).map((p) => [r3(p[0] - o[0]), r3(p[1] - o[1])]); it.a.x = r3(it.a.x + (c[0] - B.G.X) / A.P.size[0]); it.a.y = r3(it.a.y + (c[1] - B.G.Y) / A.P.size[1]); setMode(null); commit('Drew the mark again'); return; }
  if (outl(m)) return keepOutline(it, m, Nodes.smooth(loc, 1.6 / V.S() / B.G.sc));
  if (m.k === 'co') { it.co.pts = thin(loc, 14 / B.G.sc).map((p) => p.map(r3)); recentre(it); m.first = true; A.mode = null; emit('tools'); commit('Drew the callout'); }
}
/** nodes: the outline in the item's own pixels */
function keepOutline(it, m, nodes) {
  const hh = box(it).G.hh, unit = Nodes.flat(nodes).map((p) => [r3(p[0] / hh), r3(p[1] / hh)]), N = Nodes.scaled(nodes, 1 / hh);
  if (m.k === 'region') part(it, m, { kind: 'path', nodes });
  else if (m.k === 'erase') { it.erase = it.erase || []; const q = m.er && it.erase.find((z) => z.id === m.er); if (q) { q.poly = unit; q.nodes = N; } else it.erase.push({ id: D.uid('er'), name: m.how === 'keep' ? 'Keep' : 'Remove', mode: m.how, on: true, feather: 2, poly: unit, nodes: N }); setMode(null); commit(m.how === 'keep' ? 'Cut out' : 'Removed a part'); }
  else if (m.k === 'part') { const c = D.partCentroid(unit), anchor = [c[0], r3(c[1] + (Math.max(...unit.map((p) => p[1])) - c[1]) * 0.75)], n = it.rig.parts.length + 1, id = D.uid('p'); it.rig.parts.push({ id, name: 'Part ' + n, poly: unit, anchor, parent: null }); it.rig = D.cleanRig(it.rig); it.rig.mode = 'pose'; A.part = id; setMode({ k: 'pose', id: it.id }); commit('Cut out a part'); toast('Drag it to turn it. The cross is its hinge: drag that to where it should turn.'); }
}
/** pick everything of one colour that hangs together */
function wand(it, x, y, m) {
  const B = box(it, true), [lx, ly] = B.from(x, y), { hw, hh } = B.G, src = pictureOf(A.P, it, ttOf(it), A.media, 640); if (!src || Math.abs(lx) > hw || Math.abs(ly) > hh) return toast('Click inside the picture.'); const w = 320, H = Math.max(8, Math.round((w * hh) / hw)), c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); if (it.flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(src, 0, 0, w, H); g.setTransform(1, 0, 0, 1, 0, 0); const d = g.getImageData(0, 0, w, H).data, bits = new Uint8Array(w * H), s = Math.min(w - 1, Math.floor(((lx + hw) / (2 * hw)) * w)) + Math.min(H - 1, Math.floor(((ly + hh) / (2 * hh)) * H)) * w, q = [s], o = s * 4, C = [d[o], d[o + 1], d[o + 2]], tol = A.wand * 2.2; bits[s] = 1; let n = 0;
  while (q.length) { const i = q.pop(), X = i % w; n++; for (const j of [X > 0 ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= bits.length || bits[j]) continue; const k = j * 4; if (d[k + 3] > 60 && Math.abs(d[k] - C[0]) + Math.abs(d[k + 1] - C[1]) + Math.abs(d[k + 2] - C[2]) < tol) { bits[j] = 1; q.push(j); } } }
  if (n < 12) return toast('That area is too small. Raise the slider and click again.'); part(it, m, { kind: 'mask', x: r3(-hw), y: r3(-hh), w: r3(2 * hw), h: r3(2 * hh), mw: w, mh: H, rle: D.rleEnc(bits) });
}

/* ---- pins on a picture ---- */
const pinPos = (it) => D.rigPose(it.rig, ttOf(it), A.t, it.rig.mode === 'place');
function pins(e, it, x, y) { const B = box(it), hh = B.G.hh, { pos, base } = pinPos(it); let k = null, bd = tolOf() * 1.5; for (const n in pos) { const q = B.to(pos[n][0] * hh, pos[n][1] * hh), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; k = n; } } if (!k) return false; const place = it.rig.mode === 'place', tt = ttOf(it); drag(e, { move: (dx, dy) => { const s = V.S(), p = B.from(x + dx / s, y + dy / s).map((v) => r3(v / hh)); if (place) it.rig.pins[k] = p; else { const L = (it.rig.keys[k] = it.rig.keys[k] || []), o = [tt, r3(p[0] - base[k][0]), r3(p[1] - base[k][1])], i = L.findIndex((q) => Math.abs(q[0] - tt) < 0.02); if (i >= 0) L[i] = o; else { if (!L.length && tt > 0.1) L.push([Math.max(0, r3(tt - 0.5)), 0, 0]); L.push(o); L.sort((a, b) => a[0] - b[0]); } } redraw(); }, up: (on) => on && commit(place ? 'Placed a pin' : 'Posed a pin') }); return true; }

/* ---- body parts ---- */
function xf(it) { setup(); return D.partXfs(view(it), ttOf(it), it.rig.mode === 'place' && it.type === 'char'); }
const inPoly = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i][1] > y !== L[j][1] > y && x < ((L[j][0] - L[i][0]) * (y - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
function parts(it) { const X = xf(it), B = box(it), hh = B.G.hh, z = (id) => { const q = it.cb && it.cb.parts.find((p) => p.id === id); return q ? q.z : 0; }; return it.rig.parts.map((p, i) => ({ p, z: it.cb ? z(p.id) : i, M: X[p.id], poly: p.poly.map((q) => { const a = D.MX.ap(X[p.id], q[0], q[1]); return B.to(a[0] * hh, a[1] * hh); }), an: ((a) => B.to(a[0] * hh, a[1] * hh))(D.MX.ap(X[p.id], p.anchor[0], p.anchor[1])) })).sort((a, b) => b.z - a.z); }
function poseParts(e, it, x, y) {
  const L = parts(it), rig = it.rig, cur = L.find((q) => q.p.id === A.part); if (cur && !it.cb && Math.hypot(cur.an[0] - x, cur.an[1] - y) < tolOf()) { const B = box(it), hh = B.G.hh; drag(e, { move: (dx, dy) => { const s = V.S(); cur.p.anchor = B.from(x + dx / s, y + dy / s).map((v) => r3(v / hh)); redraw(); }, up: (on) => on && commit('Moved a hinge') }); return true; }
  const q = L.find((z) => inPoly(z.poly, x, y)) || null; if (!q) { A.part = null; emit('sel'); return false; } if (A.part !== q.p.id) { A.part = q.p.id; emit('sel'); } const tt = ttOf(it), was = D.partPose(rig, q.p.id, tt)[0], a0 = Math.atan2(y - q.an[1], x - q.an[0]);
  drag(e, { move: (dx, dy) => { const s = V.S(); let r = ((Math.atan2(y + dy / s - q.an[1], x + dx / s - q.an[0]) - a0) / R) % 360; if (r > 180) r -= 360; if (r < -180) r += 360; key(rig, q.p.id, tt, r3(was + (it.flip ? -r : r))); redraw(); }, up: (on) => on && commit('Posed a part') }); return true;
}
/** a pose is one long clip of keys; other moves add to it */
function key(rig, id, tt, rot) { let c = rig.clips.find((z) => z.tg === id && z.k === 'keys'); if (!c) { c = { tg: id, k: 'keys', t: 0, d: 600, amt: 1, sp: 1, keys: [] }; if (tt > 0.15) c.keys.push([Math.max(0, r3(tt - 0.6)), 0, 0, 0]); rig.clips.push(c); } const u = r3(tt - c.t), k = c.keys.find((z) => Math.abs(z[0] - u) < 0.02); if (k) k[1] = rot; else { c.keys.push([u, rot, 0, 0]); c.keys.sort((a, b) => a[0] - b[0]); } }
function build(e, it, x, y) {
  const L = parts(it), B = box(it), hh = B.G.hh, cb = it.cb, cur = cb.parts.find((p) => p.id === A.part && p.img), s = V.S(), end = (l) => (on) => { if (on) commit(l); };
  if (cur && (cur.joints || []).length) { const G = D.charGeo(cur), J = cur.joints.map((j) => { const d = D.cjDisp(cur, j); return G.L(d[0], d[1]); }), i = J.findIndex((p) => { const q = B.to(p[0] * hh, p[1] * hh); return Math.hypot(q[0] - x, q[1] - y) < tolOf(); }); if (i >= 0) { drag(e, { move: (dx, dy) => { J[i] = B.from(x + dx / s, y + dy / s).map((v) => v / hh); D.cjSet(view(it), cur, J); sync(it); redraw(); }, up: end('Moved a bend') }); return true; } }
  if (cur) { const G = D.charGeo(cur), at = (p) => B.to(p[0] * hh, p[1] * hh), piv = at(G.piv), cor = at(G.L(1, 1)), top = G.L(0.5, 0), kn = at([top[0] + Math.sin(cur.rot * R) * 0.09, top[1] - Math.cos(cur.rot * R) * 0.09]), cen = at([cur.cx, cur.cy]), hitp = (q) => Math.hypot(q[0] - x, q[1] - y) < tolOf();
    if (hitp(piv)) { drag(e, { move: (dx, dy) => { const p = B.from(x + dx / s, y + dy / s); cur.piv = G.toImg(p[0] / hh, p[1] / hh).map(r3); sync(it); redraw(); }, up: end('Moved a hinge') }); return true; }
    if (hitp(cor)) { const h0 = cur.h, d0 = Math.hypot(x - cen[0], y - cen[1]) || 1; drag(e, { move: (dx, dy) => { cur.h = r3(Math.max(0.02, (h0 * Math.hypot(x + dx / s - cen[0], y + dy / s - cen[1])) / d0)); sync(it); redraw(); }, up: end('Resized a part') }); return true; }
    if (hitp(kn)) { const r0 = cur.rot, a0 = Math.atan2(y - cen[1], x - cen[0]); drag(e, { move: (dx, dy) => { cur.rot = r3(r0 + (Math.atan2(y + dy / s - cen[1], x + dx / s - cen[0]) - a0) / R); sync(it); redraw(); }, up: end('Turned a part') }); return true; } }
  const loc = B.from(x, y).map((v) => v / hh), q = cb.parts.filter((p) => p.img).sort((a, b) => b.z - a.z).find((p) => { const G = D.charGeo(p), uv = G.toImg(loc[0], loc[1]); if (uv[0] < 0 || uv[0] > 1 || uv[1] < 0 || uv[1] > 1) return false; const T = D.charTex(view(it), p); return !T || D.charAlpha(T, uv) > 20; }); if (!q) { if (A.part) { A.part = null; emit('sel'); return true; } return false; }
  if (A.part !== q.id) { A.part = q.id; emit('sel'); } const c0 = [q.cx, q.cy]; drag(e, { move: (dx, dy) => { const p = B.from(x + dx / s, y + dy / s).map((v) => v / hh); q.cx = r3(c0[0] + p[0] - loc[0]); q.cy = r3(c0[1] + p[1] - loc[1]); sync(it); redraw(); }, up: end('Moved a part') }); return true;
}

/* ---- 3D: an object is one thing. It is turned, moved and resized as a whole ---- */
const spin3 = (it, t, q, ex, ey, w) => (t === 'zoom' ? T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, w.dist * Math.exp(ey * 0.005))) }, A.auto) : T3.setView(it, A.t, { yaw: w.yaw - ex * 0.4, pitch: Math.max(-89.9, Math.min(89.9, w.pitch + ey * 0.4)) }, A.auto)), shifting = (t, q) => t === 'pan' || (t === 'orbit' && (q.shiftKey || q.buttons > 1)), done3 = (it, label) => { live3 = false; T3.tidy(it); commit(label); };
function model(e, it, x, y, two) {
  if (isReal(it) && ready3() && A.P.scenes[M.homeOf(A.P, it)].real) return model3(e, it, x, y, two);
  const G = geom(A.P, it, A.t, A.media), W = G.hw * 2 * G.sc, H = G.hh * 2 * G.sc, a = -G.rot * R, X0 = x - G.X, Y0 = y - G.Y, u = (X0 * Math.cos(a) - Y0 * Math.sin(a)) / W + 0.5, v = (X0 * Math.sin(a) + Y0 * Math.cos(a)) / H + 0.5; if (u < 0 || v < 0 || u > 1 || v > 1) return false; let lx = 0, ly = 0;
  drag(e, { move: (dx, dy, q) => { if (two()) return; live3 = true; const ex = dx - lx, ey = dy - ly, s = V.S(); lx = dx; ly = dy; const w = T3.viewAt(it, T3.timeIn(it, A.t)); if (shifting(A.tool3, q)) T3.setView(it, A.t, { x: w.x + ex / s / W, y: w.y + ey / s / H }, A.auto); else spin3(it, A.tool3, q, ex, ey, w); redraw(); emit('live'); }, up: (on) => { if (on) done3(it, '3D view'); else { live3 = false; redraw(); } } }); return true;
}
/** an object that stands in Real 3D: turn it, move it in its plane, make it bigger */
function model3(e, it, x, y, two) {
  const q0 = touch3(A.P, it, A.t, A.media, shotCam(A.P, sceneI(), A.t, 1, ...A.P.size), x, y), G = geom(A.P, it, A.t, A.media); if (!q0 && Math.hypot(x - G.X, y - G.Y) > G.hw * G.sc * 0.8) return false; let lx = 0, ly = 0; const v = M.valuesAt(it, A.t), f = Math.max(0.02, G.sc / Math.max(1e-3, v.sc));
  drag(e, { move: (dx, dy, q) => { if (two()) return; live3 = true; const ex = dx - lx, ey = dy - ly, s = V.S(); lx = dx; ly = dy; if (shifting(A.tool3, q)) { const at = M.frame(A.P, Math.max(it.start, Math.min(it.end, A.t))); M.setProp(it, 'x', at, r3(v.x + dx / s / f / A.P.size[0]), { auto: A.auto, start: it.start }); M.setProp(it, 'y', at, r3(v.y + dy / s / f / A.P.size[1]), { auto: A.auto, start: it.start }); } else spin3(it, A.tool3, q, ex, ey, T3.viewAt(it, T3.timeIn(it, A.t))); redraw(); emit('live'); },
    up: (on) => { if (on) return done3(it, 'Changed the 3D object'); live3 = false; if (!q0) select([]); redraw(); } }); return true;
}
/* one area of an object gets a colour of its own: press it */
addMode('area3', { text: () => 'Press the area you want to colour', done: true, down(e, x, y, it) {
  let i = -1; if (isReal(it) && ready3() && A.P.scenes[M.homeOf(A.P, it)].real) { const q = touch3(A.P, it, A.t, A.media, shotCam(A.P, sceneI(), A.t, 1, ...A.P.size), x, y); i = q ? q.part : -1; } else { const B = box(it), p = B.from(x, y); i = T3.pickPart(view(it), T3.timeIn(it, A.t), p[0] / B.G.hw / 2 + 0.5, p[1] / B.G.hh / 2 + 0.5); }
  if (i < 0) return toast('Press on the object itself.'); it.m3.col = it.m3.col || {}; if (!it.m3.col[i]) { it.m3.col[i] = A.col3 || '#f2b705'; commit('Coloured an area'); } A.area3 = i; emit('sel'); } });
let wt = 0; export function wheel(e) { const q = own(); if (q && q.wheel) { const t = M.byId(A.P, A.mode.id); if (t) q.wheel(e, t); return true; } const it = item(); if (!isModel(it) || A.tool3 === 'layer' || A.mode || e.ctrlKey || e.metaKey || A.t < it.start || A.t > it.end) return false; const f = Math.exp(Math.max(-150, Math.min(150, e.deltaY)) * 0.0014); T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, T3.viewAt(it, T3.timeIn(it, A.t)).dist * f)) }, A.auto); redraw(); emit('live'); clearTimeout(wt); wt = setTimeout(() => { T3.tidy(it); commit('3D view'); }, 350); return true; }
/** two fingers on a model: bring it closer */
export function pinch3(it, d0, k) { if (!isModel(it) || A.tool3 === 'layer') return false; T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, d0 / k)) }, A.auto); return true; }
export const dist3 = (it) => T3.viewAt(it, T3.timeIn(it, A.t)).dist;
export const turning = () => live3;

/* ---- lights ---- */
const lit = () => { const s = A.P.scenes[sceneI()]; return s.lights && s.lights.on && !A.sel.length ? s : null; };
function lightPos(s, L) { setEnv({ P: A.P, st: M.starts(A.P) }); const c = cameraAt(A.P, s, sceneU()), d = 1 - 1 / c.s, den = Math.max(0.05, 1 + L.z - d), sl = (1 + L.z) / den, [w, hh] = A.P.size; let X = w / 2 - ((c.cx - 0.5) * w) / den + sl * (L.x * w - w / 2), Y = hh / 2 - ((c.cy - 0.5) * hh) / den + sl * (L.y * hh - hh / 2); if (c.M) { const x = c.M[0] * X + c.M[2] * Y + c.M[4]; Y = c.M[1] * X + c.M[3] * Y + c.M[5]; X = x; } return [X, Y, sl]; }
function lights(e, x, y) { const s = lit(); if (!s) return false; for (const L of s.lights.list) { const [X, Y, k] = lightPos(s, L); if (Math.hypot(X - x, Y - y) > tolOf() * 1.4) continue; A.light = L.id; const a = [L.x, L.y]; emit('sel'); drag(e, { move: (dx, dy) => { const z = V.S() * k; L.x = r3(a[0] + dx / z / A.P.size[0]); L.y = r3(a[1] + dy / z / A.P.size[1]); redraw(); emit('live'); }, up: (on) => on && commit('Moved a light') }); return true; } return false; }

/* ---- what is drawn over the preview ---- */
export function overlay(g) { { const q = own(), t = q && q.overlay && M.byId(A.P, A.mode.id); if (t) q.overlay(g, t, V); }
  const P = (p) => V.px(p[0], p[1]), dot = (p, c = '#fff', r = 6, t) => { const q = P(p); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = '#16171a'; g.lineWidth = 1.5; g.stroke(); if (t != null) { g.fillStyle = '#16171a'; g.font = '700 11px "Hanken Grotesk",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, q[0], q[1] + 0.5); } }, path = (L, c = KEY, close, w = 2) => { g.beginPath(); L.forEach((p) => g.lineTo(...P(p))); if (close) g.closePath(); g.strokeStyle = '#000a'; g.lineWidth = w + 2.5; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  if (rect) { const q = [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h]]; if (rect.oval) { const L = []; for (let i = 0; i < 40; i++) L.push([rect.x + rect.w / 2 + (Math.cos((i / 40) * 6.283) * rect.w) / 2, rect.y + rect.h / 2 + (Math.sin((i / 40) * 6.283) * rect.h) / 2]); path(L, KEY, true); } else path(q, KEY, true); }
  if (line) { path(line, KEY, A.mode && A.mode.k !== 'redraw', 2.5); if (outl(A.mode) && line.length > 5) { g.fillStyle = KEY + '2b'; g.fill(); } } const m = A.mode, it = m && m.id ? M.byId(A.P, m.id) : item(); if (m && m.k === 'area') { const s = A.P.scenes.find((z) => z.id === m.scene), a = s && s.out.area, [w, hh] = A.P.size; if (a && !rect) path([[a.x * w, a.y * hh], [(a.x + a.w) * w, a.y * hh], [(a.x + a.w) * w, (a.y + a.h) * hh], [a.x * w, (a.y + a.h) * hh]], KEY, true); }
  Nodes.overlay(g); const s = lit(); if (s) for (const L of s.lights.list) { const [X, Y] = lightPos(s, L); dot([X, Y], L.c, A.light === L.id ? 11 : 8); if (A.light === L.id) { const q = P([X, Y]); g.beginPath(); g.arc(q[0], q[1], 16, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); } }
  if (!it || A.t < it.start || A.t > it.end) return; setup();
  if (it.type === 'callout' && it.co) { const B = box(it), c = it.co; if (c.kind === 'label') dot(B.to(c.tx, c.ty), KEY, 7); if (c.kind === 'focus') { path(c.pts.map((p) => B.to(p[0], p[1])), KEY + '99'); c.pts.forEach((p, i) => dot(B.to(p[0], p[1]), KEY, 10, i + 1)); } if (c.kind === 'contrast' && c.pts.length < 13) c.pts.forEach((p) => dot(B.to(p[0], p[1]), '#fff', 5)); }
  if (!m || !it.rig) return; const B = box(it), hh = B.G.hh;
  if (m.k === 'pins') { const { pos } = pinPos(it), at = (n) => B.to(pos[n][0] * hh, pos[n][1] * hh), par = { head: 'neck', neck: 'chest', chest: 'hips', shL: 'chest', elL: 'shL', haL: 'elL', shR: 'chest', elR: 'shR', haR: 'elR', knL: 'hips', ftL: 'knL', knR: 'hips', ftR: 'knR' }; for (const n in pos) if (pos[par[n]]) path([at(n), at(par[n])], '#ffffffb0', false, 1.5); for (const n in pos) dot(at(n), /L$/.test(n) ? '#f0a93b' : /R$/.test(n) ? '#59c6e8' : '#fff', it.rig.keys[n] ? 8 : 6); }
  if (m.k === 'pose') for (const q of parts(it)) { const on_ = q.p.id === A.part; path(q.poly, on_ ? KEY : '#ffffff70', true, on_ ? 2 : 1); if (on_) dot(q.an, KEY, 6); }
  if (m.k === 'build') { const c = it.cb.parts.find((p) => p.id === A.part && p.img); if (c) { const G = D.charGeo(c), at = (p) => B.to(p[0] * hh, p[1] * hh), top = G.L(0.5, 0), kn = [top[0] + Math.sin(c.rot * R) * 0.09, top[1] - Math.cos(c.rot * R) * 0.09]; path(G.poly.map(at), KEY, true); path([at(top), at(kn)], '#fff', false, 1.5); dot(at(kn), KEY, 7); dot(at(G.L(1, 1)), '#fff', 6); for (const j of c.joints || []) { const q = D.cjDisp(c, j); dot(at(G.L(q[0], q[1])), '#59c6e8', 6); } const p = P(at(G.piv)); g.strokeStyle = '#16171a'; g.lineWidth = 5; const X = () => { g.beginPath(); g.moveTo(p[0] - 8, p[1]); g.lineTo(p[0] + 8, p[1]); g.moveTo(p[0], p[1] - 8); g.lineTo(p[0], p[1] + 8); g.stroke(); }; X(); g.strokeStyle = KEY; g.lineWidth = 2; X(); } }
}
