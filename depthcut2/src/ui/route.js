// The camera path by hand: points saved from the 3D view, a curve through them that can be bent, where the camera looks and how fast it goes.
import { A, on, emit, select, seek, commit, sceneI, redraw } from './state.js';
import * as M from '../core/model.js';
import * as C from '../core/route.js';
import { KEY } from './look.js';
import { h, btn, ib, icon, menu, drag, toast, finger } from './dom.js';
import { num, tog, chips, hint, gap, pickOne } from './controls.js';
import { hookSpace, view3 as V, goTo, spaceBar, setSpace3, F } from './space.js';
import { setReal, sceneOf } from './real.js';
import { go3 } from './drive.js';
import { stand, rootOf } from '../render/frame.js';
import { isReal, bodyOf, touch3, ready3 } from '../render/stage3.js';
const R = Math.PI / 180, sc = () => A.P.scenes[sceneI()], r0 = (v) => Math.round(v);
/** what is being edited: { id of the move, sel: the chosen point } */
A.route = null; const mv = () => (A.route ? sc().moves.find((m) => m.id === A.route.id) || null : null), from = () => M.starts(A.P)[sceneI()], root = (m) => rootOf(A.P, m, A.t), at3 = (m, q) => { const b = root(m); return q.map((v, i) => v + b[i]); };
const LOOK = { object: 'At the object', ahead: 'Where it is going', point: 'At one point', saved: 'As I saved it' };

/* ---- opening and closing ---- */
export function openRoute(it, m) {
  const s = it ? sceneOf(it) : sc(); if (it && it.m3 && !isReal(it)) setReal(it, true); m = m || (it && s.moves.find((x) => x.k === 'path' && x.el === it.id)); if (!m) { const a = M.starts(A.P)[A.P.scenes.indexOf(s)], at = M.r3(Math.max(0, Math.min(s.dur - 0.5, A.t - a))); m = { id: M.uid('m'), k: 'path', el: it ? it.id : null, at: at < 0.4 ? 0 : at, dur: M.r3(Math.max(0.5, s.dur - (at < 0.4 ? 0 : at))), pts: [], look: it ? 'object' : 'saved', steady: true, soft: true }; s.moves.push(m); }
  go3(s); s.real = true; if (it && it.space !== 'world') it.space = 'world'; A.route = { id: m.id, sel: null }; m.o = root(m).map(r0); select([], true); emit('space3', true); emit('tab', 'camera'); if (!m.pts.length) toast('Turn the view until the dashed frame shows the shot you want, then press Add point.'); emit('sel'); redraw(); if (!m.pts.length) center(m); else emit('fit3');
}
/** the object in the middle of the dashed frame, seen from where the shot is now */
function center(m) { const b = root(m), D = far(m); goTo({ yaw: -28, pitch: 12, x: b[0], y: b[1], z: b[2], dist: D / (F() * 1.9) }); }
/** how big the thing of the path is, and from how far it fills the shot well */
const size = (m) => { const it = m.el && M.byId(A.P, m.el); if (!it) return A.P.size[1] * 0.3; if (isReal(it) && ready3()) return bodyOf(A.P, it, A.t, A.media).r; const p = stand(A.P, it, A.t, A.media); return Math.max(p.hw, p.hh) * p.sc; }, far = (m) => (F() * size(m)) / (A.P.size[1] / 2) / 0.62;
export function closeRoute() { if (!A.route) return; const s = A.P.scenes.find((x) => x.moves.some((m) => m.id === A.route.id)), m = s && s.moves.find((x) => x.id === A.route.id); A.route = null; aim = false; if (m && !m.pts.length) { s.moves.splice(s.moves.indexOf(m), 1); if (!s.moves.length && !A.P.items.some((x) => isReal(x) && sceneOf(x) === s)) s.real = false; } spaceBar(); emit('sel'); redraw(); }
on('open', () => (A.route = null)); on('scene', () => { if (A.route && !mv()) closeRoute(); }); on('change', () => { if (A.route && !mv()) { A.route = null; spaceBar(); } });
/* the point of view of the 3D view as a camera */
const mine = (E) => ({ p: E.p, yaw: V.yaw, pitch: -V.pitch });
function pointHere(E) { const m = mv(), b = root(m), q = mine(E); return { p: q.p.map((v, i) => r0(v - b[i])), yaw: M.r3(q.yaw), pitch: M.r3(q.pitch) }; }
let E0 = null; /** the last camera of the 3D view */
function addPoint() { const m = mv(); if (!m || !E0) return; const i = A.route.sel == null ? m.pts.length : A.route.sel + 1; m.pts.splice(i, 0, pointHere(E0)); m.o = root(m).map(r0); A.route.sel = null; commit('Added a point to the camera path'); if (m.pts.length === 1) toast('Point 1 is saved. Turn the view to the next shot and press Add point again.'); if (m.pts.length > 1) show(i, false); refresh(); }
const refresh = () => { spaceBar(); emit('sel'); redraw(); };
/** chooses a point, and the playhead goes to the moment the camera is there */
export function show(i, draw = true) { const m = mv(); if (!m) return; if (draw) A.route.sel = i; const g = C.timing(m), T = g.T[i]; if (T) seek(from() + Math.min(sc().dur - 1.5 / A.P.fps, m.at + T.in)); if (draw) refresh(); }
function drop(i) { const m = mv(); m.pts.splice(i, 1); A.route.sel = null; commit('Removed a point'); refresh(); }
/** the 3D view shows what the camera sees at a point */
function lookFrom(i) { const m = mv(), T = C.timing(m).T[i], w = C.walk(m, T.in, 0), p = at3(m, w.p), b = root(m), D = Math.max(F() * 0.12, Math.hypot(...p.map((v, k) => v - b[k]))), yaw = w.yaw, q = -w.pitch, f = [Math.sin(yaw * R) * Math.cos(q * R), Math.sin(q * R), Math.cos(yaw * R) * Math.cos(q * R)]; goTo({ yaw, pitch: q, x: p[0] + f[0] * D, y: p[1] + f[1] * D, z: p[2] + f[2] * D, dist: D / (F() * 1.9) }); }
const playIt = () => { const m = mv(); if (!m || m.pts.length < 2) return toast('Add at least two points first.'); seek(from() + m.at); emit('playfor', Math.min(m.dur, sc().dur - m.at) + 0.2); };
function fresh(k) { const m = mv(); Object.assign(m, C.ready(k, size(m), far(m))); m.look = 'object'; A.route.sel = null; m.o = root(m).map(r0); commit('Ready-made camera path'); refresh(); emit('fit3'); }
let aim = false;

