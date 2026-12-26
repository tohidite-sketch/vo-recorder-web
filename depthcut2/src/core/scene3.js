// Every new scene has a 3D camera (s.c3). It is drawn in true 3D as soon as something needs that; until then the quicker flat way gives the same picture.
import { homeOf } from './model.js';
const TURN = ['pan', 'tilt', 'roll'], M3 = { goto: 1, around: 1, fly: 1, path: 1 };
export function needs3(P, s) {
  if (s.moves.some((m) => M3[m.k])) return true; const c = s.cam; if (c.on && TURN.some((q) => (q !== 'roll' && Math.abs(c.a[q] || 0) > 0.01) || (q !== 'roll' && (c.k[q] || []).some((k) => Math.abs(k.v) > 0.01)))) return true; const i = P.scenes.indexOf(s); return P.items.some((x) => ((x.m3 && x.m3.real && !x.plate) || x.on) && P.scenes[homeOf(P, x)] === P.scenes[i]);
}
