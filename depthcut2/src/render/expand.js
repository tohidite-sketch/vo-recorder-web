// What is on the timeline once can stand in the picture many times: a repeater makes copies, particles are spread over several depths.
// Both are worked out here for one moment, so that everything after this (depth, cameras, 3D, effects) treats every copy as an ordinary item.
import { at, starts, sceneAt, homeOf, valuesAt, byId } from '../core/model.js';
import { clamp } from '../core/ease.js';

const rnd = (n) => { const x = Math.sin(n * 91.713 + 3.17) * 43758.5453; return x - Math.floor(x); };
const back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);

/**
 * A long video: only what can be seen around time t. That is what runs then, the backdrops of the scenes on both sides,
 * and everything these belong to, follow, go along or are taken from. The order stays as it is on the timeline.
 */
export function narrow(P, t, span) {
  const L = P.items; if (L.length < 48) return P; const st = starts(P), i = sceneAt(P, t), S = P.scenes, wide = 0.7 + Math.max(...[i - 1, i].map((j) => (S[j] && S[j].out && S[j].out.type !== 'cut' ? S[j].out.dur || 0 : 0))), a = (span ? st[i] : t) - wide, b = (span ? st[i] + S[i].dur : t) + wide, p0 = st[Math.max(0, i - 1)] - 0.01, p1 = (st[Math.min(S.length - 1, i + 1)] ?? 0) + 0.02;
  const want = new Set(), ask = (id) => { if (id && !want.has(id)) want.add(id); }; for (let j = Math.max(0, i - 1); j <= Math.min(S.length - 1, i + 1); j++) { const s = S[j], o = s.out || {}; ask(o.el); ask(o.el2); ask(o.objA && o.objA.el); ask(o.objB && o.objB.el); if (s.cam && s.cam.fo) ask(s.cam.fo.id); for (const m of s.moves || []) ask(m.el); }
  const keep = new Set(), box = new Set(); const take = (x) => { keep.add(x.id); if (x.type === 'group' || x.hold) box.add(x.id); ask(x.parent); if (x.fo) ask(x.fo.id); if (x.fp) ask(x.fp.id); if (x.stick) ask(x.stick.id); if (x.on) ask(x.on.id); if (x.who) ask(x.who.of); if (x.pt) ask(x.pt.obj); if (x.rep) ask(x.rep.line); if (x.mo && x.mo.to) ask(x.mo.to.id); };
  for (const x of L) if ((x.start <= b && x.end >= a) || (x.plate && x.start >= p0 && x.start <= p1)) take(x);
  for (let n = 0; n < 12; n++) { let more = false; for (const x of L) if (!keep.has(x.id) && (want.has(x.id) || (x.parent && box.has(x.parent)))) { take(x); more = true; } if (!more) break; }
  return keep.size === L.length ? P : { ...P, items: L.filter((x) => keep.has(x.id)) };
}

const kept1 = { P: null, i: -1, ver: -1, n: 0, R: null };
/** the same for a whole scene, worked out once: while it plays, no picture has to look through the whole video */
export function sceneOnly(P, t, ver) { if (!P || P.items.length < 48) return P; const i = sceneAt(P, t), k = kept1; if (k.P === P && k.i === i && k.ver === ver && k.n === P.items.length) return k.R; Object.assign(k, { P, i, ver, n: P.items.length, R: narrow(P, t, true) }); return k.R; }

