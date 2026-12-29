// The camera by hand: drag the picture to move the camera, then save what you see as a shot. The camera goes from shot to shot in a smooth curve.
import { A, on, emit, commit, item, sceneI, sceneU, redraw, seek, hooks } from './state.js';
import * as M from '../core/model.js';
import { h, fill, ib, icon, btn, toast, confirmBox, dialog } from './dom.js';
import { LIM, free3, needsTurn } from '../core/scene3.js';
import { begin as beginWay } from '../core/way.js';
import { rigAt, cameraAt, rootOf, hit, setFree, camValues, stand } from '../render/frame.js';
import { turned } from '../render/stage3.js';
export const SHOT = ['x', 'y', 'z', 'pan', 'tilt', 'roll', 'zoom']; const R = Math.PI / 180, F = () => A.P.size[0] * 1.3889, sc = () => A.P.scenes[sceneI()], r3 = M.r3, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** the view that is not saved yet: { id: the scene, v: { x, y, z, pan, tilt, roll, zoom } } */
A.free = null; export const freeHere = () => (A.free && A.free.id === sc().id ? A.free : null);
let mode2 = 'slide', mode = 'look'; try { mode = localStorage.getItem('dc2-drive') || 'look'; } catch { /* private window */ } const FLAT = { slide: ['Slide', 'Drag to move the camera sideways, up and down'], tilt: ['Tilt', `Drag to tilt the camera, up to ${LIM} degrees each way`] }, MODES = { look: ['Look', 'Drag to look around from where the camera stands'], slide: ['Slide', 'Drag to move the camera sideways, up and down'], around: ['Around', 'Drag to go around the thing you press on'] };
/** what the camera sees now, as numbers. All moves are in it */
export function viewNow() { const f = freeHere(); if (f) return { ...f.v }; const o = rigAt(A.P, sc(), sceneU()); return { x: o.p[0], y: o.p[1], z: o.p[2] / F(), pan: o.yaw, tilt: o.pitch, roll: o.roll, zoom: o.zm * 50 }; }
function begin() { const f = freeHere(); if (f) return f; const s = sc(); A.free = { id: s.id, v: viewNow(), real: !!s.real, hi: A.hi }; if (!flatCam() || Math.abs(A.free.v.pan) + Math.abs(A.free.v.tilt) > 0.01) s.real = true; setFree(A.free); emit('drive'); return A.free; }
/** back to the camera as it was saved */
export function dropView(say) { const f = A.free; if (!f) return; A.free = null; setFree(null); const s = A.P && A.P.scenes.find((x) => x.id === f.id); if (s && !f.real) s.real = f.real; if (say) toast(say); emit('drive'); redraw(); }
/* ---- 2.5D or 3D ---- */
export const flatCam = () => !!A.P && !free3(sc());
/** the most a camera of this scene can turn, for the sliders */
export const turnMax = (q, P) => (flatCam() && (q === 'pan' || q === 'tilt') ? { ...P, min: -LIM, max: LIM } : P);
export const turnIn = (q, v) => (flatCam() && (q === 'pan' || q === 'tilt') ? Math.max(-LIM, Math.min(LIM, v)) : v);
const lim = (a) => Math.max(-LIM, Math.min(LIM, a)), state3 = (s) => JSON.stringify([s.cam.k, s.cam.a, s.moves]);
/** in 2.5D the picture never runs out: does the farthest backdrop still fill the frame, seen like this? */
function backs() { const s = sc(), L = []; for (const i of A.P.items) if (i.plate && !i.hidden && i.space === 'world' && A.t >= i.start && A.t < i.end && M.homeOf(A.P, i) === A.P.scenes.indexOf(s)) { const p = stand(A.P, i, A.t, A.media); if (!p.rot && !p.rx && !p.ry) L.push(p); } return L.sort((a, b) => b.d - a.d).slice(0, 1); }
function fills(v, b) { const T = turned(v.pan, v.tilt, v.roll), [w, hh] = A.P.size, f = (F() * v.zoom) / 50, z = b.d * F() - v.z * F(); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => { const a = (i * w) / 2 / f, c = (j * hh) / 2 / f, r = [0, 1, 2].map((n) => T.w[n] + T.r[n] * a + T.d[n] * c); if (r[2] < 0.05) return false; const k = z / r[2]; return Math.abs(v.x + r[0] * k - b.x) <= b.hw * b.sc + 1.5 && Math.abs(v.y + r[1] * k - b.y) <= b.hh * b.sc + 1.5; }); }
let last = null; /** v goes only as far as the backdrop fills the frame */
function inside(v, from) { if (!flatCam() || sc().cover) return v; const b = backs()[0]; if (!b || !fills(from, b)) return v; const c = { ...from }; for (const q of ['z', 'x', 'y']) { const to = v[q], was = c[q]; c[q] = to; if (fills(c, b)) continue; let a = 0, e = 1; for (let i = 0; i < 14; i++) { const m = (a + e) / 2; c[q] = was + (to - was) * m; if (fills(c, b)) a = m; else e = m; } c[q] = was + (to - was) * a; } v.x = c.x; v.y = c.y; v.z = c.z; return v; }
/** the point that a view looks at stays in the middle while the view is straightened */
function straight(s, u) {
  const v = viewAt(s, u), T = turned(v.pan, v.tilt, v.roll), p = [v.x, v.y, v.z * F()]; let z = 1e9; const t = M.starts(A.P)[A.P.scenes.indexOf(s)] + u; for (const i of A.P.items) if (i.space === 'world' && !i.plate && !i.hidden && i.type !== 'light' && t >= i.start - 1e-3 && t <= i.end + 1e-3) { const q = rootOf(A.P, { el: i.id }, Math.min(i.end - 1e-3, Math.max(i.start, t))); if (!q) continue; const d = q.map((n, j) => n - p[j]), a = dot(d, T.w), off = Math.hypot(dot(d, T.r), dot(d, T.d)); if (a > F() * 0.1 && off < a * 0.6 && a < z) z = a; } if (z > 1e8) z = F();
  const at = p.map((n, j) => n + T.w[j] * z), N = { ...v, pan: lim(((((v.pan + 180) % 360) + 360) % 360) - 180), tilt: lim(v.tilt) }, U = turned(N.pan, N.tilt, N.roll); put(N, at.map((n, j) => n - U.w[j] * z)); return N;
}
const viewAt = (s, u) => { const o = rigAt(A.P, s, u); return { x: o.p[0], y: o.p[1], z: o.p[2] / F(), pan: o.yaw, tilt: o.pitch, roll: o.roll, zoom: o.zm * 50 }; };
/** switches the camera of this scene. The 3D shots are kept while it is a 2.5D one, and come back with it */
export function setKind(v) {
  const s = sc(), c = s.cam; if (free3(s) === (v === '3')) return; if (A.free) dropView();
  if (v === '3') {
    const back = () => { const o = structuredClone(s.cam3); c.k = o.k; c.a = o.a; s.moves = o.moves; for (const id in o.turns || {}) { const it = M.byId(A.P, id); if (it) for (const q of ['rx', 'ry']) { it.a[q] = o.turns[id].a[q]; if (o.turns[id].k[q]) it.k[q] = o.turns[id].k[q]; else delete it.k[q]; } } delete s.cam3; }, end = (t) => { s.cm = '3'; commit('3D camera'); emit('drive'); toast(t); };
    if (!s.cam3) return end('3D camera: it can turn all the way round, and so can the objects.'); if (s.cam3.sig === state3(s)) { back(); return end('3D camera. Your 3D shots are back.'); }
    const d = dialog('', h('h2', null, 'Bring back the 3D shots?'), h('p', null, 'This scene had other shots when it was in 3D. They are still kept.'), h('div.foot', null, btn('Keep what is here now', () => { d.close(); delete s.cam3; end('3D camera: it can turn all the way round.'); }, 'ghost'), btn('Bring them back', () => { d.close(); back(); end('3D camera. Your 3D shots are back.'); }, 'key'))); return;
  }
  const end = () => { s.cm = '2'; commit('2.5D camera'); emit('drive'); toast('2.5D camera: drag to slide it. Everything keeps facing you.'); }; const wild = A.P.items.filter((x) => A.P.scenes[M.homeOf(A.P, x)] === s && ['rx', 'ry'].some((q) => Math.abs(x.a[q] || 0) > 85 || (x.k[q] || []).some((k) => Math.abs(k.v) > 85))); if (!needsTurn(s) && !wild.length) return end();
  confirmBox('Use the 2.5D camera here?', `This scene turns farther than 2.5D can (${LIM} degrees). It is straightened${s.moves.some((m) => AROUND[m.k]) ? ', and moves that go around something are taken out' : ''}. Your 3D version is kept: switch back to 3D and it returns.`, 'Use 2.5D', () => {
    const keep = { k: structuredClone(c.k), a: structuredClone(c.a), moves: structuredClone(s.moves), turns: Object.fromEntries(wild.map((x) => [x.id, structuredClone({ a: { rx: x.a.rx, ry: x.a.ry }, k: { rx: x.k.rx, ry: x.k.ry } })])) }, T = needsTurn(s) ? shotTimes(s) : [], M3 = s.moves.some((m) => AROUND[m.k]), N = T.length ? T.map((t) => [t, straight(s, t)]) : M3 || !needsTurn(s) ? [] : [[null, straight(s, 0)]]; for (const x of wild) for (const q of ['rx', 'ry']) { const near = (v) => { const n = ((((v + 180) % 360) + 360) % 360) - 180; return Math.max(-85, Math.min(85, Math.abs(n) > 90 ? n - Math.sign(n) * 180 : n)); }; x.a[q] = near(x.a[q] || 0); for (const k of x.k[q] || []) k.v = near(k.v); } s.moves = s.moves.filter((m) => !AROUND[m.k]);
    for (const [t, n] of N) for (const q of SHOT) { const k = t == null ? null : (c.k[q] || []).find((x) => Math.abs(x.t - t) < 1 / 120); if (k) k.v = r3(n[q]); else if (t == null) c.a[q] = r3(n[q]); else (c.k[q] = c.k[q] || []).push({ t, v: r3(n[q]), e: 'inout' }); } for (const q of SHOT) { if (c.k[q]) c.k[q].sort((a, b) => a.t - b.t); if (q === 'pan' || q === 'tilt') c.a[q] = lim(c.a[q] || 0); }
    s.cam3 = { ...keep, sig: '' }; s.cam3.sig = state3(s); end();
  });
}
/** something that only the 3D camera can do was asked for */
export function go3(s) { if (free3(s)) { s.cm = '3'; return; } s.cm = '3'; toast('This scene uses the 3D camera now.'); emit('drive'); }
const show = () => { redraw(); emit('live'); draw(); };
/** the place it goes around: what was pressed, or what is chosen, or the nearest thing in the scene */
function middle(x, y) {
  const near = x == null ? null : hit(A.P, A.t, x, y, A.media), one = item(), ok = (i) => i && i.space === 'world' && !i.plate && i.type !== 'light', it = ok(near) ? near : ok(one) ? one : null, v = viewNow(), T = turned(v.pan, v.tilt, v.roll), p = [v.x, v.y, v.z * F()]; let at = it && rootOf(A.P, { el: it.id }, A.t);
  if (!at) { let best = null; for (const i of A.P.items) if (ok(i) && !i.hidden && A.t >= i.start && A.t < i.end) { const q = rootOf(A.P, { el: i.id }, A.t), z = q && dot(q.map((n, j) => n - p[j]), T.w); if (z > F() * 0.1 && (!best || z < best.z)) best = { q, z }; } at = best ? best.q : p.map((n, j) => n + T.w[j] * F()); }
  return { at, z: Math.max(F() * 0.12, dot(at.map((n, j) => n - p[j]), T.w)) };
}
const put = (v, p) => { v.x = p[0]; v.y = p[1]; v.z = p[2] / F(); }, tiltIn = (a) => Math.max(-89, Math.min(89, a));
function look(v, v0, dx, dy, k) { const f = (F() * v0.zoom) / 50 * k; v.pan = v0.pan - (dx / f / R) * 1.25; v.tilt = tiltIn(v0.tilt + (dy / f / R) * 1.25); }
function slide(v, v0, dx, dy, k, z) { const T = turned(v0.pan, v0.tilt, v0.roll), f = ((F() * v0.zoom) / 50) * k, a = (-dx / f) * z, b = (-dy / f) * z; put(v, [v0.x, v0.y, v0.z * F()].map((n, i) => n + T.r[i] * a + T.d[i] * b)); }
function around(v, v0, dx, dy, at) { const T0 = turned(v0.pan, v0.tilt, v0.roll), p0 = [v0.x, v0.y, v0.z * F()], q = at.map((n, i) => n - p0[i]), c = [dot(q, T0.r), dot(q, T0.d), dot(q, T0.w)]; v.pan = v0.pan - dx * 0.32; v.tilt = tiltIn(v0.tilt + dy * 0.25); const T = turned(v.pan, v.tilt, v0.roll); put(v, at.map((n, i) => n - T.r[i] * c[0] - T.d[i] * c[1] - T.w[i] * c[2])); }
function forth(v, v0, d) { const T = turned(v0.pan, v0.tilt, v0.roll); put(v, [v0.x, v0.y, v0.z * F()].map((n, i) => n + T.w[i] * d)); }
/** one pointer on the picture: returns what to do while it moves (screen pixels). k: screen pixels for one of the project */
export function driveFrom(x, y, k, e) { const fl = flatCam(), m = fl ? (mode2 === 'tilt' ? 'look' : 'slide') : e.shiftKey ? 'slide' : e.altKey ? 'around' : mode, C = m === 'look' ? null : middle(x, y); let v0 = null; last = null; return { move(dx, dy) { const f = begin(); if (!v0) v0 = { ...f.v }; if (m === 'look') { look(f.v, v0, dx, dy, k); if (fl) { f.v.pan = lim(f.v.pan); f.v.tilt = lim(f.v.tilt); if (f.v.pan || f.v.tilt) sc().real = true; } } else if (m === 'slide') { const w = { ...v0 }; slide(w, v0, dx, dy, k, C.z); Object.assign(f.v, inside(w, last || v0)); last = { ...f.v }; } else around(f.v, v0, dx, dy, C.at); show(); }, end: ended }; }
/** two fingers: they slide the camera and bring it closer or farther */
export function pinchFrom(k) { const C = middle(); let v0 = null; last = null; return { move(dx, dy, q) { const f = begin(); if (!v0) v0 = { ...f.v }; const v = { ...v0 }; slide(v, v0, dx, dy, k, C.z); const w = { ...v }; forth(w, v, (1 - 1 / Math.max(0.05, q)) * C.z * 0.9); Object.assign(f.v, inside(w, last || v0)); last = { ...f.v }; show(); }, end: ended }; }
/** closer (d > 0) or farther, as a part of the way to what is there */
export function closer(d) { const f = begin(), C = middle(), v0 = { ...f.v }, w = { ...v0 }; forth(w, v0, C.z * d); Object.assign(f.v, inside(w, v0)); show(); clearTimeout(closer.t); closer.t = setTimeout(ended, 350); }
function ended() { if (A.auto && freeHere()) saveShot(true); }
/** a setting of the camera changed in a panel while the view is not saved: it belongs to the view */
export function setInView(q, v) { const f = freeHere(); if (!f || !SHOT.includes(q)) return false; f.v[q] = turnIn(q, v); if ((q === 'pan' || q === 'tilt') && f.v[q]) sc().real = true; show(); return true; }