/* ---- in the 3D view ---- */
const rad = () => (finger() ? 15 : 10), hit = (T, q, x, y, r = finger() ? 26 : 14) => { const p = T.at(q); return p[2] > 40 && Math.hypot(p[0] - x, p[1] - y) < r; };
/** moves a place of the world with the pointer: flat over the ground from above, upright from the side */
function plane(T, q) { const up = V.pitch > 38, n = [Math.sin(V.yaw * R), 0, Math.cos(V.yaw * R)]; return (x, y) => { const r = T.ray(x, y), k = up ? (q[1] - r.o[1]) / (Math.abs(r.d[1]) < 1e-5 ? 1e-5 : r.d[1]) : ((q[0] - r.o[0]) * n[0] + (q[2] - r.o[2]) * n[2]) / (r.d[0] * n[0] + r.d[2] * n[2] || 1e-5); return k > 0 ? r.o.map((v, i) => v + r.d[i] * k) : null; }; }
hookSpace({
  on: () => !!A.route,
  points: () => { const m = mv(), b = m && root(m); return m ? C.curve(m).P.map((q) => q.map((v, i) => v + b[i])) : []; },
  draw(T) {
    E0 = T.eye; const m = mv(); if (!m) return; const { g } = T, b = root(m), W = (q) => q.map((v, i) => v + b[i]), c = C.curve(m);
    if (c.P.length > 1) { const L = c.P.map((q) => T.at(W(q))); for (const [col, w] of [['#000b', 6], [KEY, 3]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); let pen = false; for (const p of L) { if (p[2] < 40) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } g.stroke(); } for (let i = 0; i < c.segs; i++) { const n = Math.floor((i + 0.5) * 32), a = L[n], d = L[n + 1]; if (!a || !d || a[2] < 40 || d[2] < 40) continue; g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(d[1] - a[1], d[0] - a[0])); g.fillStyle = KEY; g.strokeStyle = '#000b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
    const H = C.handles(m), s = A.route.sel; if (s != null && m.pts[s] && m.pts.length > 1) for (const q of H[s]) { const e = W(m.pts[s].p.map((v, i) => v + q[i])); T.seg(W(m.pts[s].p), e, '#fff', 1.6); T.dot(T.at(e), '#fff', finger() ? 9 : 6); }
    if (m.look === 'point') { const p = T.at(W(m.lp || [0, 0, 0])); if (p[2] > 40) { g.strokeStyle = '#59c6e8'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.moveTo(p[0] - 14, p[1]); g.lineTo(p[0] + 14, p[1]); g.moveTo(p[0], p[1] - 14); g.lineTo(p[0], p[1] + 14); g.stroke(); T.label([p[0] + 15, p[1] - 12], 'Looks here', '#59c6e8'); } }
    m.pts.forEach((q, i) => { const p = T.at(W(q.p)); if (p[2] < 40) return; T.dot(p, i === s ? '#fff' : KEY, rad()); g.fillStyle = '#16171a'; g.font = `800 ${finger() ? 14 : 11}px "Hanken Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), p[0], p[1] + 0.5); if (q.stop > 0) T.label([p[0] + rad() + 4, p[1] + 4], `waits ${q.stop} s`, '#fff'); });
    if (V.pitch < 70 && !held) { const k = (A.P.size[1] / F()) * T.focal, w = (k * A.P.size[0]) / A.P.size[1], x = T.W / 2 - w / 2, y = T.H / 2 - k / 2; g.strokeStyle = '#ffffffb0'; g.lineWidth = 1.4; g.setLineDash([8, 6]); g.strokeRect(x, y, w, k); g.setLineDash([]); const o = T.at(W(m.look === 'point' && m.lp ? m.lp : [0, 0, 0])), mid = Math.hypot(o[0] - T.W / 2, o[1] - T.H / 2) < k * 0.12; T.label([x + 6, y + 14], m.look === 'saved' || mid ? 'Add point saves this shot' : m.look === 'ahead' ? 'The camera stands here' : 'The camera stands here and turns to the object', '#fff'); }
  },
  down(e, x, y, T, two) {
    const m = mv(); if (!m || e.button) return false; const b = root(m), W = (q) => q.map((v, i) => v + b[i]);
    if (aim) { const it = m.el && M.byId(A.P, m.el), q = it && isReal(it) && ready3() ? touch3(A.P, it, A.t, A.media, T.eye1, x, y) : null; let p = q && q.at; if (!p) p = plane(T, W([0, 0, 0]))(x, y); if (p) { m.lp = p.map((v, i) => r0(v - b[i])); aim = false; commit('The camera looks here'); refresh(); } return true; }
    const move = (q0, put, label, tap) => { const f = plane(T, q0), a = f(x, y); drag(e, { move: (dx, dy) => { if (two() || !a) return; held = true; const p = f(x + dx, y + dy); if (!p) return; put(p.map((v, i) => v - a[i])); redraw(); emit('live'); }, up: (on_) => { held = false; if (on_) { commit(label); refresh(); } else if (tap) tap(); } }); return true; }, s = A.route.sel;
    if (s != null && m.pts[s] && m.pts.length > 1) { const H = C.handles(m)[s].map((q) => [...q]); for (const k of [1, 0]) { const e0 = W(m.pts[s].p.map((v, i) => v + H[k][i])); if (hit(T, e0, x, y, finger() ? 22 : 12)) { const rt = Math.hypot(...H[1]) / (Math.hypot(...H[0]) || 1); return move(e0, (d) => { const n = H[k].map((v, i) => v + d[i]); m.pts[s].h = (k ? n : n.map((v) => -v * rt)).map(r0); }, 'Bent the camera path'); } } }
    for (let i = m.pts.length - 1; i >= 0; i--) if (hit(T, W(m.pts[i].p), x, y, rad() + (finger() ? 10 : 4))) { const p0 = [...m.pts[i].p]; return move(W(p0), (d) => { m.pts[i].p = p0.map((v, k) => r0(v + d[k])); aimed(m, i); }, 'Moved a point of the camera path', () => show(i)); }
    if (m.look === 'point' && hit(T, W(m.lp || [0, 0, 0]), x, y)) { const p0 = [...(m.lp || [0, 0, 0])]; return move(W(p0), (d) => { m.lp = p0.map((v, k) => r0(v + d[k])); }, 'The camera looks here'); }
    const c = C.curve(m); if (c.P.length > 1) { let best = null; c.P.forEach((q, i) => { const p = T.at(W(q)), d = Math.hypot(p[0] - x, p[1] - y); if (p[2] > 40 && (!best || d < best.d)) best = { d, i }; }); if (best && best.d < (finger() ? 18 : 9)) { drag(e, { up: (on_) => { if (on_) return; const i = C.addOn(m, c.S[best.i]); commit('Added a point on the path'); show(i); } }); return true; } }
    return false;
  },
  menu(p, x, y, T) { const m = mv(); if (!m) return; const b = root(m); for (let i = 0; i < m.pts.length; i++) if (hit(T, m.pts[i].p.map((v, k) => v + b[k]), x, y, rad() + 8)) return menu(p, items(m, i)); },
  bar() {
    const m = mv(); if (!m) return []; const b = (t, f, o = {}) => h('button.t3', { type: 'button', cls: o.on ? 'on' : '', title: o.tip || t, onclick: f }, o.ic && icon(o.ic), t), s = A.route.sel;
    return [h('i.bsep'), h('button.btn.key', { type: 'button', onclick: addPoint, title: 'Saves the shot in the dashed frame as the next point' }, icon('plus'), 'Add point'), b('Ready-made', (e) => menu(e.currentTarget, Object.entries({ half: 'Half circle', full: 'Full circle', spiral: 'Spiral up', close: 'Come close, then away', past: 'Fly past' }).map(([k, t]) => ({ t, i: 'route', f: () => fresh(k) })))), b(aim ? 'Press where to look' : 'Looks: ' + LOOK[m.look].toLowerCase(), (e) => menu(e.currentTarget, lookItems(m)), { on: aim }), s != null && m.pts[s] && b('Point ' + (s + 1), (e) => menu(e.currentTarget, items(m, s)), { on: true }), b('Play it', playIt, { ic: 'play' }), h('button.btn.key', { type: 'button', onclick: () => { closeRoute(); emit('space3', false); } }, 'Done')];
  },
});
let held = false;
/** a point that was moved by hand still looks at the object when its saved look is used */
const aimed = (m, i) => { const q = m.pts[i], [x, y, z] = m.look === 'point' && m.lp ? m.lp.map((v, k) => v - q.p[k]) : q.p.map((v) => -v); if (m.look !== 'saved') { q.yaw = M.r3(Math.atan2(x, z) / R); q.pitch = M.r3(Math.atan2(-y, Math.hypot(x, z)) / R); } };
const setLook = (m, k) => { m.look = k; if (k === 'point') { m.lp = m.lp || [0, 0, 0]; aim = !!A.route; if (aim) toast('Press on the object, or anywhere in the space.'); } else aim = false; commit('Where the camera looks'); refresh(); };
const lookItems = (m) => Object.entries(LOOK).map(([k, t]) => ({ t, on: m.look === k, f: () => setLook(m, k) }));
const items = (m, i) => { const q = m.pts[i]; return [{ t: 'See what the camera sees here', i: 'eye', f: () => { show(i); lookFrom(i); } }, { t: 'Put it where I am now', i: 'cam', f: () => { const n = pointHere(E0); delete q.h; Object.assign(q, n); commit('Moved a point of the camera path'); show(i); } }, '-', { t: 'Passes through', on: !q.slow && !q.stop, f: () => pass(m, q, '') }, { t: 'Slows down here', on: !!q.slow, f: () => pass(m, q, 'slow') }, { t: 'Stops here', on: q.stop > 0, f: () => pass(m, q, 'stop') }, '-', { t: 'Round bend again', i: 'undo', off: !q.h, f: () => { delete q.h; commit('Round bend'); refresh(); } }, { t: 'Remove this point', i: 'trash', bad: true, f: () => drop(i) }]; };
const pass = (m, q, k) => { delete q.slow; delete q.stop; if (k === 'slow') q.slow = true; if (k === 'stop') q.stop = 1; commit('Speed at a point'); refresh(); };

/* ---- the panel ---- */
export function routeRows(s, m) {
  const ed = A.route && A.route.id === m.id, n = m.pts.length, g = n > 1 ? C.timing(m) : null, k = ed && A.route.sel != null && m.pts[A.route.sel] ? A.route.sel : null, q = k != null ? m.pts[k] : null, it = m.el && M.byId(A.P, m.el);
  /* seconds between two points: from now on every stretch has its own time */ const own = (i, v) => { if (m.steady !== false) { g.d.forEach((d, j) => (m.pts[j].d = M.r3(d))); m.steady = false; } m.pts[i].d = Math.max(0.05, v); m.dur = M.r3(m.pts.slice(0, g.c.segs).reduce((a, x) => a + (x.d || 1), 0) + m.pts.reduce((a, x) => a + (x.stop || 0), 0)); };
  return [hint(`${n} point${n === 1 ? '' : 's'}${it ? ' around ' + (it.name || 'the object') : ''}`), !ed && btn('Edit the path', () => openRoute(it, m), 'full', 'route'), h('div.sub', null, 'Looks'), chips(LOOK, m.look, (v) => setLook(m, v)), gap(),
    num('Takes', { min: 0.5, max: Math.max(1, s.dur), step: 0.1, d: 4, u: 's' }, () => m.dur, (v) => { m.dur = Math.max(0.2, v); }), m.at + m.dur > s.dur + 0.05 && hint('It runs past the end of the scene. Make the scene longer, or the path shorter.'),
    tog('Same speed all the way', m.steady !== false, (v) => { if (!v && g) g.d.forEach((d, j) => (m.pts[j].d = M.r3(d))); m.steady = v; commit('Speed of the camera path'); }, m.steady === false ? 'Off: choose a point to set its time' : ''), tog('Soft start and end', m.soft !== false, (v) => { m.soft = v; commit('Soft start and end'); }), n > 2 && tog('Back to the first point', !!m.loop, (v) => { m.loop = v; commit('Closed camera path'); }),
    ed && n > 0 && [h('div.sub', null, 'Points'), chips(m.pts.map((_, i) => [String(i), String(i + 1)]), k == null ? null : String(k), (v) => show(+v)), !q && gap()], q && h('div.card', null, h('div.cl', null, h('b', null, 'Point ' + (k + 1)), ib('eye', 'See what the camera sees here', () => lookFrom(k)), ib('trash', 'Remove this point', () => drop(k))), pickOne('The camera', { '': 'Passes through', slow: 'Slows down', stop: 'Stops' }, q.stop > 0 ? 'stop' : q.slow ? 'slow' : '', (v) => pass(m, q, v)), q.stop > 0 && num('Waits', { min: 0.1, max: 10, step: 0.1, d: 1, u: 's' }, () => q.stop, (v) => (q.stop = Math.max(0.05, v))), g && k < g.c.segs && num('To the next point', { min: 0.1, max: 20, step: 0.1, u: 's' }, () => M.r3(C.timing(m).d[k]), (v) => own(k, v)))];
}
/** the points on the bar of the move in the timeline, in seconds from its start */
export const routeMarks = (m) => (m.pts.length > 1 ? C.timing(m).T.map((x) => x.in) : []);
