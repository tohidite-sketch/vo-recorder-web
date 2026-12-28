// Real 3D by hand: the switch, labels that stick to an object, drawing on it, and camera moves around things.
import { A, on, emit, select, commit, sceneI, redraw } from './state.js';
import * as M from '../core/model.js';
import { h, btn, toast } from './dom.js';
import { sec, seg, tog, hint, num, pickOne } from './controls.js';
import { isReal, touch3, shotCam, ready3, bodyOf } from '../render/stage3.js';
import { addMode } from './hands.js';
import { MOVES3 } from '../render/frame.js';
import * as K from './make.js';
import { go3 } from './drive.js';
const sc = () => A.P.scenes[sceneI()], here = (it) => A.t >= it.start - 1e-4 && A.t < it.end, F = () => A.P.size[0] * 1.3889;
/** the camera of the shot, in project pixels */
export const cam1 = (t = A.t) => shotCam(A.P, sceneI(), t, 1, ...A.P.size);
export const sceneOf = (it) => A.P.scenes[M.homeOf(A.P, it)];
export const realHere = () => !!sc().real && ready3();

/* ---- the switch ---- */
export function setReal(it, on) { it.m3.real = on; const s = sceneOf(it); if (on) { it.space = 'world'; s.real = true; } else if (!A.P.items.some((x) => isReal(x) && sceneOf(x) === s) && !s.moves.some((m) => MOVES3[m.k])) s.real = false; commit(on ? 'Real 3D' : 'Flat 3D'); emit('tools'); if (!on && M.onIt(A.P, it.id).length) toast('What you wrote on its planes shows only in Real 3D.'); if (on && it.type === 'image' && [it.look.glow, it.look.shadow, it.look.edge, it.layers && it.layers.length, it.hl && it.hl.length].some((v) => v > 0)) toast('Glow, shadow, outline and effects of this object show only when it is flat.'); }
/** every 3D object stands in the scene with its own depth. One from an older project can still be a flat picture, and goes over with one press */
export const realSec = (it) => (it.m3.real ? null : sec('From an older version', hint('This object is still a flat picture of itself. In Real 3D it has its own depth, and the camera can go around it.'), btn('Make it Real 3D', () => setReal(it, true), 'key full', 'cube')));
/** for photos, text and the rest, in a Real 3D scene */
export const faceSec = (it) => (sceneOf(it) && sceneOf(it).real && it.space === 'world' && !it.plate && !it.m3 ? tog('Always face the camera', it.look.face, (v) => { it.look.face = v; commit('Face the camera'); }, 'It never looks thin from the side') : null);
/** Mirror for something flat in a Real 3D scene, which looks inverted from behind. it.flip is the older switch of pictures in flat scenes */
export const MIRRORS = { 0: 'Off', 1: 'Flipped', auto: 'Always readable' }, mirrorOf = (it) => String(it.mir || (it.flip ? 1 : 0)), setMirror = (it, k) => { delete it.mir; if (it.flip) it.flip = false; if (k !== '0') it.mir = k === 'auto' ? k : 1; commit('Mirror'); };
export const in3 = (it) => !!it.on || !!(sceneOf(it) && sceneOf(it).real && it.space === 'world' && !it.plate && !it.m3);
export const flipSec = (it) => (in3(it) && !it.on && !it.look.face ? pickOne('Mirror', MIRRORS, mirrorOf(it), (k) => setMirror(it, k)) : null);
export const sceneTog = (s) => sec('Space', tog('Real 3D scene', !!s.real, (v) => { s.real = v; commit(v ? 'Real 3D scene' : 'Flat scene'); }, 'Everything in the scene has true depth, and the camera can go around it'));