/* ---- shots ---- */
/** the times of the shots of a scene */
export const shotTimes = (s) => { const T = []; for (const q of SHOT) for (const k of s.cam.k[q] || []) if (!T.some((t) => Math.abs(t - k.t) < 1 / 120)) T.push(k.t); return T.sort((a, b) => a - b); };
const AROUND = { goto: 'Go to it', around: 'Go around it', fly: 'Fly through it', path: 'Camera path' };
/** keeps what is seen now as a shot at the playhead */
export function saveShot(quiet) {
  const s = sc(), P = A.P, c = s.cam, old = s.moves.filter((m) => AROUND[m.k]); if (old.length) return void confirmBox('Use shots here?', `This scene has a ready-made move: ${[...new Set(old.map((m) => AROUND[m.k]))].join(', ')}. Shots take its place. Undo brings it back.`, 'Use shots', () => { const v = viewNow(); s.moves = s.moves.filter((m) => !AROUND[m.k]); begin().v = v; setFree(A.free); saveShot(quiet); });
  if (!freeHere() && !quiet && hereShot() >= 0) return toast('This is already a shot. Move the camera to change it, or go on in time.');
  const moved = !!freeHere(), v = viewNow(), u = M.frame(P, sceneU()), W = P.size[0], H = P.size[1]; setFree(null);
  /* the simple moves and what the camera follows come on top of the shots, so their part is taken away */ const b = cameraAt(P, { ...s, cam: { ...c, on: true, k: {}, a: Object.fromEntries(M.CAMK.map((q) => [q, M.CAM[q].d])) } }, sceneU()); v.x -= (b.cx - 0.5) * W; v.y -= (b.cy - 0.5) * H; v.z -= 1 - 1 / b.s; v.roll -= b.k ? b.k.roll : 0;
  c.on = true; s.c3 = 1; beginWay(c); const T = shotTimes(s), was = camValues(s, u), at = T.findIndex((t) => Math.abs(t - u) < 1 / 120), before = T.filter((t) => t < u - 1 / 120), ends = T.length > 1 ? [T[0], T.at(-1)] : T, D = { x: 0, y: 0, z: 0, pan: 0, tilt: 0, roll: 0, zoom: 50 };
  { /* never the long way round */ const n = before.length ? before.at(-1) : T.find((t) => t > u + 1 / 120), ref = n == null ? null : camValues(s, n).pan; if (ref != null) { v.pan += 360 * Math.round((ref - v.pan) / 360); const t9 = camValues(s, n).tilt; v.tilt += 360 * Math.round((t9 - v.tilt) / 360); } }
  for (const q of SHOT) { const tr = c.k[q] || (c.k[q] = []); if (!tr.length) for (const t of T) if (Math.abs(t - u) > 1 / 120) tr.push({ t, v: c.a[q] ?? D[q], e: 'inout' }); let k = tr.find((x) => Math.abs(x.t - u) < 1 / 120); if (!k) { k = { t: u, v: 0, e: 'inout' }; tr.push(k); } k.v = q === 'z' || q === 'pan' || q === 'tilt' || q === 'roll' ? Math.round(v[q] * 1e4) / 1e4 : r3(v[q]); tr.sort((x, y) => x.t - y.t); if (!c.smooth) for (const x of tr) if (x.g == null && !x.z && (x === k || ends.some((t) => Math.abs(t - x.t) < 1 / 120))) { const i = tr.indexOf(x); if (i > 0 && i < tr.length - 1) x.g = 1; } }
  /* the same view as the shot before or after: the camera stands still in between, without swinging past */ { const now = SHOT.map((q) => c.k[q].find((x) => Math.abs(x.t - u) < 1 / 120)), T2 = shotTimes(s), i = T2.findIndex((t) => Math.abs(t - u) < 1 / 120); for (const j of [i - 1, i + 1]) { const t = T2[j]; if (t == null) continue; const o = SHOT.map((q) => c.k[q].find((x) => Math.abs(x.t - t) < 1 / 120)); if (o.every((k, n) => k && Math.abs(k.v - now[n].v) < (n < 2 ? 0.5 : n === 2 ? 5e-4 : 0.02))) o.forEach((k, n) => { now[n].v = k.v; delete k.g; delete now[n].g; }); } }
  void was; A.free = null; commit(at >= 0 ? 'Changed a shot' : 'Saved a shot'); emit('drive'); const L = shotTimes(s), n = L.findIndex((t) => Math.abs(t - u) < 1 / 120) + 1;
  if (!quiet) toast(at >= 0 ? `Shot ${n} is changed.` : !moved && L.length > 1 && n === L.length ? `Shot ${n} is saved. The camera stands still up to here.` : L.length === 1 ? 'Shot 1 is saved. Move the playhead, frame the next shot and save again.' : `Shot ${n} of ${L.length} is saved.`);
}

