// Real 3D: a scene in which the objects have true depth. 3D models, pictures and text stand in one space and are seen by one camera.
// World: x to the right, y down, z away from the camera, in project pixels. The frame itself is F away from the resting camera.
import { clamp } from '../core/ease.js';
import { valuesAt, starts, homeOf, personOf, clipTime, PROPS, KEYS } from '../core/model.js';
import { drawItem, half, inout, stand, rigAt, order } from './frame.js';
import { load3D, stateAt, timeIn, viewAt, onModel } from '../pack/model.js';
import { view_ as view, assets, mark } from '../pack/env.js';

const R = Math.PI / 180, C = (v) => [v[0], -v[1], -v[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a) || 1;
export const focalOf = (P) => P.size[0] * 1.3889;
/** the graphics part is loaded and works */
export const ready3 = () => !!(window.DC3D && window.DC3D.renderer && !off); let off = false, asked = false;
export function want3() { if (!window.DC3D && !asked) { asked = true; load3D().then(mark, () => (off = true)); } return ready3(); }
export const isReal = (it) => !!(it && it.type === 'image' && it.m3 && it.m3.real && !it.plate && !it.who);
/** the scene of an item is a Real 3D scene, and this item stands in it */
export const inReal = (P, it) => { const s = P.scenes[homeOf(P, it)]; return !!(s && s.real) && it.space === 'world' && !it.caps && it.type !== 'fx'; };
/** the farthest backdrop stays behind everything, so the picture never runs out when the camera turns */
export const backdrop = (P, it) => !!it.plate && order(P, homeOf(P, it))[0] === it;

/* ---- cameras: { p, r, d, w: its place and its three directions, f: focal length, cx, cy: middle, W, H: size of the picture } ---- */
/** the three directions of a camera that is turned by pan, tilt and roll (degrees) */
export function turned(yaw, pitch, roll) { const cr = Math.cos(roll * R), sr = Math.sin(roll * R), cp = Math.cos(yaw * R), sp = Math.sin(yaw * R), ct = Math.cos(pitch * R), st = Math.sin(pitch * R); return { r: [cr * cp + sr * st * sp, sr * ct, -cr * sp + sr * st * cp], d: [-sr * cp + cr * st * sp, cr * ct, sr * sp + cr * st * cp], w: [ct * sp, -st, ct * cp] }; }
/** the camera of the scene at time t; k is how many pixels of the picture one pixel of the project takes */
export function shotCam(P, i, t, k, W, H, ox = 0, oy = 0) { const o = rigAt(P, P.scenes[i], t - starts(P)[i]), [w, h] = P.size; return { p: o.p, ...turned(o.yaw, o.pitch, o.roll), f: focalOf(P) * o.zm * k, cx: ox + (w / 2) * k, cy: oy + (h / 2) * k, W, H, zm: o.zm, k }; }
/** a point of the world in the picture; z is how far it is along the look of the camera */
export function project(cam, q) { const v = add(q, cam.p, -1), z = dot(v, cam.w), n = Math.max(1, z); return [cam.cx + (cam.f * dot(v, cam.r)) / n, cam.cy + (cam.f * dot(v, cam.d)) / n, z]; }
/** the ray under a point of the picture */
export const rayAt = (cam, x, y) => { const a = (x - cam.cx) / cam.f, b = (y - cam.cy) / cam.f, v = [0, 1, 2].map((i) => cam.w[i] + cam.r[i] * a + cam.d[i] * b), n = len(v); return { o: cam.p, v: v.map((q) => q / n) }; };

/* ---- where things stand ---- */
/** the three directions of an item: its right, its down and its away */
export function axesOf(p) { const r = p.rot * R, a = p.rx * R, b = p.ry * R, f = (x, y, z) => { [x, y] = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return [x * Math.cos(b) + z * Math.sin(b), y, -x * Math.sin(b) + z * Math.cos(b)]; }; return [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)]; }
/** a flat item: its middle, its size and its directions. Turned to the camera when it asks for that */
export function placeOf(P, it, t, media, cam) { const p = stand(P, it, t, media), F = focalOf(P), at = [p.x, p.y, p.d * F]; let ax = axesOf(p); if (it.look.face && cam && !it.plate) { const T = turned(Math.atan2(at[0] - cam.p[0], at[2] - cam.p[2]) / R, Math.atan2(cam.p[1] - at[1], Math.hypot(at[0] - cam.p[0], at[2] - cam.p[2])) / R, p.rot); ax = [T.r, T.d, T.w]; } return { ...p, at, ax }; }
const asp = (P, it, media) => half(P, it, media);
/** a 3D object: middle, radius of the ball around it, and how it is turned (a matrix from its own space to the world, in three.js directions) */
export function bodyOf(P, it, t, media) {
  const T = window.DC3D.THREE, p = stand(P, it, t, media), F = focalOf(P), ax = axesOf(p), [hw, hh] = asp(P, it, media), v = viewAt(it, timeIn(it, t)), m = it.m3, tt = timeIn(it, t), I = inout(it, t), r = (Math.min(hw, hh) * p.sc * I.k) / 1.04 / Math.max(0.02, v.dist), at = add(add([p.x, p.y, p.d * F], ax[0], v.x * 2 * hw * p.sc + I.dx), ax[1], v.y * 2 * hh * p.sc + I.dy);
  const B = new T.Matrix4().makeBasis(new T.Vector3(...C(ax[0])), new T.Vector3(...C(ax[1].map((x) => -x))), new T.Vector3(...C(ax[2].map((x) => -x)))), q = new T.Quaternion().setFromEuler(new T.Euler(-clamp(v.pitch, -89.9, 89.9) * R, (v.yaw + m.spin * tt) * R, v.roll * R, 'YXZ')).invert(), rot = new T.Quaternion().setFromRotationMatrix(B).multiply(q);
  return { at, r: Math.max(0.01, r), rot, op: p.op * I.a, M: new T.Matrix4().compose(new T.Vector3(...C(at)), rot, new T.Vector3(r, r, r)) };
}
/** half the width and height of the box around a 3D object, before its own scale */
export const ballHalf = (it, hw, hh, tt) => { const r = Math.min(hw, hh) / 1.04 / Math.max(0.02, viewAt(it, tt).dist); return [r, r]; };

