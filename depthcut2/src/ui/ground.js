// 3D objects and everything else that stands in the scene: down to the ground, at once or as a fall.
import { A, commit, emit, seek } from './state.js';
import * as M from '../core/model.js';
import { menu, toast } from './dom.js';
import { isReal, ready3, bodyOf, boxOf } from '../render/stage3.js';
import { stand } from '../render/frame.js';
/** how high the ground lies, in project pixels below the middle of the picture */
export const groundY = () => A.P.size[1] * 0.75;
/** the lowest point of an item in the world */
function lowest(it, t) { if (isReal(it) && ready3()) { const b = bodyOf(A.P, it, t, A.media), B = boxOf(A.P, it, t, A.media); if (B) { const T = window.DC3D.THREE, v = new T.Vector3(); let m = 1e9; for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) m = Math.min(m, v.set(B[x][0], B[y][1], B[z][2]).applyMatrix4(b.M).y); return -m; } return b.at[1] + b.r; } const p = stand(A.P, it, t, A.media); return p.y + p.hh * p.sc; }
const d0 = (it, t) => Math.max(0.1, stand(A.P, it, t, A.media).d);
/** v in the item's own share of the height that brings it down to the ground */
const down = (it, t) => (groundY() - lowest(it, t)) / d0(it, t) / A.P.size[1];
export function toGround(it, how) {
  const t = Math.max(it.start, Math.min(it.end - 1e-3, A.t)); let d = down(it, t); if (it.space !== 'world') return toast('Make it free first: something fixed on the screen has no ground.'); if (how === 'place') { if (Math.abs(d) < 1e-4) return toast('It stands on the ground already.'); it.a.y = M.r3((it.a.y ?? 0.5) + d); for (const k of it.k.y || []) k.v = M.r3(k.v + d); commit('Placed on the ground'); return emit('sel'); }
  /* a fall: from where it is, or from above the picture when it stands already. Then two small bounces */
  const y0 = M.valuesAt(it, t).y, high = d > 0.04 ? 0 : 0.95, y1 = y0 + d, from = y1 - Math.max(d, high), H = y1 - from, sec = Math.max(0.35, Math.min(1.1, 0.62 * Math.sqrt(H / 0.6))), T = M.frame(A.P, t), room = it.end - T; if (room < 0.4) return toast('Move the playhead earlier: there is no time left for the fall.'); const k = Math.min(1, room / (sec * 1.9)), tr = (it.k.y || []).filter((q) => q.t < T - 1e-3), add = (u, v, e, s) => tr.push({ t: M.r3(T + u * k), v: M.r3(v), e, ...(s != null ? { s } : {}) });
  const soft = how === 'soft', b1 = soft ? 0 : 0.16 * H, b2 = b1 * 0.25; add(0, from, 'hold'); if (soft) add(sec * 1.3, y1, 'inout', 0.4); else { add(sec, y1, 'bz(0.55,0,0.9,0.7)'); add(sec + 0.2, y1 - b1, 'bz(0.15,0.5,0.45,1)'); add(sec + 0.4, y1, 'bz(0.55,0,0.85,0.5)'); add(sec + 0.5, y1 - b2, 'bz(0.15,0.5,0.45,1)'); add(sec + 0.6, y1, 'bz(0.55,0,0.85,0.5)'); }
  it.k.y = tr; it.a.y = M.r3(y1); commit('Falls to the ground'); emit('sel'); seek(T); emit('playfor', sec * k * 1.9 + 0.4);
}
export const dropMenu = (at, it) => menu(at, groundItems(it));
export const groundItems = (it) => [{ t: 'Place it on the ground', i: 'ground', f: () => toGround(it, 'place') }, { t: 'Let it fall, with a bounce', i: 'play', f: () => toGround(it, 'fall') }, { t: 'Let it sink down softly', i: 'play', f: () => toGround(it, 'soft') }];
