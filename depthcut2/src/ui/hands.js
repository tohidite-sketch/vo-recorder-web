// Working on things directly on the preview: 3D models, pins and body parts, callouts, cut-outs, highlighted parts, lights and zoom areas.
import { A, on, emit, select, commit, item, redraw, sceneI, sceneU } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import * as T3 from '../pack/model.js';
import { view_ as view, setEnv } from '../pack/env.js';
import { geom, pictureOf, cameraAt } from '../render/frame.js';
import { h, ib, drag, toast, touch } from './dom.js';
import { sync, mkHL } from './make.js';
let V = null; // { px(x,y) -> screen, toP(event) -> project, S() -> scale, drawBar() } from the stage
export const useStage = (v) => { V = v; };
let line = null, rect = null, live3 = false, near = null; const r3 = M.r3, R = Math.PI / 180;
const tolOf = () => (touch() ? 24 : 12) / V.S();
A.tool3 = 'orbit'; A.wand = 40; A.part3 = -1;
export const isModel = (it) => !!(it && it.type === 'image' && it.m3 && !it.plate);
const setup = () => setEnv({ P: A.P, st: M.starts(A.P) });
/* ---- between the frame and an item's own space ---- */
const box = (it) => { const G = geom(A.P, it, Math.max(it.start, Math.min(it.end - 1e-3, A.t)), A.media), a = G.rot * R; return { G, to: (x, y) => { const X = x * G.sc, Y = y * G.sc; return [G.X + X * Math.cos(a) - Y * Math.sin(a), G.Y + X * Math.sin(a) + Y * Math.cos(a)]; }, from: (x, y) => { const X = x - G.X, Y = y - G.Y; return [(X * Math.cos(a) + Y * Math.sin(a)) / G.sc, (-X * Math.sin(a) + Y * Math.cos(a)) / G.sc]; } }; };
const thin = (L, d) => { const o = []; for (const p of L) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= d) o.push(p); } return o; };
const ttOf = (it) => r3(Math.max(it.start, Math.min(it.end, A.t)) - it.start + (it.trim || 0));

