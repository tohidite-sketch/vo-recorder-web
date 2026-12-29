// One thing in every scene: its bar runs through the whole video, and it has its own place among the rows of each scene. And filling the frame.
import { A, commit, emit, sceneI } from './state.js';
import * as M from '../core/model.js';
import { h, toast, btn } from './dom.js';
import { sec, tog } from './controls.js';
import { setFixed, fixable, isFixed } from './selbar.js';
import { step, canMove } from './order.js';
import { half } from '../render/frame.js';
export const canRun = (L) => L.length > 0 && L.every((x) => M.canRun(A.P, x));
export const isRun = (L) => L.length > 0 && L.every((x) => !!M.runOf(A.P, x));
/** on: through all scenes. off: only in the scene that is open */
export function through(L, on) {
  const P = A.P, i = sceneI(); L = L.map((x) => M.byId(P, x.id)).filter(Boolean); const R = [...new Set(L.map((x) => (on ? M.runRoot(P, x) : M.runOf(P, x))).filter(Boolean))]; if (!R.length) return; if (!on) { for (const r of R) M.onlyHere(P, r, i); commit('Only in this scene'); toast(`Only in ${P.scenes[i].name || 'this scene'} now.`); return emit('sel'); }
  for (const r of R) { if (r.run) continue; const fix = fixable([r]).length > 0 && !isFixed([r]); M.runThrough(P, r, i); if (fix) setFixed([r], true, true); } commit('Runs through all scenes'); toast('It runs through all scenes. In each scene its row can have another place.', 5200); emit('sel'); emit('rows');
}
/* ---- filling the frame ---- */
const canFill = (it) => it.type === 'image' && it.media && !it.m3 && !it.main && !it.who && !it.on && !it.ins && !it.parent && !it.stick;
export function fillFrame(it) { it.plate = true; it.size = 1; delete it.old9; for (const [q, v] of Object.entries({ x: 0.5, y: 0.5, sc: 1, rot: 0, rx: 0, ry: 0, sx: 1, sy: 1 })) { it.a[q] = v; delete it.k[q]; } if (it.look.card) it.look.card = false; commit('Fills the frame'); emit('sel'); }
export const fillSec = (it) => { if (!canFill(it) && !canMove(it)) return null; const row = [canFill(it) && btn('Fill the frame', () => fillFrame(it)), canMove(it) && btn('Send to back', () => step(-2))].filter(Boolean); return row.length ? sec(null, h('div.row', null, row)) : null; };
/** how wide a picture is. One that fills the frame gets a size of its own when this is changed */
export const wideOf = (it) => Math.round(half(A.P, it, A.media)[0] * 2), setWide = (it, v) => { if (it.plate) { it.plate = false; delete it.old9; delete it.low; } it.size = v; };
/* ---- a video that begins again ---- */
export function lapTog(it) { const a = A.media.get(it.media); if (!a || a.kind !== 'video' || it.main || it.who || !(a.dur > 0.2)) return null; const long = it.end - it.start > (it.pcs ? Math.max(...it.pcs.map((p) => p.t + M.pieceLen(p))) - (it.trim || 0) : a.dur - (it.trim || 0)) + 0.1; if (!long && !it.lap) return null; return tog('Repeat when it is over', !!it.lap, (v) => { if (!v) { it.pcs = structuredClone(it.lap.base); delete it.lap; return commit('The video plays once'); } const t0 = it.trim || 0, base = (it.pcs || [{ t: 0, s: 0, d: a.dur, r: 1, v: 1 }]).map((p) => ({ ...p })).filter((p) => p.t + M.pieceLen(p) > t0 + 0.02).map((p) => { const c = Math.max(0, t0 - p.t); return { ...p, t: M.r3(p.t + c - t0), s: M.r3(p.s + c * (p.r || 1)), d: M.r3(p.d - c * (p.r || 1)) }; }); it.lap = { base, len: M.r3(Math.max(...base.map((p) => p.t + M.pieceLen(p)))) }; it.pcs = structuredClone(base); it.trim = 0; commit('The video repeats'); }, 'Otherwise its last picture stays'); }
