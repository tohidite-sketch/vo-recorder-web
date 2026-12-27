import '../render/filters.js';
// What the drawing library (draw.js, pages.js) sees of the open project. It was written for Depth Cut 1, where an item was
// called an element and had other field names, so this file shows each item in that shape and answers its questions about place and size.
export let P = { size: [1920, 1080], fps: 30, shots: [], els: [] }, K = 1, FW = 1920, FH = 1080, playhead = 0, playing = false, exporting = false, draftQ = false, liteQ = 0, audio = null, fb = null, camRest = false, EDIT = null;
export const hasFilter = (() => { try { return 'filter' in document.createElement('canvas').getContext('2d'); } catch { return false; } })();
export const W = () => P.size[0], H = () => P.size[1], boxes = [], sel = { ids: [] }, focal = () => W() * 1.3889, view = 'canvas', zoom = 1;
let host = {}, media = null, proj = null, st = [], X = null, changed = () => {};
/** connect the renderer once: { geom, half, drawItem, inout, camera } */
export const wire = (o) => Object.assign(host, o);
export const setMedia = (m, f) => { media = m; changed = f || changed; };
export const mark = () => changed();
export const say = (t, ms) => (host.toast || console.info)(t, ms);
/** which project, how large the picture is, and which moment */
export function setEnv(o) {
  if (o.P && o.P !== proj) { proj = o.P; P = { get size() { return proj.size; }, get fps() { return proj.fps; }, get shots() { return proj.scenes; }, get els() { return proj.items.map(view_); } }; }
  if (o.st) st = o.st; if (o.X) X = o.X; if (o.w) { FW = o.w; FH = o.h; } if (o.k) K = o.k; if ('t' in o) playhead = o.t; if ('playing' in o) playing = o.playing; if ('final' in o) exporting = o.final; if ('draft' in o) draftQ = o.draft; if ('lite' in o) liteQ = o.lite; if ('audio' in o) audio = o.audio; if ('fb' in o) fb = o.fb; if ('edit' in o) EDIT = o.edit;
}
export const canvasSize = (w, h) => { FW = w; FH = h; };
const TY = { mark: 'markup', group: 'null', fx: 'overlay' };
const KEYV = (k) => (k ? { on: true, color: k.c, tol: k.tol, soft: k.soft, spill: k.spill } : { on: false });
/** an item, described the way the library expects. Data it may fill in (rig, builder parts) is shared, not copied. */
export function view_(it) {
  const L = it.look || {};
  return { it, id: it.id, name: it.name, type: TY[it.type] || it.type, start: it.start, end: it.end, size: it.size, color: it.color, parent: it.parent, hidden: it.hidden, locked: it.locked, shape: it.shape, sh: it.sh, co: it.co, mk: it.mk, cb: it.cb, get rig() { return it.rig; }, set rig(v) { it.rig = v; }, ov: it.ov, fx: it.hl, fxs: it.layers, erase: it.erase, img: it.media, ap: it.ap, aspd: it.apSp, aloop: it.apLoop, get m3() { return it.m3; }, set m3(v) { it.m3 = v; }, toff: it.trim || 0, z: it.depth || 0, pin: it.space === 'world', stay: false, text: it.text, tx: it.tx, capw: it.capw, border: !!L.card, enterT: it.in.k, enterD: it.in.d, exitT: it.out.k, exitD: it.out.d, fxDir: it.in.dir || 'left', _live: it._live, style: it.style || 'custom', dr: it.dr, mo: it.mo, ln: it.ln, segs: it.shp || [{}],
    look: { ...L, key: KEYV(L.key), edge: L.rough, glow: L.glow > 0, glowSize: L.glow * 40, glowColor: L.glowC, glowAmt: L.glowAmt } };
}
const E_ = (e) => e.it || e;
export const isL = (e) => !!E_(e).plate, isN = (e) => E_(e).type === 'group';
export const isO = (e) => E_(e).type === 'fx';
export const evalEl = (e, t) => ({ op: host.op(E_(e), t) });
export const elById = (id) => { const x = proj && proj.items.find((q) => q.id === id); return x ? view_(x) : null; };
export const kids = (e) => proj.items.filter((q) => q.parent === e.id).map(view_);
export const starts = () => ({ a: st, tot: st.total });
export const total = () => st.total;
export const homeIdx = (e) => host.home(proj, E_(e));
export const elHalf = (e) => host.half(proj, E_(e), media);
export const keySrc = (e, a) => { const it = E_(e); if (!a || !a.el) return null; const k = it.look && it.look.key, b = k ? media.key(a, k, a.kind === 'video') : null, c = host.cut(it, a, b || a.el); return c === a.el ? b : c; };
/** where an item is on the screen: X, Y, rot, sc and its half width and height */
export const placeOf = (e, t) => host.geom(proj, E_(e), t, media, st);
export function elGeom(e, t) {
  const G = host.geom(proj, E_(e), t, media, st), r = (G.rot * Math.PI) / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  return { ...G, dz: 0, hw: G.hw * G.sc, hh: G.hh * G.sc, bw: (G.hw * c + G.hh * s) * G.sc, bh: (G.hw * s + G.hh * c) * G.sc };
}
export function elBox(e, t) { const x = E_(e); if (x.type === 'group') { const L = proj.items.filter((q) => q.parent === x.id && !q.hidden).map((q) => elBox(q, t)); if (L.length) return { x0: Math.min(...L.map((b) => b.x0)), y0: Math.min(...L.map((b) => b.y0)), x1: Math.max(...L.map((b) => b.x1)), y1: Math.max(...L.map((b) => b.y1)) }; } const G = elGeom(e, t); return { x0: G.X - G.bw, x1: G.X + G.bw, y0: G.Y - G.bh, y1: G.Y + G.bh }; }
export const inout = (e, t) => host.inout(E_(e), t);
export function drawEl(g, e, t, o = {}) { host.drawItem(g, proj, E_(e), t, { ...X, plain: o.plain || false, hlIn: o.hlIn || X.hlIn, fxIn: o.fxIn || X.fxIn, mb: o.mb || X.mb, fxNo: true, keep: true }); }
export const paintBody = (g, e, tt, k, o) => host.body(g, proj, E_(e), tt, media, o || {});
export const screenPic = (c, i, t) => host.scenePic(c, i, t);
export const evalCam = (s, u) => host.camera(proj, s, u);
export const camMat = (c) => c.M || null;
export const camOf = (e, t) => { const i = homeIdx(e); return host.camera(proj, proj.scenes[i], t - st[i]); };
export const isLit = (s) => !!(s && s.lights && s.lights.on);
/** files by name, in the shape the library expects */
export const assets = new Proxy({}, { get: (_, n) => (media && typeof n === 'string' ? media.m.get(n) : undefined), has: (_, n) => !!media && media.m.has(n), set: (_, n, v) => { media.m.set(n, Object.assign(v, { name: n, kind: v.m3 ? 'model' : v.anim ? 'anim' : v.kind || 'image' })); return true; }, deleteProperty: (_, n) => { media.m.delete(n); return true; }, ownKeys: () => (media ? [...media.m.keys()] : []), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