/** the shot the playhead stands on: its number from 0, or -1 */
const hereShot = () => shotTimes(sc()).findIndex((t) => Math.abs(t - sceneU()) < 1 / 120);
/** to the shot before or after the playhead */
function goShot(d) { const u = sceneU(), T = shotTimes(sc()), t = d < 0 ? T.filter((x) => x < u - 1 / 120).at(-1) : T.find((x) => x > u + 1 / 120); if (t != null) seek(M.starts(A.P)[sceneI()] + t, false); }
/** takes away the shot at the playhead; what is sharp there stays */
function dropShot() { const c = sc().cam, i = hereShot(), t = shotTimes(sc())[i]; if (t == null) return; if (A.free) { A.free = null; setFree(null); } for (const q of SHOT) { const tr = c.k[q]; if (!tr) continue; c.k[q] = tr.filter((k) => Math.abs(k.t - t) > 1 / 120); if (!c.k[q].length) delete c.k[q]; } commit('Deleted a shot'); emit('drive'); toast(`Shot ${i + 1} is deleted.`); }
/* ---- on the picture itself: what dragging the small picture does, and Save when the panel is not there ---- */
let bar, H9 = null; export function mountDrive(o) { H9 = o; hands(o.pic()); bar = h('div.drv', { role: 'toolbar', 'aria-label': 'The camera', style: { display: 'none' } }); return bar; }
const open = () => !!A.P && !!A.space && !A.route && !A.deck && !A.mode;
/* the small picture of the shot: dragging in it moves the camera, and it is larger while that goes on */
let small = 0; const large = (v) => { clearTimeout(small); if (v) { if (!A.shotBig) { A.shotBig = true; H9.fit(); } } else small = setTimeout(() => { A.shotBig = false; H9.fit(); }, 900); };
function hands(pic) {
  const pts = new Map(); let D = null, pin = null, on = false; const done = () => { if (on && D) D.end(); D = pin = null; on = false; A.hand = false; redraw(); large(false); };
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  pic.addEventListener('pointerdown', (e) => {
    if (!open() || e.button) return; e.preventDefault(); if (A.playing) emit('stop'); if (e.isPrimary) { pts.clear(); pin = null; } pts.set(e.pointerId, [e.clientX, e.clientY]); try { pic.setPointerCapture(e.pointerId); } catch { /* it was lifted */ } large(true); A.hand = true;
    if (pts.size === 2) { pin = { ...two(), D: pinchFrom(H9.k()) }; D = pin.D; return; } if (pts.size > 2) return; const [x, y] = H9.toP(e), x0 = e.clientX, y0 = e.clientY; D = driveFrom(x, y, H9.k(), e); D.x0 = x0; D.y0 = y0;
  });
  pic.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && pin) { const q = two(); if (!on && Math.abs(q.d - pin.d) < 6 && Math.hypot(q.x - pin.x, q.y - pin.y) < 6) return; on = true; pin.D.move(q.x - pin.x, q.y - pin.y, q.d / pin.d); } else if (pts.size === 1 && D && !pin) { const dx = e.clientX - D.x0, dy = e.clientY - D.y0; if (!on && Math.hypot(dx, dy) < 4) return; on = true; D.move(dx, dy); } });
  const up = (e) => { if (!pts.delete(e.pointerId)) return; if (!pts.size) done(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pic.addEventListener(n, up);
  pic.addEventListener('wheel', (e) => { if (!open()) return; e.preventDefault(); e.stopPropagation(); large(true); closer(-Math.max(-150, Math.min(150, e.deltaY)) * 0.0011); large(false); }, { passive: false }); pic.addEventListener('touchmove', (e) => { if (open()) e.preventDefault(); }, { passive: false }); pic.addEventListener('contextmenu', (e) => e.preventDefault());
}
let shown9 = () => false; /** the panel tells whether the controls of the camera can be seen */ export const panelShows = (f) => { shown9 = f; };
let state = ''; const NEXT = { slide: 'look', look: 'around', around: 'slide' };
export function draw() {
  if (!bar) return; const o = open(), ed = !!A.P && !A.deck && !A.route && !A.mode && !A.playing, f = !!A.P && !!freeHere(), here = ed && !shown9(), save = here && (f || o); if (bar.parentNode) bar.parentNode.classList.toggle('driving', o); bar.style.display = o || save ? '' : 'none'; if (!o && !save) { state = ''; return; } const flat = flatCam(), m = flat ? mode2 : mode, k = [o, save, f, flat, m].join(); if (k === state) return place9(); state = k;
  fill(bar, save && h('button.btn', { type: 'button', cls: f ? 'key' : '', title: 'Keeps what you see now as a shot at the playhead', onclick: () => saveShot() }, icon('cam'), h('span', null, 'Save this shot')), save && f && ib('undo', 'Back to the saved view', () => dropView()), o && h('button.md9', { type: 'button', title: (flat ? FLAT : MODES)[m][1] + '. Press to change that', onclick: () => { if (flat) mode2 = mode2 === 'slide' ? 'tilt' : 'slide'; else { mode = NEXT[mode]; try { localStorage.setItem('dc2-drive', mode); } catch { /* only for now */ } } draw(); toast((flat ? FLAT : MODES)[flat ? mode2 : mode][1] + '.'); } }, icon(m === 'slide' ? 'move4' : m === 'around' ? 'loop' : 'globe'), h('span', null, (flat ? FLAT : MODES)[m][0]))); place9();
}
/** in the 3D view it stands on the upper edge of the small picture, otherwise in the middle above the picture */
function place9() { const pic = document.getElementById('pic'); if (!open() || !pic) { bar.classList.remove('onpic'); bar.style.left = bar.style.top = bar.style.right = ''; return; } bar.classList.add('onpic'); bar.style.right = 'auto'; bar.style.left = Math.max(10, Math.min(parseFloat(pic.style.left || 0), (bar.parentNode ? bar.parentNode.clientWidth : 9999) - bar.offsetWidth - 44)) + 'px'; bar.style.top = Math.max(6, parseFloat(pic.style.top || 0) - bar.offsetHeight - 8) + 'px'; } export const placeDrive = () => { if (bar && bar.style.display !== 'none') place9(); };
/* ---- for the panel ---- */
export { hereShot, goShot, dropShot, begin as beginView, show as showView, ended as endView };
/** a setting of the camera from the panel. Between two shots it belongs to a view that is not saved yet; on a shot it changes that shot; without shots it is simply how the camera stands */
export function camSet(q, v, set) { if (SHOT.includes(q) && !freeHere() && shotTimes(sc()).length && hereShot() < 0) begin(); set(q, v); }
/** going around what is chosen, or around the nearest thing: move(degrees) from where it stood */
export function goAround() { const C = middle(), f = begin(), v0 = { ...f.v }; return { move(deg) { around(f.v, v0, -deg / 0.32, 0, C.at); sc().real = true; show(); }, end: ended }; }
/** the camera back at its start. Without shots all of it, otherwise only here */
export function resetCam() { const s = sc(), c = s.cam, D = { x: 0, y: 0, z: 0, pan: 0, tilt: 0, roll: 0, zoom: 50 }, T = shotTimes(s), i = hereShot(); if (!T.length) { if (A.free) { A.free = null; setFree(null); } Object.assign(c.a, D); commit('Camera at its start'); emit('drive'); return toast('The camera is back at its start.'); } const f = begin(); Object.assign(f.v, D); show(); if (i >= 0) { saveShot(true); return toast(`Shot ${i + 1} is back at the start position. The other shots stay.`); } toast('The camera is back at its start here. Save this shot to keep it.'); ended(); }
/* the first undo takes back a view that was not saved, as long as nothing else was changed after it */ { const more = hooks.undo; hooks.undo = () => { if (more && more()) return true; const f = freeHere(); if (!f || f.hi !== A.hi) return false; dropView('Back to the saved view.'); return true; }; }
for (const n of ['tools', 'change', 'space', 'sel', 'play', 'scene', 'open', 'mode', 'drive']) on(n, () => { if (A.free && (!A.P || !A.P.scenes.some((s) => s.id === A.free.id))) { A.free = null; setFree(null); } draw(); });
on('time', () => { if (!A.playing && bar && bar.style.display !== 'none') draw(); }); on('scene', () => { if (A.free && !freeHere()) dropView('The view that was not saved is gone.'); });
on('space', () => { A.shotBig = false; }); for (const n of ['tabbed', 'panels']) on(n, () => draw()); on('play', () => { setFree(A.playing ? null : A.free); if (A.playing && A.free) toast('This view is not saved yet, so it is not part of the video.'); }); void seek; void btn;