/* ---- the repeater: it.rep = { k, n, … } ---- */
export const REPK = { row: 'Row', grid: 'Grid', circle: 'Circle', path: 'Along a line' };
export const mkRep = (o = {}) => ({ k: 'row', n: 5, cols: 5, gx: 0.15, gy: 0.15, dir: 0, mid: true, r: 1.6, a0: -90, sweep: 360, face: false, line: null, back: 0, stag: false, ds: 1, dr: 0, dop: 1, every: 0, rnd: 0, rs: 0, rr: 0, mix: false, lag: 0, ...o });
/** where copy i of n stands, before the object's own size: x, y in project px at size 1, z how much farther, s size, r turn, o opacity */
export function spotOf(R, i, n, hw, hh, along) {
  const w = hw * 2, h = hh * 2, c = { x: 0, y: 0, z: 0, s: 1, r: 0, o: 1 }, q = n > 1 ? i / (n - 1) : 0;
  if (R.k === 'row') { const a = (R.dir * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), step = Math.min(w / Math.max(1e-3, Math.abs(ca)), h / Math.max(1e-3, Math.abs(sa))) * (1 + R.gx), u = (i - (R.mid ? (n - 1) / 2 : 0)) * step; c.x = ca * u; c.y = sa * u; }
  else if (R.k === 'grid') {
    const cols = Math.max(1, Math.round(R.cols)), row = Math.floor(i / cols), rows = Math.ceil(n / cols), last = row === rows - 1 ? n - row * cols : cols, wide = R.mid ? (row === rows - 1 && !R.stag ? Math.min(cols, Math.ceil(last)) : cols) : 0; c.x = ((i % cols) - (R.mid ? (wide - 1) / 2 : 0) + (R.stag && row % 2 ? 0.5 : 0) - (R.stag && R.mid ? 0.25 : 0)) * w * (1 + R.gx);
    if (R.back > 0) { /* the rows behind: farther, smaller, their feet nearer to the horizon */ c.z = row * R.back * 0.42; const f = 1 / (1 + c.z); c.x *= f; c.s *= f; c.y = -(1 - f) * hh * (1.6 + 5 * Math.max(0, R.gy + 0.35)); } else c.y = (row - (R.mid ? (Math.ceil(n / cols) - 1) / 2 : 0)) * h * (1 + R.gy);
  } else if (R.k === 'circle') { const full = Math.abs(R.sweep) >= 359.9, a = R.a0 + (full ? (R.sweep * i) / Math.max(1, n) : R.sweep * q), A = (a * Math.PI) / 180, r = R.r * Math.max(w, h); c.x = Math.cos(A) * r; c.y = Math.sin(A) * r; if (R.face) c.r += a + 90; }
  else if (R.k === 'path' && along) { const p = along(q); if (p) { c.ax = p.x; c.ay = p.y; if (R.face) c.r += p.a; } }
  c.s *= 1 + (R.ds - 1) * q; c.r += R.dr * i; c.o *= clamp(1 + (R.dop - 1) * q, 0, 1);
  if (R.rnd) { c.x += (rnd(i * 3.1 + 1) - 0.5) * w * R.rnd * c.s; c.y += (rnd(i * 5.7 + 2) - 0.5) * h * R.rnd * 0.6 * c.s; } if (R.rs) c.s *= 1 + (rnd(i * 7.3 + 3) - 0.5) * R.rs; if (R.rr) c.r += (rnd(i * 9.1 + 4) - 0.5) * 2 * R.rr; if (R.mix && rnd(i * 4.4 + 5) > 0.5) c.f = 1; return c;
}
/** all copies of it at time t, the first one included. L: everything in the picture, H: { half, along } from the renderer */
export function copiesOf(P, it, t, H, max = 600) {
  const R = { ...mkRep(), ...it.rep }, n = clamp(R.n, 0, max), N = Math.ceil(n - 1e-6), [hw, hh] = H.half(it), way = R.k === 'path' ? H.along(R.line, t) : null, out = []; if (R.k === 'path' && !way) return [{ ...it, rep: null, _b: it.id }];
  const kids = it.type === 'group' || it.hold ? below(P, it.id) : null, vid = it.media && H.video(it);
  for (let i = 0; i < N; i++) {
    const part = Math.min(1, n - i), late = i * Math.max(0, R.every), c = spotOf(R, i, Math.max(1, R.k === 'circle' ? n : R.mid ? n : N), hw, hh, way); if (part < 1) { c.s *= Math.max(0.001, back(part)); c.o *= clamp(part * 3, 0, 1); } if (late && t < it.start + late) break;
    const id = i ? `${it.id}~${i}` : it.id, lag = R.lag && i ? rnd(i * 2.7 + 8) * R.lag : 0, k = { ...it, id, _b: it.id, _c: c, rep: null, depth: (it.depth || 0) + c.z }; if (late) { k.start = it.start + late; if (vid) k.trim = (it.trim || 0) + late; } if (lag) k.trim = (k.trim || 0) + lag; if (c.f) k.flip = !it.flip; out.push(k);
    if (kids && i) { const nid = new Map([[it.id, id], ...kids.map((x) => [x.id, `${x.id}~${i}`])]); for (const x of kids) out.push({ ...x, id: nid.get(x.id), _b: x._b || x.id, parent: nid.get(x.parent) || x.parent, depth: (x.depth || 0) + c.z, ...(late ? { start: x.start + late } : {}) }); }
  }
  /* what is farther is drawn first, also where nothing sorts by depth */ return out.some((x) => x._c && x._c.z) ? out.map((x, i) => [x, i]).sort((a, b) => ((b[0]._c || {}).z || 0) - ((a[0]._c || {}).z || 0) || a[1] - b[1]).map((q) => q[0]) : out;
}
function below(P, id) { const o = []; for (const x of P.items) if (x.parent === id) { o.push(x); if (x.type === 'group' || x.hold) o.push(...below(P, x.id)); } return o; }