/* ---- camera moves ---- */
export const EASY = { goto: ['Go to this', 2.5], around: ['Go around this', 5], fly: ['Fly through', 3] };
export function easyMove(it, k) {
  const s = sceneOf(it), i = A.P.scenes.indexOf(s), a = M.starts(A.P)[i], at = M.r3(Math.max(0, Math.min(s.dur, A.t - a))), room = s.dur - at; if (room < 0.4) return toast('Move the playhead earlier: there is no room for the move here.'); go3(s); s.real = true; s.cam.on = true; if (it.space !== 'world' && !it.stick) it.space = 'world'; const dur = M.r3(Math.min(EASY[k][1], room));
  s.moves.push({ id: M.uid('m'), k, el: it.id, at, dur, amt: { goto: 70, around: 360, fly: 100 }[k] }); commit(EASY[k][0]); emit('playfor', dur + 0.3);
}
export const moveSec = (it) => (it.caps || it.type === 'fx' || it.plate || it.stick ? null : sec('Camera', h('div.row', null, btn(EASY.goto[0], () => easyMove(it, 'goto')), btn(EASY.around[0], () => easyMove(it, 'around'))), h('div.row', null, btn(EASY.fly[0], () => easyMove(it, 'fly')), btn('Camera path', () => emit('route', { it }), '', 'route')), hint('The camera moves from the playhead on. With Camera path you save the shots yourself, and the app joins them with a curve.')));
/** the sliders of such a move */
export const easyRows = (s, m) => { const it = M.byId(A.P, m.el), n = it ? it.name || it.text || 'an item' : 'nothing'; return [h('p.hint', { style: { margin: '2px 0 4px' } }, it ? 'Aims at ' + n : 'Its item was deleted, so the camera stays.'), m.k === 'goto' ? num('How close', { min: 10, max: 300, step: 1, d: 70, u: '%' }, () => m.amt, (v) => (m.amt = v)) : m.k === 'around' ? [num('How far round', { min: -720, max: 720, step: 5, d: 360, u: '°' }, () => m.amt, (v) => (m.amt = v)), num('Rise', { min: -100, max: 200, step: 1, d: 0, u: '%' }, () => m.rise || 0, (v) => (m.rise = v))] : num('How far past it', { min: 0, max: 400, step: 5, d: 100, u: '%' }, () => m.amt, (v) => (m.amt = v)), num('Takes', { min: 0.2, max: Math.max(1, s.dur), step: 0.1, d: 3, u: 's' }, () => m.dur, (v) => (m.dur = Math.max(0.1, v))), tog('Same speed all the way', !!m.even, (v) => { m.even = v; commit('Camera move'); })]; };

/* ---- pointing at an object ---- */
/** the nearest Real 3D object under a point of the project */
export function objectAt(x, y, only) { if (!realHere()) return null; const cam = cam1(); let b = null; for (const it of A.P.items) { if (!isReal(it) || it.hidden || !here(it) || (only && it !== only) || sceneOf(it) !== sc()) continue; const q = touch3(A.P, it, A.t, A.media, cam, x, y); if (q && (!b || q.dist < b.dist)) b = { ...q, it }; } return b; }
/** where the point of the frame meets the upright plane at this depth, as an item there counts its place */
export function onPlane(x, y, depth) { const c = cam1(), a = (x - c.cx) / c.f, b = (y - c.cy) / c.f, v = [0, 1, 2].map((i) => c.w[i] + c.r[i] * a + c.d[i] * b), d = 1 + depth, k = (d * F() - c.p[2]) / (Math.abs(v[2]) < 1e-4 ? 1e-4 : v[2]); return k > 0 ? [(c.p[0] + v[0] * k) / d + A.P.size[0] / 2, (c.p[1] + v[1] * k) / d + A.P.size[1] / 2, (k * 1) / c.f / d] : null; }

/* ---- labels ---- */
addMode('stick', { text: () => 'Click a point on the 3D object', done: false, down(e, x, y, it) { const q = objectAt(x, y); if (!q) return toast('Click on a 3D object that stands in Real 3D.'); const { have, keep } = A.mode, st = { id: q.it.id, part: q.part, q: q.q.map((v) => +v.toFixed(5)), n: q.n.map((v) => +v.toFixed(4)) }; emit('mode', null);
  if (have) { it.stick = { line: true, hide: 'yes', ...(it.stick || {}), ...st }; it.space = 'screen'; it.k.x = it.k.y = undefined; delete it.k.x; delete it.k.y; if (!keep) Object.assign(it.a, away(x, y)); commit('Stuck to the object'); select([it.id]); return; }
  const n = K.text({ text: 'Label', name: 'Label', size: Math.round(A.P.size[1] * 0.045), space: 'screen', a: away(x, y), stick: { line: true, hide: 'yes', ...st } }, { box: true }); emit('editlabel', n); } });
