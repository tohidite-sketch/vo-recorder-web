// The camera by hand: drag the picture to move the camera, then save what you see as a shot. The camera goes from shot to shot in a smooth curve.
import { A, on, emit, commit, item, sceneI, sceneU, redraw, seek } from './state.js';
import * as M from '../core/model.js';
import { h, fill, ib, icon, btn, toast, confirmBox } from './dom.js';
import { rigAt, cameraAt, rootOf, hit, setFree, camValues } from '../render/frame.js';
import { turned } from '../render/stage3.js';
export const SHOT = ['x', 'y', 'z', 'pan', 'tilt', 'roll', 'zoom']; const R = Math.PI / 180, F = () => A.P.size[0] * 1.3889, sc = () => A.P.scenes[sceneI()], r3 = M.r3, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** the view that is not saved yet: { id: the scene, v: { x, y, z, pan, tilt, roll, zoom } } */
A.free = null; export const freeHere = () => (A.free && A.free.id === sc().id ? A.free : null);
let mode = 'look'; try { mode = localStorage.getItem('dc2-drive') || 'look'; } catch { /* private window */ } const MODES = { look: ['Look', 'Drag to look around from where the camera stands'], slide: ['Slide', 'Drag to move the camera sideways, up and down'], around: ['Around', 'Drag to go around the thing you press on'] };
/** what the camera sees now, as numbers. All moves are in it */
export function viewNow() { const f = freeHere(); if (f) return { ...f.v }; const o = rigAt(A.P, sc(), sceneU()); return { x: o.p[0], y: o.p[1], z: o.p[2] / F(), pan: o.yaw, tilt: o.pitch, roll: o.roll, zoom: o.zm * 50 }; }
function begin() { const f = freeHere(); if (f) return f; const s = sc(); A.free = { id: s.id, v: viewNow(), real: !!s.real }; s.real = true; setFree(A.free); emit('drive'); return A.free; }
/** back to the camera as it was saved */
export function dropView(say) { const f = A.free; if (!f) return; A.free = null; setFree(null); const s = A.P && A.P.scenes.find((x) => x.id === f.id); if (s && !f.real) s.real = f.real; if (say) toast(say); emit('drive'); redraw(); }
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
export function driveFrom(x, y, k, e) { const m = e.shiftKey ? 'slide' : e.altKey ? 'around' : mode, C = m === 'look' ? null : middle(x, y); let v0 = null; return { move(dx, dy) { const f = begin(); if (!v0) v0 = { ...f.v }; if (m === 'look') look(f.v, v0, dx, dy, k); else if (m === 'slide') slide(f.v, v0, dx, dy, k, C.z); else around(f.v, v0, dx, dy, C.at); show(); }, end: ended }; }
/** two fingers: they slide the camera and bring it closer or farther */
export function pinchFrom(k) { const C = middle(); let v0 = null; return { move(dx, dy, q) { const f = begin(); if (!v0) v0 = { ...f.v }; const v = { ...v0 }; slide(v, v0, dx, dy, k, C.z); forth(f.v, v, (1 - 1 / Math.max(0.05, q)) * C.z * 0.9); show(); }, end: ended }; }
/** closer (d > 0) or farther, as a part of the way to what is there */
export function closer(d) { const f = begin(), C = middle(); forth(f.v, { ...f.v }, C.z * d); show(); clearTimeout(closer.t); closer.t = setTimeout(ended, 350); }
function ended() { if (A.auto && freeHere()) saveShot(true); }
/** a setting of the camera changed in a panel while the view is not saved: it belongs to the view */
export function setInView(q, v) { const f = freeHere(); if (!f || !SHOT.includes(q)) return false; f.v[q] = v; show(); return true; }