/* ---- three.js ---- */
let cam3 = null, flatS = null, geo = null; const cards = new Map();
function camera3(cam, near, far) { const T = window.DC3D.THREE; if (!cam3) { cam3 = new T.Camera(); cam3.matrixAutoUpdate = false; cam3.matrixWorldAutoUpdate = false; } const r = C(cam.r), u = C(cam.d.map((x) => -x)), b = C(cam.w.map((x) => -x)), p = C(cam.p); cam3.userData.w = new T.Matrix4().set(r[0], u[0], b[0], p[0], r[1], u[1], b[1], p[1], r[2], u[2], b[2], p[2], 0, 0, 0, 1); cam3.projectionMatrix.set((2 * cam.f) / cam.W, 0, 1 - (2 * cam.cx) / cam.W, 0, 0, (2 * cam.f) / cam.H, (2 * cam.cy) / cam.H - 1, 0, 0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near), 0, 0, -1, 0); cam3.projectionMatrixInverse.copy(cam3.projectionMatrix).invert(); return cam3; }
const look = (M) => { cam3.matrixWorld.copy(cam3.userData.w); if (M) cam3.matrixWorld.premultiply(M.clone().invert()); cam3.matrixWorldInverse.copy(cam3.matrixWorld).invert(); };
/** a model as it is at time t: its pose, its movement, its colours and its lights, which come from the same side for every object */
function ready(it, t, W, H, body) {
  const a = assets[it.media], m3 = a && a.m3; if (!m3 || !m3.model) return null; const D = window.DC3D, T = D.THREE, el = view(it), s = stateAt(el, timeIn(it, t), m3, true), ren = D.render(m3.model, W, H, { ...s, prep: 1 }), md = m3.model, qi = body.rot.clone().invert();
  for (const [L, az, e] of [[md.key, it.m3.lightAz ?? 40, it.m3.lightEl ?? 45], [md.fill, (it.m3.lightAz ?? 40) - 109, 14], [md.rim, (it.m3.lightAz ?? 40) + 171, 34]]) L.position.set(Math.sin(az * R) * Math.cos(e * R) * 5, Math.sin(e * R) * 5, Math.cos(az * R) * Math.cos(e * R) * 5).applyQuaternion(qi); md.floor.material.depthWrite = false; if (T.Euler && md.scene.environmentRotation) md.scene.environmentRotation.setFromQuaternion(qi); md.scene.updateMatrixWorld(true); return { ren, md };
}
/** items that change by themselves have to be drawn again for every frame */
const alive = (P, it, t) => { const a = it.media && assets[it.media], u = t - it.start; return it.main || it.who || (a && (a.kind === 'video' || a.kind === 'anim' || a.kind === 'model' || !a.ready)) || it.type === 'map' || it.type === 'chart' || it.type === 'char' || it.type === 'callout' || it.type === 'mark' || (it.type === 'ink' && it.draw > 0 && u < it.draw + 0.2) || (it.type === 'text' && it.tx && it.tx.anim && it.tx.anim !== 'none') || (it.layers && it.layers.length) || (it.hl && it.hl.length) || it.rig || it.look.wig || it.look.glowT || it.hiT || (it.sh && it.sh.draw && it.sh.draw.on) || (it.shp && it.shp.length > 1) || (it.tile && (it.tile.vx || it.tile.vy)) || u < (it.in.d || 0) + 0.05 || it.end - t < (it.out.d || 0) + 0.05; };
const still0 = () => Object.fromEntries(KEYS.map((q) => [q, PROPS[q].d]));
/** a flat item on its own sheet, with its effects, ready to stand in the space */
function card(P, it, t, X, p, z, cam, blur) {
  const T = window.DC3D.THREE; const own = it; if (it.who && !it.media) { it = personOf(P, it); if (!it) return null; } if ((it.main || it.pcs || it.who) && !clipTime(P, it, t)) return null; const [hw, hh] = half(P, it, X.media), I = inout(it, t, X.nx), L = it.look, wide = Math.abs(I.dx) + Math.abs(I.dy) > 1 || I.k > 1.02 || (L.mblur ? 1 : 0), pad = 20 + (L.shadow > 0 ? 60 : 0) + (L.glow > 0 ? 140 * L.glow : 0) + (L.edge || 0) * 2 + (L.card ? 40 : 0) + (it.layers && it.layers.length ? 160 : 0) + (it.hl && it.hl.length ? 90 : 0) + (wide ? 440 : 0) + blur * 2.4 + (it.type === 'text' ? 40 : 0), sw = (hw * (wide ? Math.max(1, I.k) : 1) + pad) * 2, sh = (hh * (wide ? Math.max(1, I.k) : 1) + pad) * 2;
  const cap = X.final ? 4096 : X.thumb ? 512 : X.fast ? 1280 : 2048, near = (cam.f * p.sc) / Math.max(1, z), step = Math.pow(2, Math.ceil(Math.log2(Math.max(0.02, near)) * 2) / 2), k = Math.min(step, 3, cap / sw, cap / sh), W = Math.max(4, Math.round(sw * k)), H = Math.max(4, Math.round(sh * k));
  let c = cards.get(own.id); if (!c) { c = { c: document.createElement('canvas'), key: '' }; c.tex = new T.CanvasTexture(c.c); c.tex.colorSpace = T.SRGBColorSpace; c.tex.premultiplyAlpha = true; c.tex.generateMipmaps = false; c.tex.minFilter = T.LinearFilter; c.mat = new T.MeshBasicMaterial({ map: c.tex, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, premultipliedAlpha: true }); c.mesh = new T.Mesh(geo, c.mat); c.mesh.matrixAutoUpdate = false; c.mesh.frustumCulled = false; cards.set(own.id, c); if (cards.size > 80) { const [q, o] = cards.entries().next().value; o.tex.dispose(); o.mat.dispose(); cards.delete(q); } }
  const V = valuesAt(it, clamp(t, it.start, it.end)), copy = { ...it, space: 'screen', parent: null, plate: false, drift: null, k: {}, a: { ...still0(), bri: p.bri ?? V.bri, blur: (p.blur ?? V.blur) + blur }, look: L.blend && L.blend !== 'source-over' ? { ...L, blend: 'source-over' } : L }; if (it.plate) { copy.size = hw * 2; copy.asp = hh / hw; if (it.tile) copy.tile = { ...it.tile, asp: hh / hw }; }
  const live = alive(P, it, t), key = live ? t + '|' + (X.media.pass || 0) : JSON.stringify([it.type, it.media, it.size, it.color, it.text, it.tx, it.look, it.sh, it.co, it.mk, it.strokes, it.flip, it.erase, it.tile, it.dr, it.shape, copy.a, assets[it.media] && assets[it.media].ready ? 1 : 0]), full = W + 'x' + H + '|' + key;
  if (c.key !== full) { c.key = full; if (c.c.width !== W || c.c.height !== H) { c.c.width = W; c.c.height = H; c.tex.dispose(); } else c.c.getContext('2d').clearRect(0, 0, W, H); const g = c.c.getContext('2d'), kx = W / sw, ky = H / sh, [w, h] = P.size; g.setTransform(kx, 0, 0, ky, W / 2 - (kx * w) / 2, H / 2 - (ky * h) / 2); g.imageSmoothingQuality = 'high'; const X2 = { ...X, k: kx, alpha: 1, dim: null, nx: X.nx }; drawItem(g, P, copy, t, X2); g.setTransform(1, 0, 0, 1, 0, 0); c.tex.needsUpdate = true; }
  const u = p.ax[0], v = p.ax[1], n = p.ax[2], a = (sw / 2) * p.sc, b = (sh / 2) * p.sc, U = C(u), Vv = C(v.map((x) => -x)), N = C(n.map((x) => -x)), O = C(p.at); c.mesh.matrix.set(U[0] * a, Vv[0] * b, N[0], O[0], U[1] * a, Vv[1] * b, N[1], O[1], U[2] * a, Vv[2] * b, N[2], O[2], 0, 0, 0, 1); c.mesh.matrixWorldNeedsUpdate = true; return c;
}
/**
 * draws the items of a Real 3D scene into g, seen by cam. L: [{ it, t, nx }] in their order.
 * Returns false when the device cannot do it, and then they are drawn flat.
 */