/* ---- modes ---- */
const SAY = { region: { rect: 'Drag a box over the part', ellipse: 'Drag an oval over the part', lasso: 'Draw around the part', wand: 'Click a colour in the item' }, erase: { keep: 'Draw around what should stay', remove: 'Draw around what should go' }, part: 'Draw around the part that should move', mouth: 'Drag from between the lips to below the chin', redraw: 'Draw the mark again', area: 'Drag over the part the camera flies into', pins: 'Drag the pins', pose: 'Drag a part to pose it', build: 'Drag a part to place it' };
export function modeText() { const m = A.mode; if (!m) return ''; if (m.k === 'co') { const it = M.byId(A.P, m.id); return it && it.co.kind === 'focus' ? 'Click the spots in order' : it && it.co.kind === 'text' ? 'Drag over each key word' : 'Draw around the part that stays clear'; } const s = SAY[m.k]; return typeof s === 'string' ? s : s[m.how]; }
export function setMode(m) { if (A.mode && A.mode.k === 'co' && (!m || m.k !== 'co')) endCo(); A.mode = m; line = rect = null; if (m && m.id) { if (A.sel[0] !== m.id || A.sel.length !== 1) select([m.id]); const it = M.byId(A.P, m.id); if (it && it.co && m.k === 'co') { m.first = true; if (it.co.kind === 'focus') toast('Click each spot on the preview, then press Done.'); } } A.tool = 'pick'; redraw(); emit('tools'); }
function endCo() { const it = M.byId(A.P, A.mode.id); if (it && it.co && !A.mode.first) recentre(it); }
function recentre(it) { const c = it.co, L = c.pts.length ? c.pts : c.boxes.flatMap((b) => [[b.x, b.y], [b.x + b.w, b.y + b.h]]); if (!L.length) return; const xs = L.map((p) => p[0]), ys = L.map((p) => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2, B = box(it), [X, Y] = B.to(x, y); c.pts.forEach((p) => { p[0] = r3(p[0] - x); p[1] = r3(p[1] - y); }); c.boxes.forEach((b) => { b.x = r3(b.x - x); b.y = r3(b.y - y); }); it.a.x = r3(it.a.x + (X - B.G.X) / A.P.size[0]); it.a.y = r3(it.a.y + (Y - B.G.Y) / A.P.size[1]); }
export function edit() { const it = item(); return it && it.rig && it.rig.mode === 'place' && A.mode && ['pins', 'build'].includes(A.mode.k) ? it.id : null; }
on('sel', () => { if (A.mode && A.mode.id && A.sel[0] !== A.mode.id) { const m = A.mode; A.mode = null; if (m.k === 'co') { A.mode = m; endCo(); A.mode = null; } emit('tools'); } const it = item(); if (it && it.id !== near) { near = it.id; A.part3 = -1; if (it.type === 'char') { A.mode = { k: it.rig.mode === 'pose' ? 'pose' : 'build', id: it.id }; emit('tools'); } else if (it.rig && it.rig.kind === 'parts' && it.rig.parts.length) { A.mode = { k: 'pose', id: it.id }; emit('tools'); } else if (it.rig && Object.keys(it.rig.pins).length) { A.mode = { k: 'pins', id: it.id }; emit('tools'); } } if (!it) near = null; });
on('mode', setMode);

/* ---- the bar over the preview ---- */
const T3N = { orbit: 'Orbit', pan: 'Pan', zoom: 'Zoom', move: 'Move', rotate: 'Rotate', size: 'Size', layer: 'Layer' };
export function barParts() {
  if (A.mode) return [h('span', { style: { padding: '4px 10px', whiteSpace: 'nowrap' } }, modeText()), A.mode.how === 'wand' && h('input', { type: 'range', min: 4, max: 140, value: String(A.wand), title: 'How alike the colours must be', 'aria-label': 'Colour tolerance', style: { width: '90px', '--v': (A.wand - 4) / 1.36 + '%' }, oninput: (e) => { A.wand = +e.target.value; e.target.style.setProperty('--v', (A.wand - 4) / 1.36 + '%'); } }), ['pins', 'pose', 'build', 'co'].includes(A.mode.k) ? h('button.btn.key', { type: 'button', onclick: () => { const c = A.mode.k === 'co'; setMode(null); if (c) commit('Callout'); } }, 'Done') : ib('x', 'Cancel', () => setMode(null))];
  const it = item(); if (!isModel(it) || A.tool !== 'pick') return null; const b = (k) => h('button.t3', { type: 'button', cls: A.tool3 === k ? 'on' : '', title: { orbit: 'Drag to turn', pan: 'Drag to shift the picture', zoom: 'Drag up or down, or scroll', move: 'Move one object', rotate: 'Turn one object', size: 'Resize one object', layer: 'Move the whole item in the frame' }[k], onclick: () => { A.tool3 = k; emit('tools'); redraw(); } }, T3N[k]);
  return [b('orbit'), b('pan'), b('zoom'), h('i.bsep'), b('move'), b('rotate'), b('size'), h('i.bsep'), b('layer')];
}

/* ---- pointer down: returns true when it has been dealt with ---- */
export function down(e, x, y, two) {
  setup(); const m = A.mode, it = m && m.id ? M.byId(A.P, m.id) : item();
  if (m) {
    if (m.k === 'area') { rect = { x, y, w: 0, h: 0 }; const [W, H] = A.P.size; drag(e, { slop: 0, move: (dx, dy) => { const s = V.S(), w = Math.max(20, Math.abs(dx) / s, (Math.abs(dy) / s) * (W / H)), hh = (w * H) / W; rect = { x: dx < 0 ? x - w : x, y: dy < 0 ? y - hh : y, w, h: hh }; redraw(); }, up: () => { const q = rect, s = A.P.scenes.find((z) => z.id === m.scene); rect = null; if (s && q && q.w > 40) { s.out.area = { x: r3(q.x / W), y: r3(q.y / H), w: r3(q.w / W), h: r3(q.h / H) }; setMode(null); commit('Transition area'); } else redraw(); } }); return true; }
    if (!it) { setMode(null); return false; }
    if (m.k === 'region' && m.how === 'wand') { wand(it, x, y, m); return true; }
    if ((m.k === 'region' && m.how !== 'lasso') || m.k === 'mouth' || (m.k === 'co' && it.co.kind === 'text')) { rect = { x, y, w: 0, h: 0, oval: m.how === 'ellipse' }; drag(e, { slop: 0, move: (dx, dy) => { const s = V.S(); rect = { x: Math.min(x, x + dx / s), y: Math.min(y, y + dy / s), w: Math.abs(dx / s), h: Math.abs(dy / s), oval: rect.oval }; redraw(); }, up: () => { const q = rect; rect = null; redraw(); if (q.w < 6 || q.h < 6) return; const B = box(it), a = B.from(q.x, q.y), b = B.from(q.x + q.w, q.y + q.h), o = { x: r3(Math.min(a[0], b[0])), y: r3(Math.min(a[1], b[1])), w: r3(Math.abs(b[0] - a[0])), h: r3(Math.abs(b[1] - a[1])) }; if (m.k === 'mouth') { const hh = B.G.hh; it.rig.talk.box = [o.x / hh, o.y / hh, (o.x + o.w) / hh, (o.y + o.h) / hh].map(r3); it.rig.talk.on = true; setMode(null); commit('Marked the mouth'); if (!A.P.voice) toast('Add a voiceover, and the mouth follows it.'); } else if (m.k === 'co') { if (m.first) { it.co.boxes = []; m.first = false; } it.co.boxes.push(o); commit('Marked a word'); } else part(it, m, { kind: 'shape', k: m.how, ...o }); } }); return true; }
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
  const B = box(it), hh = B.G.hh, loc = L.map((p) => B.from(p[0], p[1]));
  if (m.k === 'redraw') { const c = [0, 1].map((k) => (Math.min(...L.map((p) => p[k])) + Math.max(...L.map((p) => p[k]))) / 2), o = B.from(c[0], c[1]); it.mk.pts = thin(loc, 4).map((p) => [r3(p[0] - o[0]), r3(p[1] - o[1])]); it.a.x = r3(it.a.x + (c[0] - B.G.X) / A.P.size[0]); it.a.y = r3(it.a.y + (c[1] - B.G.Y) / A.P.size[1]); setMode(null); commit('Drew the mark again'); return; }
  const poly = thin(loc, Math.max(4, hh * 0.012)), unit = poly.map((p) => [r3(p[0] / hh), r3(p[1] / hh)]);
  if (m.k === 'region') part(it, m, { kind: 'path', nodes: poly.map((p) => ({ x: r3(p[0]), y: r3(p[1]), ix: 0, iy: 0, ox: 0, oy: 0 })) });
  else if (m.k === 'erase') { it.erase = it.erase || []; const q = m.er && it.erase.find((z) => z.id === m.er); if (q) q.poly = unit; else it.erase.push({ id: D.uid('er'), name: m.how === 'keep' ? 'Keep' : 'Remove', mode: m.how, on: true, feather: 2, poly: unit }); setMode(null); commit(m.how === 'keep' ? 'Cut out' : 'Removed a part'); }
  else if (m.k === 'part') { const c = D.partCentroid(unit), anchor = [c[0], r3(c[1] + (Math.max(...unit.map((p) => p[1])) - c[1]) * 0.75)], n = it.rig.parts.length + 1, id = D.uid('p'); it.rig.parts.push({ id, name: 'Part ' + n, poly: unit, anchor, parent: null }); it.rig = D.cleanRig(it.rig); it.rig.mode = 'pose'; A.part = id; setMode({ k: 'pose', id: it.id }); commit('Cut out a part'); toast('Drag it to turn it. The cross is its hinge: drag that to where it should turn.'); }
  else if (m.k === 'co') { it.co.pts = thin(loc, 14 / B.G.sc).map((p) => p.map(r3)); recentre(it); m.first = true; A.mode = null; emit('tools'); commit('Drew the callout'); }
}
/** pick everything of one colour that hangs together */
function wand(it, x, y, m) {
  const B = box(it), [lx, ly] = B.from(x, y), { hw, hh } = B.G, src = pictureOf(A.P, it, ttOf(it), A.media, 640); if (!src || Math.abs(lx) > hw || Math.abs(ly) > hh) return toast('Click inside the picture.'); const w = 320, H = Math.max(8, Math.round((w * hh) / hw)), c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, H); const d = g.getImageData(0, 0, w, H).data, bits = new Uint8Array(w * H), s = Math.min(w - 1, Math.floor(((lx + hw) / (2 * hw)) * w)) + Math.min(H - 1, Math.floor(((ly + hh) / (2 * hh)) * H)) * w, q = [s], o = s * 4, C = [d[o], d[o + 1], d[o + 2]], tol = A.wand * 2.2; bits[s] = 1; let n = 0;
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
  drag(e, { move: (dx, dy) => { const s = V.S(); let r = ((Math.atan2(y + dy / s - q.an[1], x + dx / s - q.an[0]) - a0) / R) % 360; if (r > 180) r -= 360; if (r < -180) r += 360; key(rig, q.p.id, tt, r3(was + r)); redraw(); }, up: (on) => on && commit('Posed a part') }); return true;
}
/** a pose is one long clip of keys; other moves add to it */
function key(rig, id, tt, rot) { let c = rig.clips.find((z) => z.tg === id && z.k === 'keys'); if (!c) { c = { tg: id, k: 'keys', t: 0, d: 600, amt: 1, sp: 1, keys: [] }; if (tt > 0.15) c.keys.push([Math.max(0, r3(tt - 0.6)), 0, 0, 0]); rig.clips.push(c); } const u = r3(tt - c.t), k = c.keys.find((z) => Math.abs(z[0] - u) < 0.02); if (k) k[1] = rot; else { c.keys.push([u, rot, 0, 0]); c.keys.sort((a, b) => a[0] - b[0]); } }
function build(e, it, x, y) {
  const L = parts(it), B = box(it), hh = B.G.hh, cb = it.cb, cur = cb.parts.find((p) => p.id === A.part && p.img), s = V.S(), end = (l) => (on) => { if (on) commit(l); };
  if (cur) { const G = D.charGeo(cur), at = (p) => B.to(p[0] * hh, p[1] * hh), piv = at(G.piv), cor = at(G.L(1, 1)), top = G.L(0.5, 0), kn = at([top[0] + Math.sin(cur.rot * R) * 0.09, top[1] - Math.cos(cur.rot * R) * 0.09]), cen = at([cur.cx, cur.cy]), hitp = (q) => Math.hypot(q[0] - x, q[1] - y) < tolOf();
    if (hitp(piv)) { drag(e, { move: (dx, dy) => { const p = B.from(x + dx / s, y + dy / s); cur.piv = G.toImg(p[0] / hh, p[1] / hh).map(r3); sync(it); redraw(); }, up: end('Moved a hinge') }); return true; }
    if (hitp(cor)) { const h0 = cur.h, d0 = Math.hypot(x - cen[0], y - cen[1]) || 1; drag(e, { move: (dx, dy) => { cur.h = r3(Math.max(0.02, (h0 * Math.hypot(x + dx / s - cen[0], y + dy / s - cen[1])) / d0)); sync(it); redraw(); }, up: end('Resized a part') }); return true; }
    if (hitp(kn)) { const r0 = cur.rot, a0 = Math.atan2(y - cen[1], x - cen[0]); drag(e, { move: (dx, dy) => { cur.rot = r3(r0 + (Math.atan2(y + dy / s - cen[1], x + dx / s - cen[0]) - a0) / R); sync(it); redraw(); }, up: end('Turned a part') }); return true; } }
  const loc = B.from(x, y).map((v) => v / hh), q = cb.parts.filter((p) => p.img).sort((a, b) => b.z - a.z).find((p) => { const G = D.charGeo(p), uv = G.toImg(loc[0], loc[1]); if (uv[0] < 0 || uv[0] > 1 || uv[1] < 0 || uv[1] > 1) return false; const T = D.charTex(view(it), p); return !T || D.charAlpha(T, uv) > 20; }); if (!q) { if (A.part) { A.part = null; emit('sel'); return true; } return false; }
  if (A.part !== q.id) { A.part = q.id; emit('sel'); } const c0 = [q.cx, q.cy]; drag(e, { move: (dx, dy) => { const p = B.from(x + dx / s, y + dy / s).map((v) => v / hh); q.cx = r3(c0[0] + p[0] - loc[0]); q.cy = r3(c0[1] + p[1] - loc[1]); sync(it); redraw(); }, up: end('Moved a part') }); return true;
}

/* ---- 3D ---- */
function model(e, it, x, y, two) {
  const G = geom(A.P, it, A.t, A.media), W = G.hw * 2 * G.sc, H = G.hh * 2 * G.sc, a = -G.rot * R, X0 = x - G.X, Y0 = y - G.Y, u = (X0 * Math.cos(a) - Y0 * Math.sin(a)) / W + 0.5, v = (X0 * Math.sin(a) + Y0 * Math.cos(a)) / H + 0.5; if (u < 0 || v < 0 || u > 1 || v > 1) return false;
  const obj = ['move', 'rotate', 'size'].includes(A.tool3), el = view(it), tt = T3.timeIn(it, A.t); let i = A.part3; if (obj) { const p = T3.pickPart(el, tt, u, v); if (p >= 0 && p !== i) { i = A.part3 = p; emit('sel'); } } let lx = 0, ly = 0;
  drag(e, { move: (dx, dy, q) => { if (two()) return; live3 = true; const ex = dx - lx, ey = dy - ly, s = V.S(); lx = dx; ly = dy; const w = T3.viewAt(it, T3.timeIn(it, A.t)), t = A.tool3, pan = t === 'pan' || ((t === 'orbit' || t === 'rotate') && (q.shiftKey || q.buttons > 1)) || (t === 'move' && i < 0);
    if (obj && i >= 0) { if (t === 'move') T3.movePart(it, i, A.t, (ex / s / W) * 2, (ey / s / H) * 2, A.auto); else if (t === 'rotate') T3.turnPart(it, i, A.t, ex * 0.6, ey * 0.6, A.auto); else T3.setPart(it, i, A.t, { s: Math.max(0.01, Math.min(50, T3.partAt(it, i, T3.timeIn(it, A.t)).s * Math.exp(-ey * 0.006))) }, A.auto); }
    else if (pan) T3.setView(it, A.t, { x: w.x + ex / s / W, y: w.y + ey / s / H }, A.auto); else if (t === 'zoom' || t === 'size') T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, w.dist * Math.exp(ey * 0.005))) }, A.auto); else T3.setView(it, A.t, { yaw: w.yaw - ex * 0.4, pitch: Math.max(-89.9, Math.min(89.9, w.pitch + ey * 0.4)) }, A.auto); redraw(); emit('live'); },
  up: (on) => { live3 = false; if (on) { T3.tidy(it); commit(obj && i >= 0 ? '3D object' : '3D view'); return; } const p = T3.pickPart(el, tt, u, v); if (p !== A.part3) { A.part3 = p; if (p >= 0 && !obj) A.tool3 = 'move'; if (p < 0 && obj) A.tool3 = 'orbit'; const I = T3.modelOf(it).info; toast(p >= 0 ? `Picked ${I.parts[p].name}. Drag it to move it.` : 'Whole model.'); emit('tools'); emit('sel'); } redraw(); } }); return true;
}
let wt = 0; export function wheel(e) { const it = item(); if (!isModel(it) || A.tool3 === 'layer' || A.mode || e.ctrlKey || e.metaKey || A.t < it.start || A.t > it.end) return false; const f = Math.exp(Math.max(-150, Math.min(150, e.deltaY)) * 0.0014), i = A.part3, tt = T3.timeIn(it, A.t); if (['move', 'rotate', 'size'].includes(A.tool3) && i >= 0) T3.setPart(it, i, A.t, { s: Math.max(0.01, Math.min(50, T3.partAt(it, i, tt).s / f)) }, A.auto); else T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, T3.viewAt(it, tt).dist * f)) }, A.auto); redraw(); emit('live'); clearTimeout(wt); wt = setTimeout(() => { T3.tidy(it); commit('3D view'); }, 350); return true; }
/** two fingers on a model: bring it closer */
export function pinch3(it, d0, k) { if (!isModel(it) || A.tool3 === 'layer') return false; T3.setView(it, A.t, { dist: Math.max(0.04, Math.min(12, d0 / k)) }, A.auto); return true; }
export const dist3 = (it) => T3.viewAt(it, T3.timeIn(it, A.t)).dist;
export const turning = () => live3;