/** beside the point, on the side with more room */
const away = (x, y) => { const [w, hh] = A.P.size, dx = x > w * 0.62 ? -0.14 : 0.14, dy = y < hh * 0.25 ? 0.13 : -0.13; return { x: 0.5 + dx, y: 0.5 + dy }; };
export const labelBtns = (it) => sec('Labels and lines', h('div.row', null, btn('Add a label', () => { if (!it.m3.real) setReal(it, true); emit('mode', { k: 'stick', id: it.id }); }, '', 'tag'), btn('Draw on it', () => { if (!it.m3.real) setReal(it, true); A.pen.on = 'object'; A.pen.k = 'pen'; emit('tool', 'pen'); }, '', 'pen')), it.m3.ink && it.m3.ink.length > 0 && [h('div.row', null, btn('Undo a line', () => { it.m3.ink.pop(); if (!it.m3.ink.length) delete it.m3.ink; commit('Removed a line'); }, 'ghost'), btn('Clear all', () => { delete it.m3.ink; commit('Cleared the drawing'); }, 'ghost')), tog('Lines draw themselves', it.m3.inkOn !== false, (v) => { it.m3.inkOn = v; commit('Drawing on the object'); }, 'Each line appears at the moment you drew it')]);
export const stickSec = (it) => { if (!['text', 'image', 'shape', 'mark', 'callout'].includes(it.type) || it.plate || it.main || it.caps || it.m3) return null; const s = it.stick, any = A.P.items.some((x) => isReal(x) && sceneOf(x) === sceneOf(it)); if (!s) return any ? sec(null, btn('Stick it to a 3D object', () => emit('mode', { k: 'stick', id: it.id, have: true }), 'full', 'tag')) : null; const o = M.byId(A.P, s.id); return sec('Stuck to ' + (o ? o.name || 'an object' : 'nothing'), tog('Line to the point', s.line !== false, (v) => { s.line = v; commit('Label line'); }), tog('Hide when the point is behind', s.hide !== 'no', (v) => { s.hide = v ? 'yes' : 'no'; commit('Label'); }), tog('Smaller when farther', !!s.far, (v) => { s.far = v; commit('Label'); }), h('div.row', null, btn('Move the point', () => { emit('mode', { k: 'stick', id: it.id, have: true, keep: true }); }, 'ghost'), btn('Take it off', () => { delete it.stick; commit('Took the label off'); }, 'ghost'))); };

/* ---- drawing on an object ---- */
/** starts a line on the object under x, y; returns { add(x, y), end() } or null. The line follows the surface and goes where its part goes */
export function inkOn(x, y, w, c, hl) {
  const first = objectAt(x, y); if (!first) return null; const it = first.it, m = it.m3, b = bodyOf(A.P, it, A.t, A.media), md = A.media.get(it.media).m3.model, tt = M.r3(A.t - it.start + (it.trim || 0)); m.ink = m.ink || []; let cur = null, last = null, n = 0; const t0 = performance.now(), cam = cam1(), far = (q) => Math.max(1, [0, 1, 2].reduce((s, i) => s + (q.at[i] - cam.p[i]) * cam.w[i], 0));
  const put = (q) => { if (!cur || cur.part !== q.part) { const scale = md.parts[q.part].o.matrixWorld.getMaxScaleOnAxis() || 1; cur = { part: q.part, c, w: +((w * far(q)) / cam.f / b.r / scale).toPrecision(4), at: tt, d: 0.3, ...(hl ? { hl: 1 } : {}), pts: [] }; m.ink.push(cur); n++; last = null; } if (last && Math.hypot(...q.q.map((v, i) => v - last[i])) < cur.w * 0.3) return; last = q.q; cur.pts.push([...q.q.map((v) => +v.toPrecision(6)), ...q.n.map((v) => +v.toFixed(3))]); redraw(); }; put(first);
  return { it, add(X, Y) { const q = objectAt(X, Y, it); if (q) put(q); else cur = null; }, end() { m.ink = m.ink.filter((s) => s.pts.length); const s = m.ink.slice(-n), dur = Math.min(3, Math.max(0.25, (performance.now() - t0) / 1000)); let at = tt; const all = s.reduce((k, q) => k + q.pts.length, 0) || 1; for (const q of s) { q.at = M.r3(at); q.d = M.r3((dur * q.pts.length) / all); at += q.d; } if (!m.ink.length) delete m.ink; commit('Drew on the object'); } };
}
on('easymove', ({ it, k }) => (k === 'path' ? emit('route', { it }) : easyMove(it, k)));