/* ---- shots ---- */
/** the times of the shots of a scene */
export const shotTimes = (s) => { const T = []; for (const q of SHOT) for (const k of s.cam.k[q] || []) if (!T.some((t) => Math.abs(t - k.t) < 1 / 120)) T.push(k.t); return T.sort((a, b) => a - b); };
const AROUND = { goto: 'Go to it', around: 'Go around it', fly: 'Fly through it', path: 'Camera path' };
/** keeps what is seen now as a shot at the playhead */
export function saveShot(quiet) {
  const s = sc(), P = A.P, c = s.cam, old = s.moves.filter((m) => AROUND[m.k]); if (old.length) return void confirmBox('Use shots here?', `This scene has a ready-made move: ${[...new Set(old.map((m) => AROUND[m.k]))].join(', ')}. Shots take its place. Undo brings it back.`, 'Use shots', () => { const v = viewNow(); s.moves = s.moves.filter((m) => !AROUND[m.k]); begin().v = v; setFree(A.free); saveShot(quiet); });
  const v = viewNow(), u = M.frame(P, sceneU()), W = P.size[0], H = P.size[1]; setFree(null);
  /* the simple moves and what the camera follows come on top of the shots, so their part is taken away */ const b = cameraAt(P, { ...s, cam: { ...c, on: true, k: {}, a: Object.fromEntries(M.CAMK.map((q) => [q, M.CAM[q].d])) } }, sceneU()); v.x -= (b.cx - 0.5) * W; v.y -= (b.cy - 0.5) * H; v.z -= 1 - 1 / b.s; v.roll -= b.k ? b.k.roll : 0;
  c.on = true; s.c3 = 1; const T = shotTimes(s), was = camValues(s, u), at = T.findIndex((t) => Math.abs(t - u) < 1 / 120), before = T.filter((t) => t < u - 1 / 120), ends = T.length > 1 ? [T[0], T.at(-1)] : T, D = { x: 0, y: 0, z: 0, pan: 0, tilt: 0, roll: 0, zoom: 50 };
  { /* never the long way round */ const n = before.length ? before.at(-1) : T.find((t) => t > u + 1 / 120), ref = n == null ? null : camValues(s, n).pan; if (ref != null) v.pan += 360 * Math.round((ref - v.pan) / 360); }
  for (const q of SHOT) { const tr = c.k[q] || (c.k[q] = []); if (!tr.length) for (const t of T) if (Math.abs(t - u) > 1 / 120) tr.push({ t, v: c.a[q] ?? D[q], e: 'inout' }); let k = tr.find((x) => Math.abs(x.t - u) < 1 / 120); if (!k) { k = { t: u, v: 0, e: 'inout' }; tr.push(k); } k.v = q === 'z' || q === 'pan' || q === 'tilt' || q === 'roll' ? Math.round(v[q] * 1e4) / 1e4 : r3(v[q]); tr.sort((x, y) => x.t - y.t); if (!c.smooth) for (const x of tr) if (x.g == null && !x.z && (x === k || ends.some((t) => Math.abs(t - x.t) < 1 / 120))) { const i = tr.indexOf(x); if (i > 0 && i < tr.length - 1) x.g = 1; } }
  void was; A.free = null; commit(at >= 0 ? 'Changed a shot' : 'Saved a shot'); emit('drive'); const L = shotTimes(s), n = L.findIndex((t) => Math.abs(t - u) < 1 / 120) + 1;
  if (!quiet) toast(at >= 0 ? `Shot ${n} is changed.` : L.length === 1 ? 'Shot 1 is saved. Move the playhead, frame the next shot and save again.' : `Shot ${n} of ${L.length} is saved.`);
}

/* ---- the bar under the picture ---- */
let bar; export function mountDrive() { bar = h('div.drv', { role: 'toolbar', 'aria-label': 'Move the camera', style: { display: 'none' } }); return bar; }
const open = () => !!A.P && A.tool === 'cam' && !A.space && !A.deck && !A.mode;
const hold2 = (ic, n, d) => { const b = ib(ic, n, () => {}); b.addEventListener('pointerdown', (e) => { e.preventDefault(); closer(d); const t = setInterval(() => closer(d * 0.45), 45), off = () => { clearInterval(t); removeEventListener('pointerup', off, true); removeEventListener('pointercancel', off, true); }; addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true); }); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closer(d); } }); return b; };
let state = ''; export function draw() {
  if (!bar) return; const o = open(); bar.style.display = o ? '' : 'none'; if (bar.parentNode) bar.parentNode.classList.toggle('driving', o); if (!o) { state = ''; return; } const f = !!freeHere(), n = shotTimes(sc()).length, here = shotTimes(sc()).some((t) => Math.abs(t - sceneU()) < 1 / 120), k = [mode, f, n > 0, here].join(); if (k === state) return; state = k;
  fill(bar, h('div.seg', { role: 'group', 'aria-label': 'What dragging the picture does' }, Object.entries(MODES).map(([q, [t, tip]]) => h('button', { type: 'button', cls: q === mode ? 'on' : '', title: tip, 'aria-pressed': String(q === mode), onclick: () => { mode = q; try { localStorage.setItem('dc2-drive', q); } catch { /* only for now */ } draw(); } }, t))), hold2('minus', 'Farther away', -0.05), hold2('plus', 'Closer', 0.05), h('i.bsep'),
    h('button.btn.shb', { type: 'button', cls: f || !n ? 'key' : '', title: 'Keeps what you see now as a shot at the playhead', onclick: () => saveShot() }, icon('cam'), here && f ? 'Change this shot' : 'Save this shot'), f && h('span.nsv', null, 'Not saved yet'), f && ib('undo', 'Back to the saved view', () => dropView()), ib('cube', 'See the scene and the way of the camera from outside', () => emit('space3', true)));
}
for (const n of ['tools', 'change', 'space', 'sel', 'play', 'scene', 'open', 'mode', 'drive']) on(n, () => { if (A.free && (!A.P || !A.P.scenes.some((s) => s.id === A.free.id))) { A.free = null; setFree(null); } draw(); });
on('time', () => { if (!A.playing && bar && bar.style.display !== 'none') draw(); }); on('scene', () => { if (A.free && !freeHere()) dropView('The view that was not saved is gone.'); });
on('tools', () => { if (A.free && A.tool !== 'cam' && !A.space) dropView('That view was not saved as a shot.'); }); on('play', () => { setFree(A.playing ? null : A.free); if (A.playing && A.free) toast('This view is not saved yet, so it is not part of the video.'); }); void seek; void btn;