/* ---- lights ---- */
const lit = () => { const s = A.P.scenes[sceneI()]; return s.lights && s.lights.on && !A.sel.length ? s : null; };
function lightPos(s, L) { setEnv({ P: A.P, st: M.starts(A.P) }); const c = cameraAt(A.P, s, sceneU()), d = 1 - 1 / c.s, den = Math.max(0.05, 1 + L.z - d), sl = (1 + L.z) / den, [w, hh] = A.P.size; let X = w / 2 - ((c.cx - 0.5) * w) / den + sl * (L.x * w - w / 2), Y = hh / 2 - ((c.cy - 0.5) * hh) / den + sl * (L.y * hh - hh / 2); if (c.M) { const x = c.M[0] * X + c.M[2] * Y + c.M[4]; Y = c.M[1] * X + c.M[3] * Y + c.M[5]; X = x; } return [X, Y, sl]; }
function lights(e, x, y) { const s = lit(); if (!s) return false; for (const L of s.lights.list) { const [X, Y, k] = lightPos(s, L); if (Math.hypot(X - x, Y - y) > tolOf() * 1.4) continue; A.light = L.id; const a = [L.x, L.y]; emit('sel'); drag(e, { move: (dx, dy) => { const z = V.S() * k; L.x = r3(a[0] + dx / z / A.P.size[0]); L.y = r3(a[1] + dy / z / A.P.size[1]); redraw(); emit('live'); }, up: (on) => on && commit('Moved a light') }); return true; } return false; }