export function drawReal(g, P, L, X, cam) {
  if (!ready3()) return false; const D = window.DC3D, T = D.THREE, F = focalOf(P); if (!geo) { geo = new T.PlaneGeometry(2, 2); flatS = new T.Scene(); flatS.matrixWorldAutoUpdate = true; }
  const W = cam.W, H = cam.H, near = F * 0.02, far = F * 60, solid = [], flat = [];
  for (const { it, t, nx } of L) {
    if (isReal(it)) { const a = assets[it.media]; if (!a || !a.m3 || !a.m3.model) continue; const b = bodyOf(P, it, t, X.media), z = project(cam, b.at)[2]; if (z + b.r * 1.1 < near || b.op < 0.003) continue; solid.push({ it, t, b, z, al: clamp(b.op * (X.dim ? X.dim(it) : 1), 0, 1) }); continue; }
    const p = placeOf(P, it, t, X.media, cam), z = project(cam, p.at)[2], [hw, hh] = [p.hw * p.sc, p.hh * p.sc], reach = Math.abs(dot(p.ax[0], cam.w)) * hw + Math.abs(dot(p.ax[1], cam.w)) * hh; if (z + reach < near) continue; const op = clamp(p.op * (X.dim ? X.dim(it) : 1) * clamp((z / F - 0.06) / 0.22, 0, 1), 0, 1); if (op < 0.003) continue; flat.push({ it, t, nx, p, z, lo: z - reach, op, n: flat.length, blur: cam.blurAt ? Math.min(90, cam.blurAt(z) / Math.max(0.05, p.sc)) : 0 });
  }
  if (!solid.length && !flat.length) return true; solid.sort((a, b) => b.z - a.z); flat.sort((a, b) => b.z - a.z || a.n - b.n); let ren;
  try {
    const cs = flat.map((f) => ({ f, c: card(P, f.it, f.t, { ...X, nx: f.nx }, f.p, f.z, cam, f.blur) })).filter((q) => q.c); ren = D.renderer(); const el = ren.domElement; if (el.width < W || el.height < H) ren.setSize(Math.max(W, el.width), Math.max(H, el.height), false);
    camera3(cam, near, far); const view0 = () => { ren.setRenderTarget(null); ren.setViewport(0, 0, W, H); ren.setScissor(0, 0, W, H); ren.setScissorTest(true); }; view0(); ren.autoClear = false; ren.clear(true, true, true);
    const some = (list) => { if (!list.length) return; flatS.children.length = 0; list.forEach(({ f, c }, i) => { c.mat.opacity = f.op; c.mesh.renderOrder = i; c.mesh.parent = flatS; flatS.children.push(c.mesh); }); look(null); view0(); ren.render(flatS, cam3); };
    let rest = cs; for (const m of solid) { const before = rest.filter((q) => q.f.lo > m.z + m.b.r); rest = rest.filter((q) => !before.includes(q)); some(before); ren.autoClear = true; const r = ready(m.it, m.t, W, H, m.b); ren.autoClear = false; if (!r) continue; look(m.b.M); view0(); const done = fade(r.md, m.al); ren.render(r.md.scene, cam3); done(); r.md.scene.environmentRotation.set(0, 0, 0); } some(rest); ren.autoClear = true;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(el, 0, el.height - H, W, H, 0, 0, W, H); g.restore(); return true;
  } catch (e) { if (ren) ren.autoClear = true; console.warn('Real 3D', e); if (++fails > 6) off = true; return false; }
}
let fails = 0;
/** a model that fades in or out */
function fade(md, a) { if (a > 0.996) return () => {}; const L = []; for (const m of md.orig.keys()) { L.push([m, m.transparent, m.opacity]); m.transparent = true; m.opacity *= a; } return () => L.forEach(([m, t, o]) => { m.transparent = t; m.opacity = o; }); }
/** no sheets of the last project */
export function forget3() { for (const c of cards.values()) { c.tex.dispose(); c.mat.dispose(); } cards.clear(); }

