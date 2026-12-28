// Every new scene has a 3D camera (s.c3). It is drawn in true 3D as soon as something needs that; until then the quicker flat way gives the same picture.
import { homeOf } from './model.js';
/* ---- the two cameras: 2.5D slides, comes closer and turns up to LIM degrees; 3D goes anywhere. s.cm: '2' or '3', chosen for every scene ---- */
export const LIM = 20;
const far = (c) => ['pan', 'tilt'].some((q) => Math.abs(c.a[q] || 0) > LIM + 0.01 || (c.k[q] || []).some((k) => Math.abs(k.v) > LIM + 0.01));
/** something in this scene goes farther than the 2.5D camera can */
export const needsTurn = (s) => s.moves.some((m) => M3[m.k]) || (s.cam.on && far(s.cam));
/** a scene from before the choice opens in 3D when it uses it */
export const free3 = (s) => (s.cm ? s.cm === '3' : needsTurn(s));
const TURN = ['pan', 'tilt', 'roll'], M3 = { goto: 1, around: 1, fly: 1, path: 1 };
export function needs3(P, s) {
  if (s.moves.some((m) => M3[m.k])) return true; const c = s.cam; if (c.on && TURN.some((q) => (q !== 'roll' && Math.abs(c.a[q] || 0) > 0.01) || (q !== 'roll' && (c.k[q] || []).some((k) => Math.abs(k.v) > 0.01)))) return true; const i = P.scenes.indexOf(s); const f3 = free3(s), way = (x) => f3 && ['rx', 'ry'].some((q) => Math.abs(x.a[q] || 0) > 85 || (x.k[q] || []).some((k) => Math.abs(k.v) > 85)); return P.items.some((x) => (way(x) || (x.m3 && x.m3.real && !x.plate) || x.on) && P.scenes[homeOf(P, x)] === P.scenes[i]);
}