/* ---- what is drawn over the preview ---- */
export function overlay(g) {
  const P = (p) => V.px(p[0], p[1]), dot = (p, c = '#fff', r = 6, t) => { const q = P(p); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = '#16171a'; g.lineWidth = 1.5; g.stroke(); if (t != null) { g.fillStyle = '#16171a'; g.font = '700 11px "Hanken Grotesk",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, q[0], q[1] + 0.5); } }, path = (L, c = '#f2b705', close, w = 2) => { g.beginPath(); L.forEach((p) => g.lineTo(...P(p))); if (close) g.closePath(); g.strokeStyle = '#000a'; g.lineWidth = w + 2.5; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  if (rect) { const q = [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h]]; if (rect.oval) { const L = []; for (let i = 0; i < 40; i++) L.push([rect.x + rect.w / 2 + (Math.cos((i / 40) * 6.283) * rect.w) / 2, rect.y + rect.h / 2 + (Math.sin((i / 40) * 6.283) * rect.h) / 2]); path(L, '#f2b705', true); } else path(q, '#f2b705', true); }
  if (line) path(line, '#f2b705', A.mode && A.mode.k !== 'redraw'); const m = A.mode, it = m && m.id ? M.byId(A.P, m.id) : item(); if (m && m.k === 'area') { const s = A.P.scenes.find((z) => z.id === m.scene), a = s && s.out.area, [w, hh] = A.P.size; if (a && !rect) path([[a.x * w, a.y * hh], [(a.x + a.w) * w, a.y * hh], [(a.x + a.w) * w, (a.y + a.h) * hh], [a.x * w, (a.y + a.h) * hh]], '#f2b705', true); }
  const s = lit(); if (s) for (const L of s.lights.list) { const [X, Y] = lightPos(s, L); dot([X, Y], L.c, A.light === L.id ? 11 : 8); if (A.light === L.id) { const q = P([X, Y]); g.beginPath(); g.arc(q[0], q[1], 16, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); } }
  if (!it || A.t < it.start || A.t > it.end) return; setup();
  if (it.type === 'callout' && it.co) { const B = box(it), c = it.co; if (c.kind === 'label') dot(B.to(c.tx, c.ty), '#f2b705', 7); if (c.kind === 'focus') { path(c.pts.map((p) => B.to(p[0], p[1])), '#f2b70599'); c.pts.forEach((p, i) => dot(B.to(p[0], p[1]), '#f2b705', 10, i + 1)); } if (c.kind === 'contrast' && c.pts.length < 13) c.pts.forEach((p) => dot(B.to(p[0], p[1]), '#fff', 5)); }
  if (!m || !it.rig) return; const B = box(it), hh = B.G.hh;
  if (m.k === 'pins') { const { pos } = pinPos(it), at = (n) => B.to(pos[n][0] * hh, pos[n][1] * hh), par = { head: 'neck', neck: 'chest', chest: 'hips', shL: 'chest', elL: 'shL', haL: 'elL', shR: 'chest', elR: 'shR', haR: 'elR', knL: 'hips', ftL: 'knL', knR: 'hips', ftR: 'knR' }; for (const n in pos) if (pos[par[n]]) path([at(n), at(par[n])], '#ffffffb0', false, 1.5); for (const n in pos) dot(at(n), /L$/.test(n) ? '#f0a93b' : /R$/.test(n) ? '#59c6e8' : '#fff', it.rig.keys[n] ? 8 : 6); }
  if (m.k === 'pose') for (const q of parts(it)) { const on_ = q.p.id === A.part; path(q.poly, on_ ? '#f2b705' : '#ffffff70', true, on_ ? 2 : 1); if (on_) dot(q.an, '#f2b705', 6); }
  if (m.k === 'build') { const c = it.cb.parts.find((p) => p.id === A.part && p.img); if (c) { const G = D.charGeo(c), at = (p) => B.to(p[0] * hh, p[1] * hh), top = G.L(0.5, 0), kn = [top[0] + Math.sin(c.rot * R) * 0.09, top[1] - Math.cos(c.rot * R) * 0.09]; path(G.poly.map(at), '#f2b705', true); path([at(top), at(kn)], '#fff', false, 1.5); dot(at(kn), '#f2b705', 7); dot(at(G.L(1, 1)), '#fff', 6); const p = P(at(G.piv)); g.strokeStyle = '#16171a'; g.lineWidth = 5; const X = () => { g.beginPath(); g.moveTo(p[0] - 8, p[1]); g.lineTo(p[0] + 8, p[1]); g.moveTo(p[0], p[1] - 8); g.lineTo(p[0], p[1] + 8); g.stroke(); }; X(); g.strokeStyle = '#f2b705'; g.lineWidth = 2; X(); } }
}