/* ---- pointing at things ---- */
/** what is under a point of the picture on a 3D object: { part, q: the point in the model, n: its direction, at: in the world, dist } */
export function touch3(P, it, t, media, cam, x, y) {
  if (!ready3() || !isReal(it)) return null; const D = window.DC3D, T = D.THREE, b = bodyOf(P, it, t, media), r = ready(it, t, 16, 16, b); if (!r) return null; const Mi = b.M.clone().invert(), ray = rayAt(cam, x, y), o = new T.Vector3(...C(ray.o)).applyMatrix4(Mi), v = new T.Vector3(...C(ray.v)).transformDirection(Mi), rc = new T.Raycaster(o, v, 0, 1e6); let best = null;
  r.md.parts.forEach((q, i) => { if (!q.o || q.o.visible === false || (it.m3.hide || []).includes(i)) return; const h = rc.intersectObject(q.o, false)[0]; if (h && (!best || h.distance < best.distance)) best = { ...h, part: i }; }); if (!best) return null;
  const ob = r.md.parts[best.part].o, inv = ob.matrixWorld.clone().invert(), n = best.face ? best.face.normal.clone() : new T.Vector3(0, 0, 1), nm = n.clone().transformDirection(ob.matrixWorld); if (nm.dot(v) > 0) { nm.negate(); n.negate(); } const wp = best.point.clone().applyMatrix4(b.M), q = best.point.clone().applyMatrix4(inv); return { part: best.part, q: q.toArray(), n: n.toArray(), at: C(wp.toArray()), nw: C(nm.applyQuaternion(b.rot).toArray()), dist: best.distance * b.r };
}
const held = new Map();
/** where a point that sits on an object is now, and how much of it the camera can see */
export function pointOn(P, it, s, t, media, cam) {
  if (!ready3()) return null; const a = assets[it.media], md = a && a.m3 && a.m3.model; if (!md || !md.parts[s.part]) return null; const T = window.DC3D.THREE, b = bodyOf(P, it, t, media), key = JSON.stringify([it.id, t, it.m3.v, it.m3.keys, it.m3.pt, it.m3.clip, it.m3.cspd, s.part, s.q]); let h = held.get(key); if (!h) { if (!ready(it, t, 16, 16, b)) return null; const ob = md.parts[s.part].o, q = new T.Vector3(...s.q).applyMatrix4(ob.matrixWorld), n = new T.Vector3(...s.n).transformDirection(ob.matrixWorld); h = { q: q.toArray(), n: n.toArray(), small: a.m3.info.tris < 90000 }; if (held.size > 400) held.clear(); held.set(key, h); }
  const at = C(new T.Vector3(...h.q).applyMatrix4(b.M).toArray()), n = C(new T.Vector3(...h.n).applyQuaternion(b.rot).toArray()), v = add(cam.p, at, -1), face = dot(n, v) / len(v); let see = clamp((face + 0.02) / 0.16, 0, 1); if (see > 0 && h.small && s.hide !== false) { const hk = key + cam.p.map((x) => x.toFixed(1)); let o = h.hid && h.hid[hk]; if (o == null) { ready(it, t, 16, 16, b); const Mi = b.M.clone().invert(), eye = new T.Vector3(...C(cam.p)).applyMatrix4(Mi), to = new T.Vector3(...h.q).sub(eye), d = to.length(), rc = new T.Raycaster(eye, to.normalize(), 0, d - 0.012); o = md.parts.some((q, i) => q.o && q.o.visible !== false && !(it.m3.hide || []).includes(i) && rc.intersectObject(q.o, false).length > 0) ? 1 : 0; h.hid = { [hk]: o }; } if (o) see = 0; } return { at, n, see, r: b.r };
}
onModel({ isReal });