/** particles stand at several depths: [how much farther (parts of its depth), which share of them] */
export const SLICES = [[0.95, 0.34], [0.35, 0.3], [-0.16, 0.24], [-0.42, 0.12]];
/** the project of this moment with every copy as an item of its own */
export function expand(P, t, H, o = {}) {
  let any = false; for (const x of P.items) if ((x.rep && x.rep.k) || x.type === 'part') { any = true; break; } if (!any) return P;
  const L = [], before = new Map(), after = new Map(); for (const x of P.items) {
    if (x.hidden || t < x.start - 1 || t > x.end + 1) { L.push(x); continue; }
    if (x.type === 'part' && x.pt) { const q = x.pt, ob = q.from === 'obj' && q.obj ? byId(P, q.obj) : null, sp = ob ? ob.space : x.space, d0 = ob ? ob.depth || 0 : x.depth || 0, thick = q.depth > 0.01, S = (thick ? SLICES : [[-0.02, 1]]).map(([z, share], k) => ({ ...x, id: `${x.id}~${k}`, _b: x.id, _s: k, _z: thick ? z * q.depth : 0, _n: share, space: sp, depth: d0 + (thick ? z * q.depth : ob ? -0.01 : 0), a: { ...x.a, x: 0.5, y: 0.5, sc: 1, rot: 0, sx: 1, sy: 1, dz: 0, rx: 0, ry: 0 }, _bl: thick && z < -0.3 ? 3.2 * q.depth * q.size : 0, k: x.k.op ? { op: x.k.op } : {}, parent: null, _e: x })); if (ob && sp !== 'world') { before.set(ob.id, [...(before.get(ob.id) || []), ...S.filter((s) => s._z > 0)]); after.set(ob.id, [...(after.get(ob.id) || []), ...S.filter((s) => !(s._z > 0))]); } else L.push(...S); L.push(x); continue; }
    if (x.rep && x.rep.k && x.type !== 'fx' && !x.caps && !x.main && !x.who && !x.plate) { L.push(...copiesOf(P, x, t, H, o.fast ? 90 : 600)); continue; } L.push(x);
  }
  const items = before.size || after.size ? L.flatMap((x) => (before.has(x.id) || after.has(x.id) ? [...(before.get(x.id) || []), x, ...(after.get(x.id) || [])] : [x])) : L; return { ...P, items };
}
void at; void homeOf; void valuesAt;
