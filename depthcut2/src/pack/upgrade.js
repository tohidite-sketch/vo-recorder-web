// Fills in and checks everything the drawing library reads, whether a project comes from Depth Cut 1, from version 2.0 or from this one.
import * as D from './draw.js';
import { newModel, V0, P0 } from './model.js';
import { cutOut, syncMain, LOOK, TX, mkItem, starts, t3, freePlates } from '../core/model.js';
import { view_, setEnv } from './env.js';
const SH2 = { polygon: 'poly' }, OUT2 = { black: 'fadeblack', flash: 'fadewhite' };
const HL = { region: null, edge: 'glow', edgeC: '#ffd21f', edgeW: 8, ov: 'shine', ovC: '#ffffff', spot: 'none', at: 0, dur: 0, speed: 1, din: 0, dout: 0 };
export const mkHL = (o = {}) => ({ id: D.uid('h'), ...HL, ...o });
/** print dots from before are the same thing as the halftone effect, so they join the list of effects */
/** the rough edges from before are an effect now: what was cut paper is cut with scissors, the ink stamp is the rubber stamp, and the rest are the looks under Digital look off */
export function roughToLayer(it) {
  const E = it.look && it.look.rough; if (!E) return; delete it.look.rough; for (const q of Object.keys(it.k || {})) if (/^(~?look\.)rough\./.test(q)) delete it.k[q]; if (!E.on) return; const n = (v, d) => (Number.isFinite(+v) ? +v : d), k = { print: 'wprint', cut: 'escis', stamp: 'estamp', soft: 'wsoak', hand: 'whand', worn: 'wpaint' }[E.pre] || (n(E.wob, 0) > 0.35 ? 'whand' : 'wprint'), f = { ...D.fxDefaults(k), sd: 1 + (Math.round(n(E.seed, 3)) % 60) };
  if (k[0] === 'w') Object.assign(f, { mv: Math.max(0, Math.min(12, n(E.boil, 0))), wn: E.pre ? 1 : Math.max(0.2, Math.min(2, n(E.ink, 0.3) / 0.3)) }); if (k === 'estamp') f.own = 'o'; const L = [{ id: D.uid('f'), type: k, on: true, blend: 'source-over', amt: 1, f }]; if (E.ec && E.ecw > 0) L.push({ id: D.uid('f'), type: 'stroke', on: true, blend: 'behind', amt: 1, f: { ...D.fxDefaults('stroke'), w: Math.max(1, Math.min(60, E.ecw)), col: E.ec } }); it.layers = [...L, ...(it.layers || [])];
}
export function dotsToLayer(it) { const L = it.look; if (!L || !(L.half > 0) || (it.k && (it.k['~look.half'] || it.k['look.half']))) return; it.layers = [...(it.layers || []), { id: D.uid('f'), type: 'halftone', on: true, blend: 'source-over', amt: 1, f: { ...D.fxDefaults('halftone'), cell: L.half, mode: 'own' } }]; delete L.half; }
export function fixItem(it) {
  it.look = Object.assign(LOOK(), it.look);
  if (it.type === 'text') it.tx = Object.assign(TX(), it.tx);
  if (it.dr) it.dr = D.cleanDr(it.dr) || it.dr;
  if (it.type === 'shape' && !it.dr) { if (SH2[it.shape]) it.shape = SH2[it.shape]; if (it.shape !== 'pillar' && it.shape !== 'tree') { if (!it.sh) { it.sh = D.mkSh(it.shape === 'path' ? 'rect' : it.shape, { sw: +it.stroke || 0, sc: it.strokeC || '#ffffff', ...(it.asp ? { asp: it.asp } : {}), ...(it.radius ? { rad: Math.min(1, it.radius * 2) } : {}), ...(it.fill === false ? { fill: 'none' } : {}) }); for (const q of ['asp', 'stroke', 'strokeC', 'radius', 'fill', 'nodes']) delete it[q]; } else it.sh = D.cleanSh(it.sh, it.shape); } }
  if (it.type === 'fx') { if (!it.ov) it.ov = { kind: it.fx ? it.fx.k : 'grain', amt: it.fx ? it.fx.amt : 1, fin: 0, fout: 0 }; delete it.fx; it.ov = D.cleanOv(it.ov); }
  if (it.type === 'callout') it.co = D.cleanCo(it.co || {});
  if (it.type === 'mark') it.mk = D.cleanMk(it.mk || {});
  if (it.type === 'char') { it.cb = D.cleanCb(it.cb || {}); it.rig = D.cleanRig(it.rig || { kind: 'parts' }); }
  else if (it.rig) it.rig = D.cleanRig(it.rig);
  if (it.type === 'fx') { /* an overlay from before is an effect layer with one effect */ const o = it.ov, id = D.uid('f'); it.type = 'adj'; it.in = o.fin > 0 ? { k: 'fade', d: o.fin } : { k: 'none', d: 0.3 }; it.out = o.fout > 0 ? { k: 'fade', d: o.fout } : { k: 'none', d: 0.3 }; it.layers = [{ id, type: 'over', on: true, blend: 'source-over', amt: 1, f: { ov: { ...o, fin: 0, fout: 0 } } }]; delete it.ov; for (const q of Object.keys(it.k || {})) if (q.startsWith('~ov.')) { const n = '~layers.0.f.ov.' + q.slice(4); it.k[n] = it.k[q]; delete it.k[q]; if (it.kn && it.kn[q]) { it.kn[n] = it.kn[q]; delete it.kn[q]; } } }
  if (it.layers) it.layers = D.cleanFxs(it.layers);
  dotsToLayer(it);
  roughToLayer(it);
  if (it.m3) { const m = newModel(it.m3); m.v = { ...V0, ...m.v }; for (const k in m.pt || {}) m.pt[k] = { keys: [], ...m.pt[k], v: { ...P0, ...m.pt[k].v } }; it.m3 = m; }
  if (it.hl) it.hl = it.hl.map((h) => mkHL(h));
  return it;
}
/** a scene used to have lights of its own. They are items now: a darker room, and a lamp or a spot for each light, so that every one can be moved and changed */
function lampsOf(P) {
  const a = starts(P), [W, H] = P.size; P.scenes.forEach((s, i) => {
    const L = s.lights; s.lights = null; if (!L || !L.on || s.real) return; const A = a[i], B = t3(a[i] + s.dur), O = [], amb = Math.max(0.02, Math.min(1, L.amb)), put = (name, lt, o) => O.push(mkItem('light', A, B, { name, space: 'screen', lt, ...o }));
    if (amb < 0.985 || L.ambC.toLowerCase() !== '#ffffff') put('Room light', { k: 'room', c: L.ambC, i: amb, full: 1, asp: Math.round((H / W) * 1000) / 1000 }, { size: W });
    for (const q of L.list) {
      const ch = (c) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16) / 255), dim = ch(L.ambC).map((v) => Math.max(0.03, v * amb)), up = (v) => ch(q.c).map((c, n) => (dim[n] + 0.85 * Math.min(1.5, Math.max(0, v)) * c) / dim[n]), /* how much brighter each colour gets there, as the strength and colour that do the same to a darkened picture */
        mixd = (V) => { const m = Math.max(0.04, ...V); return { i: Math.round(m * 100) / 100, c: '#' + V.map((x) => Math.round((Math.max(0, x) / m) * 255).toString(16).padStart(2, '0')).join('') }; }, glow = (v) => mixd(up(v).map((r) => Math.min(0.92, 1 - 1 / r))), beam = (v) => mixd(up(v).map((r) => Math.min(2, Math.log(r)))), way = (x, y) => (q.type === 'spot' ? [x + (Math.cos((q.ang * Math.PI) / 180) * q.r) / 2, y + (Math.sin((q.ang * Math.PI) / 180) * q.r * W) / 2 / H] : [x, y]), p = way(q.x, q.y), it = { a: { x: p[0], y: p[1] }, k: {} }, move = q.anim && (q.x2 != null || q.y2 != null);
      if (move) { const e = way(q.x2 ?? q.x, q.y2 ?? q.y); it.k = { x: [{ t: A, v: p[0] }, { t: B, v: e[0], e: 'inout' }], y: [{ t: A, v: p[1] }, { t: B, v: e[1], e: 'inout' }] }; }
      if (q.type === 'spot') put(q.name || 'Spot', { k: 'spot', ...beam(q.i), ang: q.cone * 1.15, soft: q.soft, asp: 1, mul: 1 }, { size: Math.round(q.r * W), a: { ...it.a, rot: q.ang - 90 }, k: it.k });
      else if (q.type === 'sun') put(q.name || 'Sun', { k: 'lamp', ...glow(q.i * 0.7), soft: Math.max(0.5, q.soft), asp: 1, mul: 1 }, { size: Math.round(W * 3.4), ...it });
      else if (q.type === 'rim') put(q.name || 'Edge light', { k: 'lamp', ...glow(q.i * 0.16), soft: 0.8, asp: 1, mul: 1 }, { size: Math.round(q.r * W * 1.8), ...it });
      else put(q.name || 'Lamp', { k: q.flick > 0.2 ? 'flicker' : 'lamp', ...glow(q.i * (L.list.filter((x) => x.type === 'point').length > 1 ? 0.42 : 0.72)), soft: Math.max(0.3, q.soft), asp: 1, mul: 1, ...(q.flick > 0.2 ? { sp: 1, hard: Math.min(0.5, q.flick * 0.25) } : {}) }, { size: Math.round(q.r * W * 2.5), ...it });
    }
    /* over everything that stands in the scene, under what is fixed on the screen */
    const on = P.items.findIndex((x) => (x.space === 'screen' || x.caps) && x.type !== 'fx' && x.start < B && x.end > A); P.items.splice(on < 0 ? P.items.length : on, 0, ...O);
  });
}
export function upgrade(P) {
  P.main = P.main || null; P.chars = P.chars || []; P.styles = P.styles || [];
  for (const s of P.scenes) { let o = s.out || {}; if (o.type === 'lcut' || o.type === 'jcut') o = { ...o, type: 'cut', snd: o.snd || { k: o.type[0], d: 0.7 } }; s.out = Object.assign(cutOut(), o, { type: OUT2[o.type] || o.type || 'cut' }); if (['left', 'right', 'up', 'down'].includes(o.dir) && !('edge' in o)) { s.out.tdir = o.dir; s.out.dir = 'auto'; } if (s.lights) s.lights = D.cleanLights(s.lights); }
  lampsOf(P);
  const wasF = new Set(P.items.filter((x) => x.type === 'fx')); P.items.forEach(fixItem); if (!P.ov2) { /* overlays used to lie over everything, on whichever row they were */ P.ov2 = 1; const F = (x) => wasF.has(x); P.items = [...P.items.filter((x) => !F(x) && !x.caps), ...P.items.filter(F), ...P.items.filter((x) => x.caps)]; } if (!P.free) { P.free = 1; freePlates(P); } syncMain(P); setEnv({ P }); for (const it of P.items) if (it.type === 'char') D.charSync(view_(it)); return P;
}
