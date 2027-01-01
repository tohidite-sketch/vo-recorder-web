// Draws one moment of the project. Same function for the preview, thumbnails and the exported video.
import { develop, dimOf, adjOf } from './develop.js';
import { nativeFilter } from './filters.js';
import { clamp, ease } from '../core/ease.js';
import { valueAt, glideAt } from '../core/keys.js';
import { flowAt, flows } from '../core/flow.js';
import { wayAt, setSize } from '../core/way.js';
import { at, atAll, trackAt, valuesAt, starts, sceneAt, homeOf, clipTime, clock, ordered, runOf, atBack, personOf, personFor, behindOf, videoOf, plainPart, backFor, CAM, CAMK, capAt } from '../core/model.js';
import { drawText, textHalf, softAt } from './text.js';
import { drawInk, inkHalf, smoothed } from './ink.js';
import * as D from '../pack/draw.js';
import { wire, setEnv, view_ as view, elGeom } from '../pack/env.js';
import { animPicture, readyPages } from '../pack/pages.js';
import { modelPicture, fullModels, lightModels, modelOf } from '../pack/model.js';
import { drawMap, geo, settleMaps, maskFromGeo, spotOn, lonOf, latOf } from './map.js';
import { layFlat } from './fine.js';
import { liquid, LIQUIDS } from './spread.js';
import { drawFire, fire9, trail9, gun9, askFire } from './fire9.js';
import { allOpen } from './live9.js';
import { posAt, goesFrom } from '../core/onmap.js';
import { pointAt } from '../core/onmap.js';
import { sizeNow, lone, hasPics } from '../core/pics.js';
import { drawChart, chartReady } from './chart.js';
import { walk } from '../core/route.js';
import { heavyOn } from './lite.js';
import { loopAt, along, reveal, goesOut } from './moves.js';
import { drawLight } from './light.js';
import { levelOf, between, starred } from '../core/timed.js';
import { narrow, expand } from './expand.js';
import { glLost, onBack, shade } from './gl.js';
import { drawPart, mkPt } from './parts.js'; import { shapeAt, trace } from '../core/mask.js'; import { cutOf, objOf, outlineOf, rowsAt, csOf } from '../core/cut.js'; import { focusAt, amount } from '../core/focus.js';
import { quadOn, want3, ready3, isReal, inReal, backdrop, drawReal, shotCam, project, placeOf, bodyOf, ballHalf, touch3, pointOn, turned, farOf, axesOf } from './stage3.js';

const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), o3 = (x) => 1 - Math.pow(1 - x, 3), expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)), back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const R = Math.PI / 180, hash = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
export const hasFilter = nativeFilter;
const pool = {}; function tmp(id, w, h) { let c = pool[id]; if (!c) c = pool[id] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); return c; }
/** blur a canvas by r device pixels, the same way in every browser: shrink in halves, then grow back */
function soften(src, r, id) {
  if (r < 0.6) return src; const n = Math.min(6, Math.max(1, Math.round(Math.log2(r * 0.9 + 1)))); let c = src;
  for (let i = 1; i <= n; i++) { const w = Math.max(2, src.width >> i), h = Math.max(2, src.height >> i), d = tmp(id + 'd' + i, w, h), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); c = d; }
  for (let i = n - 1; i >= 0; i--) { const d = tmp(id + 'u' + i, Math.max(2, src.width >> i), Math.max(2, src.height >> i)), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); c = d; } return c;
}

/** the same looks for browsers without canvas filters (iPad): colour first, then edge, glow and shadow under the picture */
function finish(g, c, L, G, k) { const w = c.width, h = c.height, z = c.getContext('2d'); z.save(); z.setTransform(1, 0, 0, 1, 0, 0); if (L.bw) { const m = tmp('bwm', w, h); m.getContext('2d').drawImage(c, 0, 0); z.globalCompositeOperation = 'saturation'; z.fillStyle = '#808080'; z.fillRect(0, 0, w, h); z.globalCompositeOperation = 'destination-in'; z.drawImage(m, 0, 0); } if (G.bri < 0.996) { z.globalCompositeOperation = 'source-atop'; z.globalAlpha = 1 - clamp(G.bri, 0, 1); z.fillStyle = '#000'; z.fillRect(0, 0, w, h); } else if (G.bri > 1.004) { const m = tmp('brm', w, h); m.getContext('2d').drawImage(c, 0, 0); z.globalCompositeOperation = 'lighter'; z.globalAlpha = Math.min(1, G.bri - 1); z.drawImage(m, 0, 0); z.globalAlpha = 1; z.globalCompositeOperation = 'destination-in'; z.drawImage(m, 0, 0); } z.restore();
  const tint = (id, col) => { const m = tmp(id, w, h), q = m.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w, h); return m; }; if (L.shadow > 0) g.drawImage(soften(tint('tsh', `rgba(0,0,0,${L.shadow})`), 20 * k, 's'), 8 * k, 14 * k); if (L.glow > 0) { const m = tint('tgl', L.glowC); for (const r of [44, 14]) g.drawImage(soften(m, r * L.glow * k, 'g'), 0, 0, w, h); } if (L.edge > 0) { const m = tint('ted', L.edgeC), e = L.edge * k; for (let i = 0; i < 12; i++) g.drawImage(m, Math.cos((i / 12) * 6.283) * e, Math.sin((i / 12) * 6.283) * e); } g.drawImage(c, 0, 0); }

/* ---- camera ---- */
const SPACE = { x: 1, y: 1, z: 1, zoom: 1, pan: 1, tilt: 1, roll: 1 };
export function camValues(s, u) { const o = {}, Y = s.cam.way ? wayAt(s.cam, u) : null; for (const q of CAMK) o[q] = Y && q in Y ? Y[q] : s.cam.smooth ? glideAt(s.cam.k[q], u, s.cam.a[q] ?? CAM[q].d, SPACE[q] && s.cam.begin, SPACE[q] && (s.cam.end ?? 1)) : s.cam.k[q] && flows(s.cam.k[q]) ? flowAt(s.cam.k[q], u, s.cam.a[q] ?? CAM[q].d) : valueAt(s.cam.k[q], u, s.cam.a[q] ?? CAM[q].d); o.zoom = clamp(o.zoom, 8, 400); return o; }
/** a flowing camera is already moving when its scene appears, and still moving when it leaves */
const spill = (P, s) => { const i = P.scenes.findIndex((x) => x.id === s.id), pv = i > 0 ? P.scenes[i - 1].out : null, nx = i >= 0 && i < P.scenes.length - 1 ? s.out : null, on = (o) => (o && o.type !== 'cut' && o.type !== 'zoomarea' ? o.dur / 2 : 0); return [on(pv) + s.lead, on(nx) + s.lead]; };
function flowing(P, s) { const [L, E] = spill(P, s); return s.moves.map((m) => { let a = m.at, b = m.at + Math.max(0.05, m.dur); if (a <= 0.5) a = Math.min(a, 0) - L; if (b >= s.dur - 0.5 && m.k !== 'rack') b = Math.max(b, s.dur) + E; return { ...m, at: a, dur: b - a }; }); }
/** a view that is being tried out and not saved yet: { id: scene, v }. Finished frames and small pictures never use it */
let freeCam = null, freeOff = false; export const setFree = (o) => { freeCam = o; }; const freeOf = (s) => (freeCam && !freeOff && freeCam.id === s.id ? freeCam.v : null);
export function cameraAt(P, s, u) {
  const fr = freeOf(s);
  if (!s.flow) u = clamp(u, 0, s.dur); else if (s.moves.length || (s.cam.on && Object.values(s.cam.k).some((t) => t.length > 1))) { const [L, E] = spill(P, s); u = clamp(u, -L - 0.5, s.dur + E + 0.5); } // an item may stay longer than its scene; the camera comes to rest
  const [W, H] = P.size; let z = 1 + (s.drift / 100) * u, cx = 0.5, cy = 0.5, blur = 0; if (fr) z = 1;
  for (const m of fr ? [] : s.flow && s.moves.length ? flowing(P, s) : s.moves) { const q = clamp((u - m.at) / Math.max(0.05, m.dur), 0, 1);
    if (m.k === 'push') z *= 1 + (m.amt / 100) * io(q); else if (m.k === 'pullback') { const a = 1 / Math.max(0.08, 1 + m.amt / 100), k = a + (1 - a) * expo(q); z *= k; cx += (m.fx - 0.5) * (1 - 1 / k); cy += (m.fy - 0.5) * (1 - 1 / k); }
    else if (m.k === 'punch') { const k = 1 + (m.amt / 100) * o3(q); z *= k; cx += (m.fx - 0.5) * (1 - 1 / k); cy += (m.fy - 0.5) * (1 - 1 / k); } else if (m.k === 'slide') cx += (m.amt / W) * io(q); else if (m.k === 'tilt') cy -= (m.amt / H) * (1 - io(q)); else if (m.k === 'rack') blur += m.amt * (1 - o3(q)); }
  const c = { s: z, cx, cy, blur, k: null, M: null }; if (!s.cam.on && !fr) return c;
  const k = (c.k = fr ? { ...camValues(s, u), ...fr } : camValues(s, u)); if (s.cam.fo && !fr) { const f = s.cam.fo, o = P.items.find((x) => x.id === f.id); if (o && f.at) { const t = (starts(P)[P.scenes.findIndex((x) => x.id === s.id)] || 0) + u, N = base(P, o, clamp(t, o.start, o.end)); k.x += N.X - f.at.X; k.y += N.Y - f.at.Y; if (f.dep !== false) k.z += (N.far - f.at.far) / (W * 1.3889); if (f.rot) k.roll += N.rot - f.at.rot; } } { const T = starts(P)[P.scenes.findIndex((x) => x.id === s.id)] || 0, f = focusAt(s.cam, u, (id) => { const o = P.items.find((x) => x.id === id); return o ? farNow(P, o, T + u) : null; }); if (f != null) k.focus = f; k.fa = amount(s.cam, u); } let d = clamp(1 - 1 / z + k.z, -20, 40); if (Math.abs(1 - d) < 1e-3) d = 1 - 1e-3; c.s = 1 / (1 - d); c.cx += k.x / W; c.cy += k.y / H;
  const zm = k.zoom / 50; if (Math.abs(zm - 1) > 1e-4 || k.roll || k.pan || k.tilt) { const F = W * 1.3889, r = -k.roll * R, cs = Math.cos(r) * zm, sn = Math.sin(r) * zm, px = -F * zm * Math.tan(clamp(k.pan, -80, 80) * R), py = F * zm * Math.tan(clamp(k.tilt, -80, 80) * R), x = W / 2, y = H / 2, co = Math.cos(r), si = Math.sin(r); c.M = [cs, sn, -sn, cs, x - cs * x + sn * y + co * px - si * py, y - sn * x - cs * y + si * px + co * py]; }
  return c;
}
/** the camera moves of a Real 3D scene, each made on top of the one before it */
export const MOVES3 = { goto: 1, around: 1, fly: 1, path: 1 };
/** the middle of the thing a path belongs to, in the world. When it was deleted, the place where it was */
export function rootOf(P, m, t) { const T = m.el && spotOf(P, m.el, t); return T ? T.at : m.o || [0, 0, P.size[0] * 1.3889]; }
const near180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
let files = null; /** where an item stands, and how big it is, for the camera to aim at */
function spotOf(P, id, t) { const it = P.items.find((x) => x.id === id); if (!it || !files) return null; const u = clamp(t, it.start, it.end - 1e-3), p = stand(P, it, u, files), F = P.size[0] * 1.3889; if (isReal(it) && ready3()) { const b = bodyOf(P, it, u, files); return { at: b.at, h: b.r, w: b.r, deep: b.r }; } return { at: [p.x, p.y, p.d * F], h: p.hh * p.sc, w: p.hw * p.sc, deep: 0 }; }
/** the camera as a place and a direction: p, yaw, pitch, roll (degrees) and how much the lens enlarges */
export function rigAt(P, s, u) {
  const [W, H] = P.size, F = W * 1.3889, c = cameraAt(P, s, u), k = c.k || { pan: 0, tilt: 0, roll: 0, zoom: 50 }, o = { p: [(c.cx - 0.5) * W, (c.cy - 0.5) * H, (1 - 1 / c.s) * F], yaw: k.pan, pitch: k.tilt, roll: k.roll, zm: k.zoom / 50, c }; if (!s.real || freeOf(s)) return o; const st = starts(P)[P.scenes.indexOf(s)] ?? 0;
  let began = false; for (const m of [...s.moves].sort((a, b) => a.at - b.at)) { if (!MOVES3[m.k]) continue;
    if (m.k === 'path') { if (!m.pts.length || (u < m.at && began)) continue; const w = walk(m, u - m.at, o.yaw), b = rootOf(P, m, st + u); /* it waits at its first point, unless another move came before it */ if (w) { o.p = w.p.map((v, i) => v + b[i]); o.yaw = w.yaw; o.pitch = w.pitch; o.roll = k.roll; } began = true; continue; }
    const q = clamp((u - m.at) / Math.max(0.05, m.dur), 0, 1); if (q <= 0) continue; const T = spotOf(P, m.el, st + u); if (!T) continue; began = true; const e = m.even ? q : io2(q), a = T.at;
    if (m.k === 'goto') { const fit = Math.max(T.h / (H / 2), T.w / (W / 2)) || 0.1, D = ((F * o.zm * fit) / clamp((m.amt || 70) / 100, 0.05, 6)) + T.deep * 0.6, w = turned(o.yaw, o.pitch, 0).w, to = a.map((v, i) => v - w[i] * D); o.p = o.p.map((v, i) => v + (to[i] - v) * e); }
    else if (m.k === 'around') { const r = m.amt * e * R, x = o.p[0] - a[0], z = o.p[2] - a[2], up = io2(clamp(q / 0.3, 0, 1)); o.p = [a[0] + x * Math.cos(r) + z * Math.sin(r), o.p[1] - (m.rise || 0) * e * (H / 100), a[2] - x * Math.sin(r) + z * Math.cos(r)]; const dx = a[0] - o.p[0], dz = a[2] - o.p[2], yaw = o.yaw + m.amt * e; o.yaw = yaw + near180(Math.atan2(dx, dz) / R - yaw) * up; o.pitch += (Math.atan2(o.p[1] - a[1], Math.hypot(dx, dz)) / R - o.pitch) * up; }
    else if (m.k === 'fly') { const v = a.map((n, i) => n - o.p[i]), l = Math.hypot(...v) || 1, D = l + T.deep * 1.15 + F * 0.4 * ((m.amt || 100) / 100); o.p = o.p.map((n, i) => n + (v[i] / l) * D * e); } } return o;
}
const io2 = (q) => q * q * (3 - 2 * q);
function lens(s, c, z) { let b = c.blur + s.dof * Math.abs(z) * 3; if (c.k && s.cam.dof) { const d = 1 - 1 / c.s, D = 1 + z - d; if (D > 0.03) { const Df = Math.max(0.05, 1 + c.k.focus - (s.cam.ff ? 0 : d)), zm = c.k.zoom / 50; b += (c.k.fa ?? 1) * Math.min(80, 24 * zm * zm * (2.8 / Math.max(0.7, c.k.fstop)) * Math.abs(1 / Df - 1 / D)); } } return b; }

/* ---- where an item is ---- */
export function half(P, it, media) {
  if (unit && it.id === unit.id) return [unit.G.hw, unit.G.hh];
  const [W, H] = P.size;
  switch (it.type) {
    case 'image': if (tiled(it)) return it.plate ? [(W * it.size) / 2, (H * it.size) / 2] : [it.size / 2, (it.size * (it.tile.asp || 0.5625)) / 2]; { const m = dimOf(it, media), a = m ? m[1] / m[0] : it.asp || 0.5625; if (it._pn && hasPics(it) && !it.m3) { const [w, h] = sizeNow(it, it._pn, aspsOf(it, media, a)); if (!it.plate) return [(it.size * w) / 2, (it.size * h) / 2]; const k = Math.max(W / w, H / h) * it.size; return [(w * k) / 2, (h * k) / 2]; } if (it.plate) { const iw = m ? m[0] : W, ih = m ? m[1] : H, k = Math.max(W / iw, H / ih) * it.size; return [(iw * k) / 2, (ih * k) / 2]; } return [it.size / 2, (it.size * a) / 2]; }
    case 'text': return textHalf(it);
    case 'shape': if (it.cut) { const o = it.cut.on && objOf(P, it); return o ? half(P, o, media) : [it.size / 2, (it.size * (it.cut.asp || 1)) / 2]; } if (it.dr) return [it.size / 2, ((it.size * it.dr.h) / it.dr.w) / 2]; return it.shape === 'pillar' || it.shape === 'tree' ? [it.size / 2, H * 0.62] : D.shHalf(view(it));
    case 'ink': return inkHalf(it);
    case 'mark': return D.mkHalf(view(it));
    case 'callout': if (it.ar && it.ar.k === 'cut') { const o = it.ar.on && objOf(P, it); return o ? half(P, o, media) : [it.size / 2, (it.size * (it.ar.asp || 1)) / 2]; } return D.coHalf(view(it));
    case 'char': return [it.size * 0.6, it.size / 2];
    case 'chart': return [it.size / 2, (it.size * (it.ch.asp || 0.5625)) / 2];
    case 'map': return [it.size / 2, (it.size * (it.map.asp || 0.5625)) / 2];
    case 'group': return groupHalf(P, it, media);
    case 'nul': return [it.size / 2, it.size / 2];
    case 'fx': case 'adj': if (it.ar && it.ar.on && it.ar.k === 'cut') { const o = objOf(P, it); if (o) return half(P, o, media); } return it.ar && it.ar.k ? [it.size / 2, (it.size * (it.ar.asp || 1)) / 2] : [W / 2, H / 2];
    case 'part': return it._s != null || !it.pt || (it.pt.from !== 'point' && it.pt.from !== 'obj') ? [W / 2, H / 2] : [(70 * H) / 1080, (70 * H) / 1080];
    case 'light': return [it.size / 2, (it.size * (it.lt.asp || 1)) / 2];
    default: return [60, 60];
  }
}
/** a group is as large as what is in it, when it turns around the middle of that */
function groupHalf(P, it, media) {
  const [W, H] = P.size, B = [1e9, 1e9, -1e9, -1e9]; for (const k of P.items) { if (k.parent !== it.id || k.hidden || k.type === 'fx' || k.type === 'group') continue; const v = valuesAt(k, k.start), [a, b] = half(P, k, media), r = v.rot * R, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), w = (a * c + b * s) * v.sc, h = (a * s + b * c) * v.sc; B[0] = Math.min(B[0], v.x * W - w); B[1] = Math.min(B[1], v.y * H - h); B[2] = Math.max(B[2], v.x * W + w); B[3] = Math.max(B[3], v.y * H + h); }
  const px = it.pivot[0] * W, py = it.pivot[1] * H; if (B[2] < B[0] || Math.abs((B[0] + B[2]) / 2 - px) > W * 0.03 || Math.abs((B[1] + B[3]) / 2 - py) > H * 0.03) return [60, 60]; return [Math.max(px - B[0], B[2] - px), Math.max(py - B[1], B[3] - py)];
}
/** the outline or line of an item as points in the project, for things that go along it */
export function lineOf(P, it, t) {
  it = at(it, t); let L = []; if (it.type === 'shape' && it.sh) { const c = D.shapeCS(view(it)).cs[0]; if (c) L = c.c ? [...c.p, c.p[0]] : c.p; } else if (it.type === 'ink') L = it.strokes.filter((s) => !s.hl).flatMap((s) => smoothed(s).pts); else if (it.type === 'mark' && it.mk) L = it.mk.pts; if (L.length < 2) return null;
  const G = base(P, it, t), c = Math.cos(G.rot * R) * G.sc, s = Math.sin(G.rot * R) * G.sc; return L.map(([x, y]) => [G.X + x * G.kx * c - y * G.ky * s, G.Y + x * G.kx * s + y * G.ky * c]);
}
const loops = new Set();
/* ---- a group drawn as one thing: its parts are drawn first, each at its own depth, and what the group has (effects, fading, coming in) is done to that finished view ---- */
const whole = new Set(); let unit = null; /* the group that is being drawn: { id, G: its place on the screen, paint } */
const upOf = (P, it) => (it.parent && P.items.find((q) => q.id === it.parent)) || null;
/** a group inside another one moves with it. Groups from before did not */
const inGroup = (P, g) => { const p = upOf(P, g); return !!(p && p.gw); };
/** has this group anything, at time t, that has to be done to all of it at once? */
export function asOne(P, g, t) {
  const L = g.look || {}, u = t - g.start, e = g.end - t; if (L.glow > 0 || L.spill > 0 || L.half > 0 || L.shadow > 0 || L.edge > 0 || L.bw || L.tex || (L.rough && L.rough.on) || (L.blend && L.blend !== 'source-over') || active(g) || (g.rev && g.rev.k !== 'none')) return true;
  if ((g.in.k !== 'none' && u < Math.max(0.05, g.in.d) + (g.in.k === 'slam' ? 0.3 : 0)) || (g.out.k !== 'none' && e < Math.max(0.05, g.out.d))) return true; if (!g.gw) return false; const v = valuesAt(g, clamp(t, g.start, g.end)); return v.op < 0.999 || v.blur > 0.05;
}
/** the outermost group around an item that has to be drawn as one, and is not being drawn already */
function wholeOf(P, it, t, X, cut) { let r = null; for (let p = upOf(P, it), n = 0; p && n < 9; p = upOf(P, p), n++) if (!whole.has(p.id) && asOne(P, p, timeOf(p, t, cut).t)) r = p; return r; }
/** on both sides of a scene change a group stays as it was at the cut */
function timeOf(g, t, cut) { if (cut) { if (cut.before) { if (g.end >= cut.T - 0.1 && t > g.end - 2e-3) return { t: g.end - 2e-3, nx: true }; } else if (g.start <= cut.T + 0.05 && t < g.start + 2e-3) return { t: g.start + 2e-3, nx: false }; } return { t, nx: false }; }
/** the corners of an item on the screen */
const cornersOf = (G) => { const r = G.rot * R, c = Math.cos(r) * G.sc, s = Math.sin(r) * G.sc; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [G.X + a * G.hw * c - b * G.hh * s, G.Y + a * G.hw * s + b * G.hh * c]); };
const spread = (L) => { const k = L.look || {}; return Math.max(8, k.glow > 0 ? 160 : 0, L.layers && L.layers.length ? 160 : 0, k.shadow > 0 ? 60 : 0, L.hl && L.hl.length ? 90 : 0); };
/** draws some parts of a group, L: [{ it, t, nx }], with everything the group has. paint(c, o) draws the parts */
function drawWhole(g, P, grp, L, X, tm, paint) {
  const B = base(P, grp, tm.t), b = [1e9, 1e9, -1e9, -1e9]; for (const q of L) { const p = spread(q.it); for (const [x, y] of cornersOf(geom(P, q.it, q.t, X.media, X.st))) { b[0] = Math.min(b[0], x - p); b[1] = Math.min(b[1], y - p); b[2] = Math.max(b[2], x + p); b[3] = Math.max(b[3], y + p); } } if (!(b[2] > b[0])) return;
  const was = unit, on = whole.has(grp.id); whole.add(grp.id); unit = { id: grp.id, paint, G: { X: (b[0] + b[2]) / 2, Y: (b[1] + b[3]) / 2, sc: 1, rot: 0, hw: (b[2] - b[0]) / 2, hh: (b[3] - b[1]) / 2, kx: 1, ky: 1, rx: 0, ry: 0, dz: 0, op: grp.gw ? B.op : 1, blur: grp.gw ? B.blur : 0, bri: grp.gw ? B.bri : 1, scene: homeOf(P, grp) } }; try { drawItem(g, P, grp, tm.t, { ...X, nx: tm.nx || undefined, keep: true }); } finally { unit = was; if (!on) whole.delete(grp.id); }
}
/** draws items in their order. Where a group has to be drawn as one, its parts are taken together, as long as nothing else that shows stands between them */
function inOrder(g, P, list, t, X, cut, one) {
  const W = list.map((x) => (x.parent && !x.caps ? wholeOf(P, x, t, X, cut) : null)); if (!W.some(Boolean)) { list.forEach(one); return; } let run = null; const M = g.getTransform();
  const flush = () => { if (!run) return; const { grp, L } = run; run = null; g.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); drawWhole(g, P, grp, L, X, timeOf(grp, t, cut), (c, o) => parts(c, P, L, X, o)); };
  list.forEach((x, i) => { const q = seenAt(P, x, t, X, cut); if (!q) return; const w = W[i]; if (!w) { flush(); return one(x); } if (!run || run.grp !== w) { flush(); run = { grp: w, L: [] }; } run.L.push(q); }); flush(); g.setTransform(M);
}
/** the parts of a group, one after the other, through whatever transform the canvas has. A group inside is again drawn as one */
function parts(c, P, L, X, o) {
  const M = c.getTransform(), Y = { ...X, plain: X.plain || (o && o.plain) || undefined, alpha: undefined }; let run = null; const flush = () => { if (!run) return; const { grp, L: K } = run; run = null; c.setTransform(M); drawWhole(c, P, grp, K, Y, { t: K[0].t, nx: K[0].nx }, (d, q) => parts(d, P, K, Y, q)); };
  for (const q of L) { const w = q.it.parent ? wholeOf(P, q.it, q.t, X) : null; if (!w) { flush(); c.setTransform(M); drawItem(c, P, q.it, q.t, q.nx ? { ...Y, nx: q.nx } : Y); continue; } if (!run || run.grp !== w) { flush(); run = { grp: w, L: [] }; } run.L.push(q); } flush(); c.setTransform(M);
}
/** the same in a Real 3D scene: from far to near, so that whatever stands between the parts of a group stays between them */
function realInOrder(g, P, L, X, cam) {
  const plain = (K) => { if (!K.length || drawReal(g, P, K, X, cam)) return; for (const q of K) { g.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); drawItem(g, P, q.it, q.t, X); } }, W = new Map(L.map((q) => [q, q.it.parent ? wholeOf(P, q.it, q.t, X) : null])); if (![...W.values()].some(Boolean)) return plain(L);
  const S = L.map((q, n) => ({ q, n, z: farOf(P, q, X, cam) })).sort((a, b) => (Math.abs(b.z - a.z) > 0.01 ? b.z - a.z : a.n - b.n)), runs = []; for (const { q } of S) { const w = W.get(q), r = runs.at(-1); if (r && r.w === w) r.K.push(q); else runs.push({ w, K: [q] }); }
  for (const { w, K } of runs) { if (!w) { plain(K); continue; } const c = tmp('u3' + whole.size, g.canvas.width, g.canvas.height), on = whole.has(w.id); whole.add(w.id); try { realInOrder(c.getContext('2d'), P, K, { ...X, dim: X.dim }, cam); } finally { if (!on) whole.delete(w.id); } g.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); drawWhole(g, P, w, K, X, { t: K[0].t, nx: K[0].nx }, (d) => d.drawImage(c, -(X.ox || 0) / X.k, -(X.oy || 0) / X.k, c.width / X.k, c.height / X.k)); }
}
/** a group as it is seen now: the box around its parts, turned with the group */
function groupSeen(P, g, t, media, st) {
  const u = clamp(t, g.start, g.end - 1e-3), B = base(P, g, u), c = Math.cos(-B.rot * R), s = Math.sin(-B.rot * R), b = [1e9, 1e9, -1e9, -1e9]; let n = 0; const all = P.items.filter((k) => k.parent === g.id && !k.hidden && k.type !== 'fx'), now = all.filter((k) => u >= k.start - 1e-4 && u < k.end + 1e-4); for (const k of now.length ? now : all) for (const [x, y] of cornersOf(geom(P, k, u, media, st))) { const X = x * c - y * s, Y = x * s + y * c; n++; b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); }
  if (!n || !(b[2] - b[0] > 0.5) || B.sc < 1e-4) return null; const X = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2; return { X: X * c + Y * s, Y: -X * s + Y * c, sc: B.sc, rot: B.rot, op: B.op, blur: B.blur, bri: B.bri, rx: B.rx, ry: B.ry, hw: (b[2] - b[0]) / 2 / B.sc, hh: (b[3] - b[1]) / 2 / B.sc, kx: B.kx, ky: B.ky, dz: B.dz, scene: homeOf(P, g) };
}
/* ---- things that stand on a map ---- */
/** half the height of a 3D object, when half its longest way through is 1 */
const tall3 = (it) => { const m = modelOf(it); if (!m || !m.model || !window.DC3D) return 0.4; const M = m.model; if (M._tall == null) { const s = M.size; M._tall = s ? s[1] / (Math.hypot(...s) || 1) : 0.4; } return M._tall; };
/** how steep one looks down on a 3D object on this map: on a flat map it stands up like a piece on a board */
const steep = (Z) => (Z.live ? clamp(90 - (Z.v.p || 0), 12, 42) : 38);
/** how many pixels of its own size one half of its longest way through takes */
/** how strong the perspective of a 3D object on a map is, and from how high it is seen */
const fov9 = (it) => (it.geo && it.geo.per != null ? 8 + 82 * clamp(it.geo.per, 0, 1) : (it.m3.v || {}).fov || 30), pitch9 = (it, Z, v) => clamp((it.geo.own != null ? it.geo.own : steep(Z)) + v.rx, -25, 89);
const unit3 = (P, it) => { const v = it.m3.v || {}, m = ((fov9(it) * R) / 2), asp = P.size[0] / P.size[1], F = asp < 1 ? Math.atan(Math.tan(m) * asp) : m, b = (1.04 / Math.sin(F)) * (v.dist || 1); return (it.size * P.size[1]) / P.size[0] / (2 * Math.tan(m) * b); };
/** its place comes from the map; what it has of its own (size, turn, opacity, a loop) comes on top */
function standing(P, it, t, mp0) {
  const [W, H] = P.size, mt = clamp(t, mp0.start, mp0.end - 1e-3), mp = at(mp0, mt), B = base(P, mp0, mt), S = spotOn(mp, it, clamp(t, it.start, it.end)), v = valuesAt(it, clamp(t, it.start, it.end)), g = it.geo, r = B.rot * R, c = Math.cos(r) * B.sc, s = Math.sin(r) * B.sc, big = g.how === 'map' ? S.k / Math.max(1e-6, g.k0 || S.k) : clamp(S.near, 0.45, 1.9); let sc = v.sc * big * (it.m3 && g.per != null ? unit3(P, { ...it, geo: null }) / unit3(P, it) : 1), x = S.x, y = S.y - S.lift, rot = v.rot + B.rot - (g.flat ? S.Z.v.b || 0 : 0), op = v.op * B.op * (S.hid ? 0 : 1);
  if (S.out && B.sc * mp.size < W * 0.985) op = 0; if (it.m3) y -= tall3(it) * unit3(P, it) * Math.cos(pitch9(it, S.Z, v) * R) * v.sy * sc; else { if (g.foot) y -= half(P, it, files)[1] * v.sy * sc; if (g.face && S.deg != null) rot += S.deg - (S.Z.live ? S.Z.v.b || 0 : 0) + (g.turn || 0); }
  let X = B.X + x * c - y * s + (v.x - 0.5) * W, Y = B.Y + x * s + y * c + (v.y - 0.5) * H; sc *= B.sc; if (it._c) { const q = it._c; X += q.x * sc; Y += q.y * sc; rot += q.r; sc *= q.s; op *= q.o; } if (it.lp && it.lp.k !== 'none') { const l = loopAt(it.lp, t - it.start + (it.lp.o || 0)); X += l.dx * big; Y += l.dy * big; rot += l.rot; sc *= l.sc; op *= l.op; }
  const own = { ...it, space: mp.space, depth: mp.depth, plate: false }; return { it: own, X, Y, sc, rot, op, blur: v.blur + B.blur, bri: v.bri * B.bri, rx: it.m3 ? 0 : v.rx, ry: it.m3 ? 0 : v.ry, dz: B.dz, kx: v.sx, ky: v.sy, far: B.far, spot: S, map: B };
}
/** fire and smoke that belong to an object on a map. back: what lies behind it. Times come from its own way: a trail is where it has just been, a blast is where it arrives */
function fireOf(g, P, it, t, X, back) {
  const F = it.fire, e = it.geo, mp0 = P.items.find((q) => q.id === e.id && q.type === 'map'); if (!mp0 || !F) return; const mt = (u) => clamp(u, mp0.start, mp0.end - 1e-3), mp = at(mp0, mt(t)), B = geom(P, mp0, mt(t), X.media, X.st), G = geom(P, it, t, X.media, X.st), a = clamp(G.op, 0, 1) * (X.alpha ?? 1), z = (F.z ?? 1), op = F.op ?? 1, go = goesFrom(it), T1 = go ? go[1] : it.start, big = Math.max(G.hw, G.hh) * G.sc * 2, r = B.rot * R, put = (S) => [B.X + (S.x * Math.cos(r) - (S.y - S.lift) * Math.sin(r)) * B.sc, B.Y + (S.x * Math.sin(r) + (S.y - S.lift) * Math.cos(r)) * B.sc], here = (u) => spotOn(mp, it, clamp(u, it.start, it.end)); if (a < 0.004 && !F.boom) return; const S = here(t), [x, y] = put(S), going = go && t > go[0] && t < go[1]; g.save();
  if (back) { if (F.trail && go) { const life = F.life || 1.6, L = [], n = 26, st = life / n, t0 = Math.min(t, go[1]); for (let i = 0; i < n; i++) { const u = Math.floor(t0 / st) * st - i * st, age = t - u; if (u < go[0] || age > life) break; const q = here(u); if (q.hid) continue; const [px, py] = put(q); L.push({ x: px, y: py, age, s: q.near, n: Math.round(u / st) }); } g.globalAlpha = a; trail9(g, L, big * 0.09 * z, F.col || '#e6e6e8', op, life, going); }
    if (F.dust && going) { const L = [], st = 0.13; for (let i = 1; i < 11; i++) { const u = Math.floor(t / st) * st - i * st; if (u < go[0]) break; const [px, py] = put(here(u)); L.push({ x: px, y: py + big * 0.05, age: t - u, s: S.near, n: Math.round(u / st) }); } g.globalAlpha = a; trail9(g, L, big * 0.075 * z, F.dustc || '#c9ab7c', op * 0.75, 1.35); } }
  else { const foot = y + (it.m3 ? 0 : 0); if (F.smoke) { g.globalAlpha = a * op; fire9(g, 'smoke', x, foot, big * 1.05 * z, t - it.start + 3, { col: F.col || '#8d8987', seed: 1 }); } if (F.burn) { g.globalAlpha = a * op; fire9(g, 'fire', x, foot + big * 0.03, big * 0.72 * z, t - it.start + 1, { col: F.col || '#4a4442', seed: 2 }); }
    if (F.gun) { const ev = F.every || 1.8, u = (t - it.start) % ev, deg = ((S.deg ?? (e.turn || 0) + 155) - (S.Z.v.b || 0)) * R; if (u < 1.4) { g.globalAlpha = a * op; gun9(g, x + Math.sin(deg) * big * 0.23, y - big * 0.04 - Math.cos(deg) * big * 0.12, big * 0.16 * z, u, Math.sin(deg) < 0); } }
    if (F.boom && t >= T1 - 1e-3) { g.globalAlpha = clamp(B.op, 0, 1) * op * (X.alpha ?? 1); const [bx, by] = put(here(T1)); fire9(g, 'blast', bx, by + big * 0.04, big * 1.35 * z, t - T1, { col: F.col }); } }
  g.restore();
}
/** something that lies flat on a map, as if it were printed on the ground: it tilts, turns and zooms with it */
let flatIn = 0; function drawFlat(g, P, it, t, X) {
  const mp0 = P.items.find((q) => q.id === it.geo.id && q.type === 'map'); if (!mp0 || flatIn) return false; const mt = clamp(t, mp0.start, mp0.end - 1e-3), mp = at(mp0, mt), S = spotOn(mp, it, clamp(t, it.start, it.end)), Z = S.Z; if (S.hid || !Z.live) return false; const G = geom(P, mp0, mt, X.media, X.st), v = valuesAt(at(it, t), clamp(t, it.start, it.end)), e = it.geo, w = S.w, h = S.h, [W, H] = P.size, k = Z.k, s = (v.sc * (e.how === 'map' ? 1 / (e.k0 || S.k) : 1 / k)) , p = S.lon / 360 + 0.5, q0 = 0.5 - Math.log(Math.tan(Math.PI / 4 + (clamp(S.lat, -84, 84) * Math.PI) / 360)) / (2 * Math.PI), own = { ...it, _free: 1, space: 'screen', depth: 0, parent: null, a: { ...it.a, x: 0.5, y: 0.5, sc: 1, rot: 0 }, k: Object.fromEntries(Object.entries(it.k).filter(([q]) => !['x', 'y', 'sc', 'rot', 'glon', 'glat'].includes(q))) };
  const op = clamp(G.op, 0, 1); if (op < 0.004) return true; g.save(); g.translate(G.X, G.Y); g.rotate(G.rot * R); g.scale(G.sc * (G.kx || 1), G.sc * (G.ky || 1)); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); flatIn++; const nest0 = nest; nest += 2; try { layFlat(g, Z.v, w, h, k, (q) => { q.save(); q.translate(p, q0); q.rotate((v.rot + (e.face && S.deg != null ? S.deg + (e.turn || 0) : 0)) * R); q.scale(s, s); if (it.lp && it.lp.k !== 'none') { const l = loopAt(it.lp, t - it.start + (it.lp.o || 0)); q.translate(l.dx, l.dy); q.rotate(l.rot * R); q.scale(l.sc, l.sc); own.lp = null; } q.translate(-W / 2, -H / 2); drawItem(q, P, own, t, { ...X, cam: false, alpha: (X.alpha ?? 1) * op, k: Math.hypot(q.getTransform().a, q.getTransform().b) }); q.restore(); }); } finally { flatIn--; nest = nest0; } g.restore(); return true;
}
/** a 3D object on a map is seen as the camera of the map sees it, and looks where it goes */
function turned9(P, it, tt) {
  const mp0 = P.items.find((q) => q.id === it.geo.id && q.type === 'map'); if (!mp0) return it; const t = clamp(it.start + tt - (it.trim || 0), mp0.start, mp0.end - 1e-3), S = spotOn(at(mp0, t), it, t), g = it.geo, b = S.Z.live ? S.Z.v.b || 0 : 0, v = valuesAt(it, clamp(t, it.start, it.end)), deg = (g.face === false || S.deg == null ? 155 : S.deg) + (g.turn || 0) + v.ry; return { ...it, m3: { ...it.m3, keys: [], v: { fov: 30, dist: 1, x: 0, y: 0, ...it.m3.v, yaw: 180 + deg - b, pitch: pitch9(it, S.Z, v), roll: 0, fov: fov9(it) }, lean: g.lean || 0, nose: g.nose || 0, lift9: S.lift > 3 ? 0 : 1, follow: false, lightView: true, lightAz: -38, lightEl: 50, shadow: it.m3.shadow !== false && S.lift < 3 && pitch9(it, S.Z, v) > 1.5, shadowOp: it.m3.shadowOp ?? 0.42 } };
}
/** the shadow on the ground under something that flies, and the line it leaves behind */
function groundOf(g, P, it, t, X) {
  const e = it.geo, mp0 = P.items.find((q) => q.id === e.id && q.type === 'map'); if (!mp0) return; const mt = clamp(t, mp0.start, mp0.end - 1e-3), S = spotOn(at(mp0, mt), it, clamp(t, it.start, it.end)), G = geom(P, mp0, mt, X.media, X.st), I = inout(it, t, X.nx), v = valuesAt(it, clamp(t, it.start, it.end)), a = clamp(G.op * v.op * I.a, 0, 1) * (X.alpha ?? 1); if (a < 0.01) return; const Z = S.Z, r = G.rot * R, c = Math.cos(r) * G.sc, s = Math.sin(r) * G.sc, put = (x, y) => [G.X + x * c - y * s, G.Y + x * s + y * c], u = P.size[1] / 1080, W = S.W;
  const line = (from, to, col, w, dash) => { if (to - from < W.all * 1e-4) return; const n = Math.max(2, Math.ceil((90 * (to - from)) / W.all)), L = []; for (let i = 0; i <= n; i++) { const p = pointAt(it, W, from + ((to - from) * i) / n), lon = lonOf(p.mx), lat = latOf(p.my); if (Z.hid && Z.hid(lon, lat)) { L.push(null); continue; } const q = Z.at(lon, lat), up = p.h * Z.k * Z.near(lon, lat) * Z.up; if (Math.abs(q[0]) > 3e4 || Math.abs(q[1]) > 3e4) { L.push(null); continue; } L.push(put(q[0], q[1] - up)); } g.beginPath(); let on = false; for (const p of L) { if (!p) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } if (w > 2) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = (w + 4) * u; g.setLineDash(dash ? dash.map((q) => q * u) : []); g.stroke(); } g.strokeStyle = col; g.lineWidth = w * u; g.setLineDash(dash ? dash.map((q) => q * u) : []); g.stroke(); g.setLineDash([]); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = a; const tw = e.tw || 7, tc = e.tc || '#ff5a3c'; if (W.all > 1e-9) { if (e.ahead) line(S.s, W.all, 'rgba(255,255,255,.85)', Math.max(2, tw * 0.5), [1, 12]); if (e.trail === 'line') line(0, S.s, tc, tw); if (e.trail === 'dash') line(0, S.s, tc, tw, [tw * 2.2, tw * 2.4]); }
  if (S.lift > 3 && !S.hid) { const [hw] = half(P, it, X.media), rr = hw * v.sc * (e.how === 'map' ? S.k / Math.max(1e-6, e.k0 || S.k) : clamp(S.near, 0.45, 1.9)) * G.sc * (it.m3 ? 0.32 : 0.7), [x, y] = put(S.x, S.y), q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(0.55, 'rgba(0,0,0,.32)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.translate(x, y); g.scale(rr, rr * 0.58); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); } g.restore();
}
/** where an item is before any camera looks at it: its own values, the path it goes along, its loop, its group and what it follows */
export function base(P, it, t) {
  it = at(it, t); const M9 = it.geo && !it._free && P.items.find((q) => q.id === it.geo.id && q.type === 'map'); if (M9) return standing(P, it, t, M9); if (it.geo && !it._free) { const W = P.size[0]; return { it, X: W / 2, Y: P.size[1] / 2, sc: 1, rot: 0, op: 0, blur: 0, bri: 1, rx: 0, ry: 0, dz: 0, kx: 1, ky: 1, far: 0 }; } const [W, H] = P.size, v = valuesAt(it, clamp(t, it.start, it.end)); let X = v.x * W, Y = v.y * H, { sc, rot, op, blur, bri, rx, ry, dz, sx: kx, sy: ky } = v;
  if (it.fp && it.fp.id && !loops.has(it.id)) { const o = P.items.find((x) => x.id === it.fp.id); if (o) { loops.add(it.id); try { const L = lineOf(P, o, clamp(t, o.start, o.end)), q = L && along(L, it.fp.rev ? 1 - it.fp.p : it.fp.p); if (q) { X = q.x + (it.fp.dx || 0); Y = q.y + (it.fp.dy || 0); if (it.fp.turn) rot += q.a / R + (it.fp.rev ? 180 : 0); } } finally { loops.delete(it.id); } } }
  if (it._c) { const c = it._c; if (c.ax != null) { X = c.ax; Y = c.ay; } X += c.x * sc * kx; Y += c.y * sc * ky; rot += c.r; sc *= c.s; op *= c.o; }
  if (it.lp && it.lp.k !== 'none') { const l = loopAt(it.lp, t - it.start + (it.lp.o || 0)); X += l.dx; Y += l.dy; rot += l.rot; sc *= l.sc; op *= l.op; }
  if (it.plate && it.drift) { const u = t - (starts(P)[homeOf(P, it)] || 0); X += it.drift[0] * u; Y += it.drift[1] * u; }
  if (it.ins && !it._free) { const h = P.items.find((p) => p.id === it.parent), i = h && it.ins.still !== true ? base(P, h, clamp(t, h.start, h.end)) : null; if (i) { const f = fitNow(P, h, it, t), r = i.rot * R, m = midOf(h, t, P), dx = ((X - W / 2) * f + m[0]) * i.kx, dy = ((Y - H / 2) * f + m[1]) * i.ky; X = i.X + (dx * Math.cos(r) - dy * Math.sin(r)) * i.sc; Y = i.Y + (dx * Math.sin(r) + dy * Math.cos(r)) * i.sc; sc *= f * i.sc; kx *= i.kx; ky *= i.ky; rot += i.rot; op *= i.op; dz += i.dz; it = { ...it, space: h.space, depth: h.depth }; } return { it, X, Y, sc, rot, op, blur, bri, rx, ry, dz, kx, ky, far: dz + (it.depth || 0) * W * 1.3889 }; }
  const par = it.parent && !it.ins && P.items.find((p) => p.id === it.parent);
  if (par) { const tp = clamp(t - (par.stagger || 0) * P.items.filter((k) => k.parent === par.id).indexOf(P.items.find((k) => k.id === it.id)), par.start, par.end), n = par.fo || par.lp || par.fp || par._c || inGroup(P, par) ? base(P, par, tp) : null, w = valuesAt(par, tp), N = n || { X: w.x * W, Y: w.y * H, ...w, kx: w.sx, ky: w.sy }, ax = par.pivot[0] * W, ay = par.pivot[1] * H, r = N.rot * R, dx = (X - ax) * N.kx, dy = (Y - ay) * N.ky; X = N.X + (dx * Math.cos(r) - dy * Math.sin(r)) * N.sc; Y = N.Y + (dx * Math.sin(r) + dy * Math.cos(r)) * N.sc; sc *= N.sc; kx *= N.kx; ky *= N.ky; rot += N.rot; if (!whole.has(par.id)) { op *= N.op; blur += N.blur; bri *= N.bri; } rx += N.rx; ry += N.ry; dz += N.dz; }
  if (it.fo && it.fo.id && !loops.has(it.id)) { const o = P.items.find((x) => x.id === it.fo.id), f = it.fo, A = f.at; if (o && A) { loops.add(it.id); try { const N = base(P, o, clamp(t, o.start, o.end)), k = f.sc ? N.sc / Math.max(1e-4, A.sc) : 1, dr = f.rot ? N.rot - A.rot : 0, r = dr * R; if (f.pos) { const dx = (X - A.X) * k, dy = (Y - A.Y) * k; X = N.X + dx * Math.cos(r) - dy * Math.sin(r); Y = N.Y + dx * Math.sin(r) + dy * Math.cos(r); } sc *= k; rot += dr; if (f.rot) { rx += N.rx - (A.rx || 0); ry += N.ry - (A.ry || 0); } if (f.dep) dz += N.far - A.far; const C9 = cutOf(it); if (C9) { op *= N.op; blur += N.blur; bri *= N.bri; if (C9.on && f.sc) { kx *= N.kx; ky *= N.ky; } } } finally { loops.delete(it.id); } } }
  return { it, X, Y, sc, rot, op, blur, bri, rx, ry, dz, kx, ky, far: dz + (it.depth || 0) * W * 1.3889 };
}
export function geom(P, it, t, media, st = starts(P)) {
  if (it.type === 'callout' && it.ar && it.ar.space && it.ar.space !== it.space) it = { ...it, space: it.ar.space }; /* a Spotlight lies over everything, but its outline stays on the object */
  if (it.type === 'group' && !it._raw) { if (unit && unit.id === it.id) return unit.G; const q = groupSeen(P, it, t, media, st); if (q) return q; }
  if (it.on) { const g = media && ready3() ? onObject(P, it, t, media, st) : null; if (g) return g; it = { ...it, on: null, space: 'screen' }; }
  if (it.who && !it.media) it = personOf(P, it, t) || it;
  if (it.caps) it = capAt(it, t) || { ...it, caps: null };
  const [W, H] = P.size, tt = clamp(t, it.start, it.end), B = base(P, it, t); it = B.it; { const C9 = cutOf(it), o = C9 && C9.on && objOf(P, it); if (o && o.plate) it = { ...it, plate: o.plate, _back: o }; } let { X, Y, sc, rot, op, blur, bri, rx, ry, dz } = B; const { kx, ky } = B, dz0 = dz;
  const X0 = X, Y0 = Y; let i = homeOf(P, it); while (!(clock.any && runOf(P, it)) && i < P.scenes.length - 1 && P.scenes[i + 1].cont && P.scenes[i + 1].cont === P.scenes[i].id && t >= st[i + 1] - 1e-6) i++; /* a scene that was cut in two: what goes on into the second half goes on with its camera */ const s = P.scenes[i], u = t - st[i];
  const F = W * 1.3889; let M = 1, cam = null; const real = s && s.real && it.space === 'world' && ready3() && !backdrop(P, it._back || it);
  if (real) { const o = rigAt(P, s, u), T = turned(o.yaw, o.pitch, o.roll), f0 = dz ? F / Math.max(F * 0.05, F + dz) : 1, d = Math.max(0.1, 1 + it.depth + dz / F), q = [((X - W / 2) * f0) * d - o.p[0], ((Y - H / 2) * f0) * d - o.p[1], d * F - o.p[2]], along = (a) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2], z0 = along(T.w), z = Math.max(F * 0.03, z0), f = F * o.zm; op *= clamp((z0 / F - 0.06) / 0.22, 0, 1); X = W / 2 + (f * along(T.r)) / z; Y = H / 2 + (f * along(T.d)) / z; M = (f0 * d * f) / z; rot -= o.roll; dz = 0; }
  else if (it.space === 'world') { cam = cameraAt(P, s, u); const d = 1 - 1 / cam.s, z = Math.max(-0.9, it.depth + dz / F), den = Math.max(0.05, 1 + z - d), k = (1 + z) / den; blur += lens(s, cam, z); op *= clamp((1 + z - d - 0.06) / 0.22, 0, 1); X = W / 2 - ((cam.cx - 0.5) * W) / den + k * (X - W / 2); Y = H / 2 - ((cam.cy - 0.5) * H) / den + k * (Y - H / 2); M = k; }
  if (dz) { const f = F / Math.max(F * 0.05, F + dz); X = W / 2 + (X - W / 2) * f; Y = H / 2 + (Y - H / 2) * f; M *= f; }
  if (cam && cam.M) { const m = cam.M, x = m[0] * X + m[2] * Y + m[4]; Y = m[1] * X + m[3] * Y + m[5]; X = x; M *= cam.k.zoom / 50; rot -= cam.k.roll; }
  if (it.stick) { const h = stuck(P, it, t, media, i, u); if (h) { X = h.X + (X - W / 2); Y = h.Y + (Y - H / 2); if (!it.stick.hide || it.stick.hide !== 'no') op *= h.see; if (it.stick.far) sc *= h.k; } }
  let [hw, hh] = half(P, it, media); hw *= kx; hh *= ky; if (it.plate && s && it.space === 'world' && !real && (s.real ? ready3() : s.cover && cam && backdrop(P, it._back || it)) && (it.old9 || fillsNow(X0, Y0, hw * sc, hh * sc, W, H))) { /* the far wall of a scene always fills the picture */ const need = Math.max((W / 2 + 2) / (hw * sc * M), (H / 2 + 2) / (hh * sc * M), 1); if (need < (s.cover ? 20 : 3)) M *= need; const a = hw * sc * M, b = hh * sc * M; if (a >= W / 2) X = clamp(X, W - a, a); if (b >= H / 2) Y = clamp(Y, H - b, b); }
  if (real && isReal(it)) [hw, hh] = ballHalf(it, hw, hh, tt - it.start + (it.trim || 0)); return { X, Y, sc: sc * M, rot, op, blur, bri, rx, ry, hw, hh, kx, ky, dz: dz0, scene: i };
}
/** something written on a 3D object, as it stands in the shot */
function onObject(P, it, t, media, st) { const i = homeOf(P, it), cam = shotCam(P, i, t, 1, ...P.size), p = placeOf(P, it, t, media, cam); if (!p) return null; const q = project(cam, p.at), e = project(cam, p.at.map((v, k) => v + p.ax[0][k] * 10)); void st; return { X: q[0], Y: q[1], sc: (p.sc * cam.f) / Math.max(1, q[2]), rot: Math.atan2(e[1] - q[1], e[0] - q[0]) / R, op: q[2] < cam.f * 0.03 ? 0 : p.op, blur: p.blur, bri: p.bri, rx: 0, ry: 0, hw: p.hw, hh: p.hh, scene: i }; }
/** where the point of a 3D object is that a label sticks to, in project pixels */
export function stuck(P, it, t, media, i = homeOf(P, it), u = t - starts(P)[i]) { const o = P.items.find((x) => x.id === it.stick.id); if (!o || !isReal(o) || !ready3() || !media) return null; const cam = shotCam(P, i, t, 1, ...P.size), q = pointOn(P, o, it.stick, clamp(t, o.start, o.end - 1e-3), media, cam); if (!q || !P.scenes[i].real) return null; const p = project(cam, q.at); return { X: p[0], Y: p[1], see: p[2] < cam.f * 0.03 ? 0 : t < o.start || t >= o.end ? 0 : q.see, k: clamp(cam.f / Math.max(1, p[2]), 0.1, 6), u }; }
const bounceOut = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
export function inout(it, t, nx) {
  const o = { k: 1, a: 1, dx: 0, dy: 0, bl: 0, rot: 0, sx: 1, wipe: 1 }, tt = t - (it._win ? it._win[0] : it.start), q = clamp(tt / Math.max(0.05, it.in.d), 0, 1), e = clamp(((it._win ? it._win[1] : it.end) - t) / Math.max(0.05, it.out.d), 0, 1);
  if (q < 1) switch (it.in.k) {
    case 'pop': o.k = back(q); break;
    case 'bounce': o.k = 1 - Math.cos(q * Math.PI * 2.5) * Math.exp(-4 * q); break;
    case 'fade': o.a = q; break;
    case 'soft': o.dy = Math.pow(1 - q, 4) * 46; o.a = o3(q); break;
    case 'grow': o.k = 1 - Math.pow(1 - q, 4) * 0.09; o.a = o3(q); break;
    case 'slidel': o.dx = Math.pow(1 - q, 4) * 220; o.a = Math.min(1, o3(q) * 1.4); break;
    case 'slider': o.dx = -Math.pow(1 - q, 4) * 220; o.a = Math.min(1, o3(q) * 1.4); break;
    case 'up': o.dy = (1 - o3(q)) * 140; o.a = q; break;
    case 'left': o.dx = (1 - o3(q)) * 320; o.a = q; break;
    case 'right': o.dx = -(1 - o3(q)) * 320; o.a = q; break;
    case 'blur': o.bl = (1 - q) * 30; o.a = q; break;
    case 'wipe': o.wipe = io(q); break;
    case 'stretch': o.sx = 0.25 + 0.75 * o3(q); o.a = Math.min(1, q * 2); break;
    case 'wiggle': o.rot = Math.sin(q * Math.PI * 5) * (1 - q) * 14; o.k = 0.85 + 0.15 * o3(q); o.a = Math.min(1, q * 4); break;
    case 'drop': o.dy = -(1 - bounceOut(q)) * 420; o.a = Math.min(1, q * 5); break;
    case 'slam': o.k = 2.6 - 1.6 * q * q; o.a = Math.min(1, q * 3); break;
  }
  if (it.in.k === 'slam' && tt >= it.in.d && tt < it.in.d + 0.3) { const f = 1 - (tt - it.in.d) / 0.3; o.dx += Math.sin(tt * 90) * 14 * f; o.dy += Math.cos(tt * 77) * 10 * f; }
  if (e < 1 && !nx) switch (it.out.k) {
    case 'fade': o.a *= e; break;
    case 'pop': o.k *= o3(e); break;
    case 'down': o.dy += (1 - e) * (1 - e) * 160; o.a *= e; break;
    case 'blur': o.bl += (1 - e) * 30; o.a *= e; break;
  }
  return o;
}

/* ---- drawing one item ---- */
/** the picture behind an image item at its own time: file, video moment, animation or 3D model, with its cut-outs applied */
/** the shapes of the pictures of one layer */
const aspsOf = (it, media, a0) => (n) => { if (!n) return a0; const m = media && media.dims(it.pics[n - 1].media); return m ? m[1] / m[0] : a0; };
/** two pictures of one layer in the same frame, while one changes into the other */
function changing(P, it, tt, media, px) {
  const N = it._pn, m0 = dimOf(it, media), [fw, fh] = sizeNow(it, N, aspsOf(it, media, m0 ? m0[1] / m0[0] : it.asp || 0.5625)), W = Math.max(8, Math.round(px)), H = Math.max(8, Math.round((px * fh) / fw)), c = tmp('pics' + nest + it.id, W, H), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  const pic = (n) => { const x = lone(it, n), u = n ? it.start + tt - (it.trim || 0) - x.start + (x.trim || 0) : tt; const s = pictureOf(P, x, u, media, Math.min(4096, px * 1.5)); if (!s) return; const sw = s.videoWidth || s.naturalWidth || s.width, sh = s.videoHeight || s.naturalHeight || s.height, e = n ? it.pics[n - 1] : { px: 0, py: 0, z: 1 }, k = Math.max(W / sw, H / sh) * (e.z || 1), w = sw * k, h = sh * k; g.drawImage(s, (W - w) / 2 + ((w - W) / 2) * (e.px || 0), (H - h) / 2 + ((h - H) / 2) * (e.py || 0), w, h); }, q = N.q, way = N.b != null ? it.pics[N.b - 1].way : '';
  if (N.b == null) pic(N.a); else if (way === 'slide') { g.save(); g.translate(-q * W, 0); pic(N.a); g.restore(); g.save(); g.translate((1 - q) * W, 0); pic(N.b); g.restore(); } else if (way === 'flip') { const s = Math.abs(Math.cos(q * Math.PI)); g.save(); g.translate(W / 2, 0); g.scale(Math.max(0.004, s), 1); g.translate(-W / 2, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); pic(q < 0.5 ? N.a : N.b); g.globalAlpha = 0.28 * (1 - s); g.fillStyle = '#000'; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, W, H); g.restore(); } else { pic(N.a); g.globalAlpha = q; pic(N.b); }
  return c;
}
export function pictureOf(P, it, tt, media, px = 1280) {
  if (it._pn && hasPics(it) && !it.m3 && (it._pn.a || it._pn.b != null)) return changing(P, it, tt, media, px);
  const a = media.get(it.media); if (!a) return null;
  if (a.kind === 'anim') return cut(it, a, animPicture(view(it), tt));
  if (a.kind === 'model') return it.m3 ? cut(it, a, modelPicture(it.geo && !it._free ? { ...view(it), it: turned9(P, it, tt) } : view(it), tt, px)) : null;
  return cut(it, a, media.draw(it, tt, px), adjOf(P, it, tt));
}
/** the picture as its own editor left it: cut out, cropped, with its light and colour */
function cut(it, a, c, adj = it.adj) { if (!c) return c; const img = a.kind === 'image' && !(it.erase && it.erase.some((q) => q.gr != null)); if (it.erase && it.erase.some((q) => q.on && q.poly && q.poly.length > 2)) c = img ? D.eraseApply(view(it), c) : D.eraseLive(view(it), c); if (!it.fr && !adj) return c; const N = NOW || {}; return develop(it, c, null, { adj, still: img, max: N.final ? 4096 : img ? 2048 : N.lite ? 720 : N.fast ? 1280 : 1920 }); }
/** a line or arrow on its way to another one */
const markAt = (it) => { const m = it.mo; if (!m || !m.to || !(m.v > 0)) return it; const B = m.to.pts; if (!B || it.mk.pts.length < 2) return it; return { ...it, mk: { ...it.mk, pts: D.between(it.mk.pts.map((p) => [p[0], p[1]]), B, false, m.v, 'mk' + it.id + it.mk.pts.length + it.mk.pts[0] + it.mk.pts.at(-1) + '|' + m.to.id) } }; };
const cutOut = (it) => it.who || (it.mo && it.mo.to) || it.look.key || (it.erase && it.erase.some((q) => q.on));
function body(g, P, it, tt, media, o) { if (it.hold && !o.noIn && !o.bareHold) { const K = insideOf(P, it, tt); if ((K.length || (it.cut && it.hold.sp && it.hold.sp.fill && it.hold.sp.on !== false && !it._solid && !o.plain)) && filled(g, P, it, tt, media, o, K)) return; } if (!it.flip) return body0(g, P, it, tt, media, o); g.save(); g.scale(-1, 1); try { return body0(g, P, it, tt, media, o); } finally { g.restore(); } }
/* ---- things inside a thing: a video in words, a photo in a country, text in a shape ---- */
/** what is inside it at this moment, the lowest first */
const insideOf = (P, it, tt) => { const t = it.start + tt - (it.trim || 0); return P.items.filter((k) => k.ins && k.parent === it.id && !k.hidden && t >= k.start - 1e-6 && t < k.end - 1e-6).map((k) => ({ k, t })); };
/** when the holder has another size than it had, what is inside keeps filling it */
export function fitNow(P, h, k, t) { const q = k.ins; if (!q || !q.hw) return 1; const [a, b] = roomOf(P, h, t); return clamp(Math.max(a / q.hw, b / q.hh), 0.01, 100); }
/** half the room there is in a holder; for a map it is the marked area */
export function roomOf(P, h, t) { if (h.cut) { const [a, b] = half(P, h, files), q = h.cut.b; return [((q[2] - q[0]) / 2) * a, ((q[3] - q[1]) / 2) * b]; } if (h.type === 'map') { const b = areaBox(h, t); if (b) return [(b[2] - b[0]) / 2, (b[3] - b[1]) / 2]; } return half(P, h, files); }
/** the middle of that room, from the middle of the holder */
const midOf = (h, t, P) => { if (h.cut) { const [a, b] = half(P, h, files), q = h.cut.b; return [((q[0] + q[2]) / 2) * a, ((q[1] + q[3]) / 2) * b]; } if (h.type !== 'map') return [0, 0]; const b = areaBox(h, t); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : [0, 0]; };
const nul1 = () => { const c = tmp('nul1', 2, 2); return c.getContext('2d'); };
function areaBox(h, t, step) { const m = { step }; try { drawMap(nul1(), h.map, h.size, h.size * (h.map.asp || 0.5625), t - h.start, { it: h, mask: m }); } catch { return null; } return m.box || null; }
/** can something be put inside this? */
export const holds = (it) => !!it && !it.ins && !it.caps && !it.on && !it.main && !it.who && (it.type === 'text' || (it.type === 'shape' && (it.dr ? it.dr.st.length > 0 : it.shape !== 'line' && !(it.sh && it.sh.open && !it.sh.closed))) || it.type === 'map' || it.type === 'ink' || (it.type === 'image' && !it.m3));
/** the holder as a plain full shape: this is where things inside can be seen */
function solid(it) { if (it.cut) return { ...it, _solid: 1 };
  if (it.type === 'text') { const x = it.tx, a = /^(hlword|sweep|karaoke|hilite)$/.test(x.anim) ? 'none' : x.anim; return { ...it, color: '#ffffff', hiT: null, tx: { ...x, anim: a, fill: 'solid', stroke: 0, ext: 0, shadow: false, box: false, glass: false, bubble: false, acc: false, hud: false, ul: 0, rgb: 0, hi: '#ffffff' } }; }
  if (it.type === 'shape' && it.sh) return { ...it, color: '#ffffff', sh: { ...it.sh, fill: 'solid', sw: 0, text: '', img: null, c2: '#ffffff' } }; return it;
}
/** a drawing or a pencil line, filled where it goes around something */
function fillDrawn(g, it) { g.fillStyle = '#fff'; if (it.dr) { const k = it.size / it.dr.w; g.save(); g.scale(k, k); for (const s of it.dr.st) { if (s.b === 'erase' || s.p.length < 12) continue; g.beginPath(); for (let i = 0; i < s.p.length; i += 4) i ? g.lineTo(s.p[i], s.p[i + 1]) : g.moveTo(s.p[i], s.p[i + 1]); g.closePath(); g.fill(); } g.restore(); } else if (it.type === 'ink') for (const s of it.strokes) { const L = smoothed(s).pts; if (!L || L.length < 3) continue; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); } }
let deepIn = 0;
/** what is inside reaches as far as the mask ever does, also where it is made larger or soft on the outside */
function reach9(P, it, t) { const H = it.hold; if (!it.cut || !H) return 1; const o = P.items.find((x) => x.id === it.id) || it, top = (q, v) => Math.max(v || 0, ...((o.k && o.k['~hold.' + q]) || []).map((k) => +k.v || 0)), so = top('soft', H.soft), ex = Math.max(0, top('exp', H.exp)) + (H.side === 'out' ? so : H.side === 'in' ? 0 : so * 0.5); if (ex < 0.5) return 1; const [a, b] = roomOf(P, it, t); return Math.min(6, Math.max((a + ex) / Math.max(1, a), (b + ex) / Math.max(1, b))); }
/** the edge of a mask: made larger or smaller, with a rough, wet front that spreads, and soft on the side that was chosen */
function maskEdge(P, it, m, M, id, t) {
  const H = it.hold || {}, C = it.cut, k = Math.hypot(M.a, M.b), so = Math.max(0, +H.soft || 0), side = H.side || 'both', e = (+H.exp || 0) + (side === 'in' ? -so * 0.5 : side === 'out' ? so * 0.5 : 0), [hw, hh] = half(P, it, files), z = m.getContext('2d'); let rim = null;
  if (Math.abs(e) > 0.3) { z.save(); z.setTransform(M); z.globalAlpha = 1; z.lineJoin = 'round'; z.lineWidth = 2 * Math.abs(e); z.strokeStyle = '#fff'; z.globalCompositeOperation = e > 0 ? 'source-over' : 'destination-out'; outlineOf(z, C, hw, hh); z.stroke(); z.restore(); }
  const S = H.sp; if (S && S.on !== false) { const b = C.b, x0 = b[0] * hw - Math.max(0, e), y0 = b[1] * hh - Math.max(0, e), w = (b[2] - b[0]) * hw + 2 * Math.max(0, e), h = (b[3] - b[1]) * hh + 2 * Math.max(0, e), o = { kind: S.kind || 'soft', col: S.c || (LIQUIDS[S.kind] || LIQUIDS.ink)[1] || '#15171d', q: clamp(S.q ?? 1, 0, 1), from: S.from || 'mid', sx: S.sx, sy: S.sy, rough: S.rough ?? 0.5, wet: S.wet ?? 0.6, seed: S.seed || 0, t: t - it.start }, px = NOW && NOW.final ? 760 : 380, mk = liquid('m' + (it._b || it.id), h / Math.max(1, w), { ...o, only: 'mask' }, px); z.save(); z.setTransform(M); z.globalAlpha = 1; z.imageSmoothingQuality = 'high'; z.globalCompositeOperation = 'destination-in'; z.drawImage(mk, x0, y0, w, h); z.restore(); rim = (q, all) => { q.save(); q.setTransform(M); q.globalAlpha = 1; q.globalCompositeOperation = all ? 'source-over' : 'source-atop'; q.imageSmoothingQuality = 'high'; q.drawImage(liquid('m' + (it._b || it.id), h / Math.max(1, w), all ? o : { ...o, only: 'rim' }, px), x0, y0, w, h); q.restore(); }; if (o.kind === 'soft') rim = null; }
  return { c: so > 0.5 ? soften(m, so * 0.5 * k, id + 'f') : m, rim };
}
function filled(g, P, it, tt, media, o, K) {
  const own9 = !!(it.cut && it.hold && it.hold.sp && it.hold.sp.fill && it.hold.sp.on !== false);
  if (deepIn > 2) return false; const M = g.getTransform(), cw = g.canvas.width, ch = g.canvas.height, id = 'in' + nest + '_' + deepIn, t = K.length ? K[0].t : it.start + tt - (it.trim || 0), [W, H] = P.size, turnOver = it.flip ? -1 : 1; deepIn++; try {
    const c = tmp(id + 'c', cw, ch), q = c.getContext('2d'), m = tmp(id + 'm', cw, ch), z = m.getContext('2d'), k = tmp(id + 'k', cw, ch), kc = k.getContext('2d'); q.setTransform(M); body(q, P, it, tt, media, { ...o, noIn: true });
    z.setTransform(M); let mid = it.cut ? midOf(it, t, P) : [0, 0]; if (it.type === 'map') { const mk = {}; drawMap(z, it.map, it.size, it.size * (it.map.asp || 0.5625), tt, { it, k: o.k, mask: mk }); if (!mk.box) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); return true; } mid = [(mk.box[0] + mk.box[2]) / 2, (mk.box[1] + mk.box[3]) / 2]; } else { if (it.dr || it.type === 'ink') { z.save(); if (it.flip) z.scale(-1, 1); fillDrawn(z, it); z.restore(); } body(z, P, solid(it), tt, media, { ...o, noIn: true, bare: false }); }
    /* what is inside, each thing with its own effects and entrance */
    const X = { ...(NOW || {}), media, st: (NOW && NOW.st) || starts(P), k: (NOW && NOW.k) || 1, alpha: undefined, dim: null, cam: false, plain: o.plain || undefined, bare: false, fxNo: false, glowIn: false, fxIn: false, hlIn: false, mb: false }, own = nest; nest += 1; const each = it.type === 'text' && it.hold.each;
    const draw = (cx, T) => { for (const { k: x, t: u } of K) { cx.setTransform(T); if (x.ins.still) { /* it stays where it is in the picture while the holder moves over it */ const B = o.at || (() => { const G = base(P, it, t); return { X: G.X, Y: G.Y, rot: G.rot, sx: G.sc * G.kx, sy: G.sc * G.ky }; })(); if (Math.abs(B.sx) < 1e-4 || Math.abs(B.sy) < 1e-4) continue; cx.scale(1 / B.sx, 1 / B.sy); cx.rotate(-B.rot * R); cx.translate(-B.X, -B.Y); } else { cx.translate(mid[0], mid[1]); const f = fitNow(P, it, x, u) * reach9(P, it, t); cx.scale(f, f); cx.translate(-W / 2, -H / 2); } drawItem(cx, P, { ...x, parent: null, space: 'screen', depth: 0, _free: 1 }, u, X); } };
    try {
      if (!each) draw(kc, M);
      else { /* one whole picture in every letter */ const v = view(it), L = D.txLayout(v, tt), hw = Math.max(1, L.bw / 2), hh = Math.max(1, L.bh / 2), dev = Math.hypot(M.a, M.b) || 1, bw = Math.min(2048, Math.max(8, Math.ceil(2 * hw * dev))), bh = Math.max(8, Math.ceil((bw * hh) / hw)), big = tmp(id + 'e', bw, bh); draw(big.getContext('2d'), new DOMMatrix([bw / (2 * hw), 0, 0, bh / (2 * hh), bw / 2, bh / 2])); kc.setTransform(M); const sz = it.size; for (const l of L.lines) for (const h of l.ch) { if (h.sp) continue; const cx = l.x0 + h.x + h.w / 2, w = h.w * 1.04, hgt = sz * 1.16, s = Math.max(w / (2 * hw), (sz * 0.86) / (2 * hh)); kc.save(); kc.beginPath(); kc.rect(cx - w / 2, l.y - hgt / 2, w, hgt); kc.clip(); kc.drawImage(big, cx - hw * s, l.y - hh * s, 2 * hw * s, 2 * hh * s); kc.restore(); } }
    } finally { nest = own; }
    const E9 = it.cut && !it._solid ? maskEdge(P, it, m, M, id, t) : null; if (E9) { if (own9 && E9.rim) E9.rim(kc, true); else if (E9.rim) E9.rim(kc); } kc.setTransform(1, 0, 0, 1, 0, 0); kc.globalAlpha = 1; kc.globalCompositeOperation = 'destination-in'; kc.drawImage(E9 ? E9.c : m, 0, 0, cw, ch); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.drawImage(k, 0, 0);
    if (it.type === 'map') { q.setTransform(M); drawMap(q, it.map, it.size, it.size * (it.map.asp || 0.5625), tt, { it, k: o.k, over: 1 }); q.setTransform(1, 0, 0, 1, 0, 0); }
    const so = E9 ? 0 : +it.hold.soft || 0; if (so > 0.5 && !o.bare) { const b = soften(m, so * Math.hypot(M.a, M.b), id); q.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 3; i++) q.drawImage(b, 0, 0, cw, ch); q.globalCompositeOperation = 'source-over'; }
    void turnOver; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); return true;
  } finally { deepIn--; }
}
function body0(g, P, it, tt, media, o) {
  if (it.cut) { if (it._solid) { const [a, b] = half(P, it, media); outlineOf(g, it.cut, a, b); g.fillStyle = '#fff'; g.fill('evenodd'); } return; } /* a mask itself is never seen */
  if (it.type === 'text' && it.tx && it.tx.out && it.tx.out !== 'none' && !it._live) { const q = goesOut(it, tt); if (q) { it = q.it; tt = q.tt; } }
  if (it.type === 'text' && o.bare) { const q = softAt(it, tt); if (q < 1) { g.save(); g.globalAlpha *= 1 - Math.pow(1 - q, 3); drawText(g, { ...it, tx: { ...it.tx, anim: 'none' } }, tt, o.sc); g.restore(); return; } }
  if (it.type === 'text') { if (it.hiT && starred(it)) { const f = levelOf(it.hiT, it.end - it.start, tt); if (it.tx.anim === 'sweep') return drawText(g, { ...it, tx: { ...it.tx, hi: it.tx.hi.slice(0, 7) + Math.round(f * 255).toString(16).padStart(2, '0') } }, Math.max(0, tt - it.hiT.at), o.sc); /* the marker is drawn from its own start */ if (f < 0.999) return drawText(g, { ...it, tx: { ...it.tx, hi: between(it.color, it.tx.hi, Math.round(f * 24) / 24) } }, tt, o.sc); } return drawText(g, it, tt, o.sc); }
  if (it.type === 'chart') return drawChart(g, it.ch, it.size, it.size * (it.ch.asp || 0.5625), it._live ? 99 : tt, media);
  if (it.type === 'map') return drawMap(g, it.map, it.size, it.size * (it.map.asp || 0.5625), tt, { k: (o.k || 1) * (o.sc || 1), it, sheet: o.sheet, final: !o.sheet && NOW && NOW.final, fast: NOW && (NOW.fast || NOW.lite), thumb: !o.sheet && NOW && NOW.thumb });
  if (it.type === 'ink') return drawInk(g, it, tt, o);
  if (it.type === 'mark') return D.drawMarkup(g, view(markAt(it)), tt, !!it._live);
  if (it.type === 'callout') return D.drawCallout(g, view(it), it._live ? 99 : tt, o);
  if (it.type === 'char') return D.charPaint(g, view(it), tt);
  if (it.fx9) { const [a, b] = half(P, it, media); return it._solid ? undefined : drawFire(g, it.fx9, 2 * a, 2 * b, tt); }
  if (it.type === 'shape') return it.dr ? D.drawDrawing(g, view(it), tt) : it.sh ? D.drawVShape(g, D.shpEl(view(it), it.start + tt), tt) : D.drawShape(g, view(it));
  if (it.type === 'part') { if (it._s == null) return; const q = { ...mkPt(), ...it.pt }, E = it._e, [W, H] = P.size, ob = q.from === 'obj' && q.obj ? P.items.find((x) => x.id === q.obj || x._b === q.obj) : null, a = q.img && media.get(q.img); const where = (tb) => { const T = E.start + tb; if (ob) { const u = clamp(T, ob.start, ob.end - 1e-3), B = base(P, ob, u), [hw, hh] = half(P, ob, media), c = Math.cos(B.rot * R), s = Math.sin(B.rot * R); return { x: B.X - W / 2, y: B.Y - H / 2, w: (Math.abs(hw * B.kx * c) + Math.abs(hh * B.ky * s)) * B.sc, h: (Math.abs(hw * B.kx * s) + Math.abs(hh * B.ky * c)) * B.sc }; } const v = valuesAt(E, T); return { x: v.x * W - W / 2, y: v.y * H - H / 2, w: 0.22 * H * v.sc, h: 0.22 * H * v.sc }; }; drawPart(g, q, tt, { W, H, len: it.end - it.start, z: it._z, share: it._n, n0: it._s, where, pic: a && (a.el || null), soft: it._bl || 0, final: o.final, blur: (c, r) => soften(c, r, 'psoft') }); return; }
  if (it.type === 'group') { if (unit && unit.id === it.id) { const u = unit; g.save(); g.translate(-u.G.X, -u.G.Y); try { u.paint(g, o); } finally { g.restore(); } } return; }
  if (it.type !== 'image') return;
  const [hw, hh] = half(P, it, media), w = hw * 2, h = hh * 2;
  if (it.look.card && !o.plain && !cutOut(it)) { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30 * (o.k || 1); g.fillStyle = '#f4f1ea'; g.fillRect(-hw - 12, -hh - 12, w + 24, h + 24); g.restore(); }
  if (it.mo && it.mo.to && it.mo.v > 0 && !o.noMo) { /* the frame turns into another shape, the picture in it stays where it is */ const F = D.shapeCS({ shape: 'rect', size: w, sh: D.mkSh('rect', { asp: h / w }), mo: it.mo }); g.save(); g.beginPath(); for (const c of F.cs) { c.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.clip(F.eo ? 'evenodd' : 'nonzero'); try { return body0(g, P, it, tt, media, { ...o, noMo: true }); } finally { g.restore(); } }
  if (it.rig && !tiled(it) && D.rigPaint(g, view(it), tt, o)) return;
  const M = g.getTransform(), m = pictureOf(P, it, tt, media, clamp(Math.round((w * Math.hypot(M.a, M.b)) / 8) * 8, 16, o.final ? 4096 : 1920));
  if (m && tiled(it)) return drawTiles(g, m, it, w, h, tt, media);
  if (m) { g.drawImage(m, -hw, -hh, w, h); return; }
  const a = it.media && media.get(it.media); if (a && !a.err && (a.kind === 'anim' || a.kind === 'model' || a.kind === 'video')) return;
  g.fillStyle = 'rgba(125,130,140,.28)'; g.fillRect(-hw, -hh, w, h); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.setLineDash([16, 12]); g.strokeRect(-hw + 6, -hh + 6, w - 12, h - 12); g.setLineDash([]);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `600 ${clamp(w * 0.045, 14, 44)}px "Hanken Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (it.plate) g.textAlign = 'left'; g.fillText(it.media ? 'Missing: ' + String(it.media).slice(0, 30) : it.slot || 'Choose a picture', it.plate ? -hw * 0.82 : 0, it.plate ? -hh * 0.76 : 0, w * 0.9);
}

/** a picture repeated side by side */
export const tiled = (it) => !!(it.tile && it.tile.on);
const cells = new Map();
function drawTiles(g, m, it, w, h, tt, media) {
  const T = it.tile, d = dimOf(it, media), ratio = d ? d[1] / d[0] : m.height / m.width, tw = w / clamp(T.n || 4, 0.5, 60), th = tw * ratio, gap = clamp(T.gap || 0, 0, 4) * tw, cw = tw + gap, ch = th + gap, G = g.getTransform(), k = clamp(Math.hypot(G.a, G.b), 0.05, 4), res = Math.min(k, 1400 / Math.max(cw, ch)), two = T.mirror || T.brick ? 2 : 1, W2 = Math.max(1, Math.round(cw * res * two)), H2 = Math.max(1, Math.round(ch * res * two));
  let c = cells.get(it.id); if (!c) { c = document.createElement('canvas'); cells.set(it.id, c); if (cells.size > 24) cells.delete(cells.keys().next().value); } const key = [W2, H2, two, !!T.brick, !!T.mirror, gap.toFixed(2), tw.toFixed(2)].join(), a0 = media.get(it.media), still = a0 && a0.kind === 'image' && !(it.erase && it.erase.length) && !it.look.key && !it.fr && !it.adj; if (!still || c.of !== m || c.key !== key) { c.of = m; c.key = key; if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; } const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W2, H2); q.setTransform(W2 / (cw * two), 0, 0, H2 / (ch * two), 0, 0); q.imageSmoothingQuality = 'high'; const over = gap > 0 ? 0 : 0.6 / res;
  for (let y = 0; y < two; y++) for (let x = -1; x <= two; x++) { const X = x * cw + gap / 2 + (T.brick && y % 2 ? cw / 2 : 0), Y = y * ch + gap / 2, fx = T.mirror && Math.abs(x) % 2 === 1, fy = T.mirror && y % 2 === 1; if (X > cw * two || X + tw < 0) continue; q.save(); q.translate(X + tw / 2, Y + th / 2); q.scale(fx ? -1 : 1, fy ? -1 : 1); q.drawImage(m, -tw / 2 - over / 2, -th / 2 - over / 2, tw + over, th + over); q.restore(); } }
  const p = g.createPattern(c, 'repeat'), ox = (T.x || 0) * cw + (T.vx || 0) * tt, oy = (T.y || 0) * ch + (T.vy || 0) * tt, a = ((T.rot || 0) * R), mid = T.n % 2 === 0 ? [0, 0] : [-tw / 2 - gap / 2, 0]; p.setTransform(new DOMMatrix().translate(ox, oy).rotate(a / R).translate(mid[0], -ch / 2).scale((cw * two) / W2, (ch * two) / H2)); g.save(); g.imageSmoothingQuality = 'high'; g.fillStyle = p; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
}
let nest = 0;
const active = (it) => it.layers && it.layers.some((f) => f.on !== false);
/** g carries the scale from project pixels to the picture; everything is drawn through it, so it works on cropped helper canvases too */
export function drawItem(g, P, it, t, X) {
  if (it.caps) { it = capAt(it, t); if (!it) return; }
  if (it.type === 'callout' && it.ar && it.ar.k === 'cut' && it.fo) { const o = objOf(P, it); if (!o || o.hidden || t < o.start - 1e-6 || t >= o.end + 1e-6) return; }
  if (it.cut && it.fo) { const o = objOf(P, it); if (o && o.type !== 'group') it = { ...it, ...(Math.abs(o.start - it.start) < 0.03 ? { in: o.in, rev: o.rev } : {}), ...(Math.abs(o.end - it.end) < 0.03 ? { out: o.out } : {}) }; if (o && (o.hidden || t < o.start - 1e-6 || t >= o.end + 1e-6)) return; }
  if (it.who && it.who.bg) return; if (it.type === 'image' && !it.who && !it.dressed && it.media) it = behindOf(P, it, t);
  if (it.on || it.hidden || (it.type === 'group' && !(unit && unit.id === it.id)) || it.type === 'nul' || it.type === 'fx' || it.type === 'adj' || (it.type === 'part' && it._s == null) || it.type === 'legacy' || (it.ins && !it._free && !it._peek) || t < it.start - 1e-6 || t >= it.end - 1e-6 && !X.keep) return; /* what is written on an object is drawn together with it, in Real 3D */
  if (it.parent) { const p = P.items.find((q) => q.id === it.parent); if (p && (p.hidden || t < p.start - 1e-6 || t > p.end + 1e-6)) return; }
  if (it.geo && !it._free && !X.plain && !X.fxNo && !X.fxIn && !X.hlIn && !X.mb && !X.glowIn && !X.sheet9) groundOf(g, P, it, t, X);
  if (it.fire && it.geo && !it._free && !it._fired && !X.plain && !X.fxNo && !X.fxIn && !X.hlIn && !X.mb && !X.glowIn && !X.sheet9 && !flatIn) { const go = goesFrom(it), gone = it.fire.boom && it.fire.gone !== false && t > (go ? go[1] : it.start) + 0.12; fireOf(g, P, it, t, X, true); if (!gone) drawItem(g, P, { ...it, _fired: 1 }, t, X); fireOf(g, P, it, t, X, false); return; }
  if (it.geo && it.geo.flat && !it._free && !it.m3 && !X.sheet9 && !flatIn && drawFlat(g, P, it, t, X)) return;
  if (it.stick && it.stick.line !== false && !X.plain && !X.fxNo && !X.fxIn && !X.hlIn && !X.mb && !X.glowIn) toPoint(g, P, it, t, X);
  if (it.main || it.pcs || it.who) { if (!clipTime(P, it, t)) return; }
  if (X.dim) { const a = X.dim(it._b ? { ...it, id: it._b } : it); if (a < 1) X = { ...X, dim: null, alpha: (X.alpha ?? 1) * a }; }
  if (X.lite && !X.plain) { X = { ...X, mbl: 0 }; const n = heavyOn(it, t, +X.lite); if (n.length) { const id9 = it._b || it.id; if (!X.marks.some((q) => (q.it._b || q.it.id) === id9)) X.marks.push({ it, n }); X = { ...X, bare: true }; } else X.bare = false; }
  if (it._c && !X.bare && !X.plain && !X.mb && !X.fxNo && sameAll(g, P, it, t, X)) return;
  if (!X.bare && it.look.glowT && !X.glowIn && (it.look.glow > 0 || it.look.spill > 0)) { const L = it.look, f = levelOf(L.glowT, it.end - it.start, t - it.start); if (f < 0.999) { const was = [L.glow, L.glowAmt, L.spill]; if (f < 0.003) L.glow = L.spill = 0; else { L.glowAmt = (was[1] ?? 1) * f; L.spill = (was[2] || 0) * f; } try { return drawItem(g, P, it, t, { ...X, glowIn: true }); } finally { [L.glow, L.glowAmt, L.spill] = was; } } }
  if (!X.bare && it.layers && !X.fxIn && it.layers.some((x) => x.type === 'glow' && x.w && x.on !== false)) { const Q = it.layers.filter((x) => x.type === 'glow' && x.w && x.on !== false).map((x) => ({ x, f: x.f, on: x.on })); for (const q of Q) { const k = levelOf(q.x.w, it.end - it.start, t - it.start); if (k < 0.003) q.x.on = false; else if (k < 0.999) q.x.f = { ...q.f, i: (q.f && q.f.i != null ? q.f.i : 1.2) * k }; } try { return drawItem(g, P, it, t, { ...X, fxIn: true }); } finally { for (const q of Q) { q.x.f = q.f; if (q.on === undefined) delete q.x.on; else q.x.on = q.on; } } }
  if (it.type === 'light') { const G = geom(P, it, t, X.media, X.st), I = inout(it, t, X.nx); drawLight(g, P, at(it, t), t, G, clamp(G.op * I.a, 0, 1) * (X.alpha ?? 1), I.k, X); return; }
  if (it.who && !it.media) { it = personOf(P, it, t); if (!it) return; }
  const L = it.look, v = view(it), plain = X.plain;
  if (X.bare) { nest++; try { core(g, P, it, t, X, v); } finally { nest--; } return; }
  if (it.hl && it.hl.length && X.main === g.canvas && !X.hlIn && !X.fxNo && !X.mb && !X.noSp && !plain) D.hlBehind(g, v, t);
  if (L.spill > 0 && !plain && !X.fxNo && !X.mb && !X.noSp) { spillLight(g, P, it, t, X); X = { ...X, noSp: true }; }
  if (it.who && L.glow > 0 && !plain && !X.fxNo && !X.mb) { /* light around the body, not over it */ const W = g.canvas.width, H = g.canvas.height, was = L.glow, m = tmp('whg' + nest, W, H), q = m.getContext('2d'), M0 = g.getTransform(), k = Math.hypot(M0.a, M0.b) * (P.size[1] / 1080), amt = clamp((L.glowAmt ?? 1) * Math.min(1.4, 0.5 + was), 0, 3), lb = L.blend; q.setTransform(M0); L.glow = 0; L.blend = 'source-over'; try { drawItem(q, P, it, t, { ...X, fxNo: true }); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.fillStyle = L.glowC || '#ffd21f'; q.fillRect(0, 0, W, H); const hh = tmp('whh' + nest, W, H), hg = hh.getContext('2d'); for (const [r, a] of [[90, 1], [40, 1.1], [14, 1.1]]) { const c = soften(m, r * Math.sqrt(was) * k, 'whs'); for (let left = a * amt; left > 0.01; left -= 1) { hg.globalAlpha = Math.min(1, left); hg.drawImage(c, 0, 0, W, H); } } /* nothing of it shines through a body that is half gone */ const op = Math.max(0.05, it.a.op ?? 1); if (op < 0.98) { hg.globalAlpha = 1; hg.globalCompositeOperation = 'destination-out'; for (let n = Math.min(14, Math.ceil(3 / op)); n > 0; n--) hg.drawImage(m, 0, 0); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.drawImage(hh, 0, 0); g.restore(); L.blend = lb; drawItem(g, P, it, t, X); } finally { L.glow = was; L.blend = lb; } return; }
  if (!plain && !X.fxNo && !X.mb && it.type === 'mark' && it.mk.dk && it.mk.kind === 'hl' && L.blend === 'multiply') return glowInk(g, P, it, t, X);
  if (!plain && !X.fxNo && !X.mb && (L.glow > 0 || L.half > 0 || active(it))) { /* an effect that makes a new edge needs the bare, solid shape: how far it is faded and its shadow come after it */ const lk = L.blend, late = !X.solid && (it.layers || []).some((x) => x.on !== false && D.FXT2[x.type] && D.FXT2[x.type].edge) ? { a: 1, sh: L.shadow || 0, tx: it.type === 'text' && it.tx.shadow ? { c: it.tx.shC, b: +it.tx.shB || 0, x: +it.tx.shX || 0, y: +it.tx.shY || 0 } : null } : null, draw = (q) => { const s0 = L.shadow, x0 = it.tx && it.tx.shadow; L.blend = 'source-over'; if (late) { L.shadow = 0; if (late.tx) it.tx.shadow = false; } try { drawItem(q, P, it, t, { ...X, fxNo: true, ...(late ? { solid: late } : {}) }); } finally { L.blend = lk; L.shadow = s0; if (late && late.tx) it.tx.shadow = x0; } }; if (!keptFx(g, P, it, t, X, v, draw, late)) D.effectLayers(g, v, t, draw, { late }); return; }
  if (!X.fxIn && !X.mb && (D.FXEL[it.in.k] || D.FXEL[it.out.k]) && D.fxElDraw(g, v, t, {})) return;
  if (!X.hlIn && !X.mb && !plain && it.hl && it.hl.length && D.hlActive(v, t)) { D.drawHL(g, v, t, {}); return; }
  if (X.peek && it.hold && it.id === X.peek && !X.plain) for (const { k } of insideOf(P, it, t - it.start + (it.trim || 0))) drawItem(g, P, { ...k, _peek: 1, layers: null, in: { k: 'none', d: 0 }, out: { k: 'none', d: 0 } }, t, { ...X, peek: null, alpha: (X.alpha ?? 1) * 0.34 }); /* the parts outside of it, faintly */
  nest++; try { core(g, P, it, t, X, v); } finally { nest--; }
}
/** many copies of a thing with effects: it is worked out once, and that picture is set down in every place */
const prints = new Map();
function sameAll(g, P, it, t, X) {
  if (!active(it) && !(it.look.glow > 0) && !(it.look.spill > 0) && !(it.hl && it.hl.length) && !it.hold) return false; const kids = it.type === 'group'; if (kids || t < it.start + (it.in.k === 'none' ? 0 : it.in.d + 0.35) || (it.out.k !== 'none' && t > it.end - it.out.d) || it.look.wig || it.trim !== (P.items.find((q) => q.id === it._b) || it).trim) return false;
  const G = geom(P, it, t, X.media, X.st); if (G.blur > 0.6 || Math.abs(G.rx) > 0.05 || Math.abs(G.ry) > 0.05 || !(G.sc > 1e-3)) return false; const [W, H] = P.size, M = g.getTransform(), k = Math.hypot(M.a, M.b), pad = spread(it) + (it.look.glow > 0 ? 260 * it.look.glow : 0) + Math.max(0, ...(it.layers || []).filter((x) => x.on !== false && x.type === 'glow').map((x) => ((x.f && x.f.r) || 60) * 2)) + 60, w = (G.hw + pad) * 2, h = (G.hh + pad) * 2, need = Math.min(k * G.sc, 3200 / Math.max(w, h)), id = it._b + '|' + nest, tag = t + '|' + (X.media.pass || 0) + '|' + (NOW ? NOW.final : 0); let s = prints.get(id);
  if (!s || s.tag !== tag || s.k < need * 0.98) { const R = P.items.filter((q) => q._b === it._b && q._c).reduce((m, q) => Math.max(m, q._c.s), 1), zoom = Math.min(Math.max(need, (need / Math.max(0.01, it._c.s)) * R), 3200 / Math.max(w, h)); if (!s) prints.set(id, (s = { c: document.createElement('canvas'), l: document.createElement('canvas') })); s.tag = tag; s.k = zoom; const LT = (x) => x.type === 'glow' || x.type === 'rays'; s.lit = it.look.glow > 0 || it.look.spill > 0 || (it.layers || []).some((x) => x.on !== false && LT(x));
    for (const [c, light] of s.lit ? [[s.l, 1], [s.c, 0]] : [[s.c, 0]]) { c.width = Math.max(2, Math.ceil(w * zoom)); c.height = Math.max(2, Math.ceil(h * zoom)); const q = c.getContext('2d'); if (light) { q.fillStyle = '#000'; q.fillRect(0, 0, c.width, c.height); } q.imageSmoothingQuality = 'high'; q.setTransform(zoom, 0, 0, zoom, c.width / 2 - (zoom * W) / 2, c.height / 2 - (zoom * H) / 2); drawItem(q, P, { ...it, _c: null, parent: null, fo: null, fp: null, lp: null, space: 'screen', depth: 0, ...(s.lit && !light ? { look: { ...it.look, glow: 0, spill: 0 }, layers: (it.layers || []).filter((x) => !LT(x)) } : {}), k: Object.fromEntries(Object.entries(it.k).filter(([n]) => n[0] === '~')), a: { ...valuesAt(it, t), x: 0.5, y: 0.5, sc: 1, rot: 0, op: 1, blur: 0, dz: 0, rx: 0, ry: 0 } }, t, { ...X, k: zoom, alpha: 1, dim: null }); if (light) { /* the last trace of light, too weak to see on one, would add up to a box on many */ const z = shade('cut', c.width, c.height, c, null, {}); if (z) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'copy'; q.drawImage(z, 0, 0, c.width, c.height, 0, 0, c.width, c.height); q.globalCompositeOperation = 'source-over'; } } } if (prints.size > 12) prints.delete(prints.keys().next().value); }
  g.save(); g.globalAlpha = clamp(G.op, 0, 1) * (X.alpha ?? 1); if (it.look.blend && it.look.blend !== 'source-over') g.globalCompositeOperation = it.look.blend; g.translate(G.X, G.Y); g.rotate(G.rot * R); g.scale(G.sc, G.sc); g.imageSmoothingQuality = 'high'; if (s.lit) { const b = g.globalCompositeOperation; g.globalCompositeOperation = 'screen'; g.drawImage(s.l, -w / 2, -h / 2, w, h); g.globalCompositeOperation = b; } g.drawImage(s.c, -w / 2, -h / 2, w, h); g.restore(); return true;
}
/** the line from a label to its point on a 3D object */
function toPoint(g, P, it, t, X) {
  const h = stuck(P, it, t, X.media); if (!h) return; const G = geom(P, it, t, X.media, X.st), I = inout(it, t, X.nx), a = clamp(G.op * I.a * Math.min(1, I.k), 0, 1) * (X.alpha ?? 1); if (a < 0.01) return; const q = clamp((t - it.start) / 0.35, 0, 1), w = G.hw * G.sc + 10, hh = G.hh * G.sc + 8, dx = h.X - G.X, dy = h.Y - G.Y, k = Math.min(1, 1 / Math.max(Math.abs(dx) / w, Math.abs(dy) / hh, 1e-3)), u = P.size[1] / 1080, c = it.stick.c || it.color || '#fff', ex = G.X + dx * k, ey = G.Y + dy * k;
  g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 5 * u * X.k; g.strokeStyle = g.fillStyle = c; g.lineWidth = 3 * u; if (k < 1) { g.beginPath(); g.moveTo(h.X, h.Y); g.lineTo(h.X + (ex - h.X) * io(q), h.Y + (ey - h.Y) * io(q)); g.stroke(); } g.beginPath(); g.arc(h.X, h.Y, 7 * u * back(q), 0, 7); g.fill(); g.restore();
}
/** a glowing item throws its light on whatever is behind it */
function spillLight(g, P, it, t, X) {
  const L = it.look, G = geom(P, it, t, X.media, X.st), a = clamp(G.op * inout(it, t, X.nx).a, 0, 1) * (X.alpha ?? 1) * clamp(L.spill, 0, 1), big = Math.max(G.hw, G.hh) * 2 * G.sc; if (a < 0.004) return; g.save();
  if (L.spillSh) { const M = g.getTransform(), k = Math.hypot(M.a, M.b), c = tmp('sp' + nest, g.canvas.width, g.canvas.height), q = c.getContext('2d'); q.setTransform(M); drawItem(q, P, it, t, { ...X, plain: true, alpha: 1 }); const s = soften(c, Math.min(220, big * 0.12 * (L.spillR || 2) * k), 'p'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; for (let i = 0; i < 3; i++) g.drawImage(s, 0, 0, g.canvas.width, g.canvas.height); }
  else { const r = big * (L.spillR || 2.2), col = L.spillC || L.glowC || '#ffd21f', q = g.createRadialGradient(G.X, G.Y, 0, G.X, G.Y, r); q.addColorStop(0, col); q.addColorStop(0.45, col + '66'); q.addColorStop(1, col + '00'); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(G.X - r, G.Y - r, 2 * r, 2 * r); } g.restore();
}
/* ---- for the 3D camera view: an item flat on its own sheet, and where that sheet stands ---- */
export function sheet(P, it, t, media, px = 512, use = null) { if (it.type === 'nul' || it.type === 'light') return null; const st = starts(P); setEnv({ P, st }); it = at(it, clamp(t, it.start, it.end)); if (it.who && !it.media) { it = personOf(P, it); if (!it) return null; } if (it.type !== 'fx' && it.type !== 'group') { const [hw, hh] = half(P, it, media), pad = 1.08, k = Math.min(px / (hw * 2 * pad), px / (hh * 2 * pad), 2), c = use || document.createElement('canvas'); c.width = Math.max(4, Math.round(hw * 2 * pad * k)); c.height = Math.max(4, Math.round(hh * 2 * pad * k)); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.scale(k, k); try { body(g, P, it, clamp(t, it.start, it.end - 1e-3) - it.start + (it.trim || 0), media, { plain: false, k, sc: 1, final: false, sheet: true }); } catch (e) { console.warn(e); } return { c, w: hw * pad, h: hh * pad, hw, hh }; } return null; } /* w and h are without the stretch: the one who places the sheet adds it */
/** the items of this moment, with every copy of a repeater and every layer of particles as an item of its own */
export const nowItems = (P, t, media) => moment(P, t, media, { fast: true }).items;
/** how much room the light around an item needs on its sheet, and a soft rim for when it gets less */
export const spillPad = (L, hw, hh) => Math.max(hw, hh) * 2 * (L.spillR || 2.2) - Math.min(hw, hh);
export function softRim(g, W, H, d) { if (d < 2) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (const [x0, y0, x1, y1, r] of [[0, 0, d, 0, [0, 0, d, H]], [W, 0, W - d, 0, [W - d, 0, d, H]], [0, 0, 0, d, [0, 0, W, d]], [0, H, 0, H - d, [0, H - d, W, d]]]) { const q = g.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, `rgba(0,0,0,${(0.5 + 0.5 * Math.cos((i / 6) * Math.PI)).toFixed(3)})`); g.fillStyle = q; g.fillRect(...r); } g.restore(); }
/** an item on its own sheet just as it is in the video: stretched, coming in, with its effects, glow and shadow around it. w, h: half the sheet; hw, hh: half the item */
export function sheetAll(P, it, t, media, px, use, o = {}) {
  if (it.type === 'nul') return null; const st = starts(P), was = files; setEnv({ P, st }); files = media; const own = it; try {
    if (it.who && !it.media) { it = personOf(P, it, t); if (!it) return null; } else if (it.type === 'image' && it.media && !it.dressed) it = behindOf(P, it, t); if ((it.main || it.pcs || it.who) && !clipTime(P, it, t)) return null;
    const V = valuesAt(it, clamp(t, it.start, it.end)), wh = half(P, it, media), hw = wh[0] * Math.max(0.02, Math.abs(V.sx)), hh = wh[1] * Math.max(0.02, Math.abs(V.sy)), I = inout(it, t, o.nx), L = it.look, big = Math.max(hw, hh), wide = Math.abs(I.dx) + Math.abs(I.dy) > 1 || I.k > 1.02, part = it.type === 'part', lit = it.type === 'light';
    const pad = part ? 0 : lit ? big * 1.1 : big * 0.06 + (L.shadow > 0 ? 70 : 0) + (L.glow > 0 ? 140 * Math.min(2.5, L.glow) : 0) + (L.spill > 0 ? Math.min(spillPad(L, hw, hh), big * 1.6) : 0) + (L.edge || 0) * 2 + (L.card ? 40 : 0) + (it.layers && it.layers.length ? 120 : 0) + (it.hl && it.hl.length ? 80 : 0) + (wide ? Math.min(900, Math.abs(I.dx) + Math.abs(I.dy) + big * Math.max(0, I.k - 1)) : 0) + (V.blur || 0) * 2.4 + (it.type === 'text' ? 30 : 0), w = hw + pad, h = hh + pad, k = Math.min(px / (hw * 2), px / (hh * 2), 2, (px * 2.4) / (w * 2), (px * 2.4) / (h * 2));
    const c = use || document.createElement('canvas'); c.width = Math.max(4, Math.round(w * 2 * k)); c.height = Math.max(4, Math.round(h * 2 * k)); const g = c.getContext('2d'), kx = c.width / (w * 2), ky = c.height / (h * 2), a = Object.fromEntries(Object.keys(V).map((q) => [q, q === 'x' || q === 'y' ? 0.5 : q === 'sc' || q === 'op' ? 1 : ['sx', 'sy', 'bri', 'blur'].includes(q) ? V[q] : 0]));
    const copy = { ...it, _c: null, on: null, stick: null, space: 'screen', parent: null, fo: null, fp: null, lp: null, plate: false, drift: null, depth: 0, k: {}, a, look: L && L.blend && L.blend !== 'source-over' ? { ...L, blend: 'source-over' } : L }; if (it.plate) { copy.size = (hw * 2) / Math.max(0.02, Math.abs(V.sx)); if (it.tile) copy.tile = { ...it.tile, asp: hh / hw }; }
    g.setTransform(kx, 0, 0, ky, c.width / 2 - (kx * P.size[0]) / 2, c.height / 2 - (ky * P.size[1]) / 2); try { drawItem(g, P, copy, clamp(t, it.start, it.end - 1e-3), { media, st, k: kx, alpha: 1, mbl: 0, sheet9: 1, marks: [], draft: true, fast: !!o.fast, lite: o.lite || 0, final: false, nx: o.nx }); } catch (e) { console.warn('sheet', e); } g.setTransform(1, 0, 0, 1, 0, 0); void own; if (L.spill > 0 && pad < spillPad(L, hw, hh)) softRim(g, c.width, c.height, (pad / (w * 2)) * c.width * 0.9); return { c, w, h, hw, hh };
  } finally { files = was; }
}
/** place in the world: x, y from the middle of the frame in project pixels, d its distance from the resting camera (1 = as far as the frame itself) */
export function stand(P, it, t, media) { if (it.who && !it.media) it = personOf(P, it) || it; it = at(it, t); const G = geom(P, { ...it, space: 'screen', _raw: 1 }, t, media), F = P.size[0] * 1.3889, d = Math.max(0.1, 1 + it.depth + G.dz / F); return { x: (G.X - P.size[0] / 2) * d, y: (G.Y - P.size[1] / 2) * d, d, sc: G.sc * d, rot: G.rot, rx: G.rx, ry: G.ry, op: G.op, blur: G.blur, bri: G.bri, hw: G.hw, hh: G.hh, kx: G.kx, ky: G.ky }; }
/* ---- motion blur: what an item does while the shutter is open ---- */
/** how long the shutter is open for an item, in seconds. mbs is its own strength */
export const openFor = (P, it) => (2 * P.shutter * (it.look.mbs ?? 1)) / P.fps;
/** the middle, the size and the turn of an item, its entrance and exit included */
const stance = (P, it, t, X) => { const G = geom(P, it, t, X.media, X.st), I = inout(it, t, X.nx); return { x: G.X + I.dx, y: G.Y + I.dy, s: Math.max(1e-4, G.sc * I.k), r: (G.rot + I.rot) * R, G }; };
/**
 * the item is drawn once, and its picture is then pulled along its way: with every pass there are twice as many copies,
 * each half as strong. The way may move, turn and grow. Returns null when it hardly moves
 */
function smear(P, it, t, X, G, I, k) {
  const o = openFor(P, it) / 2, own = X.cam ? { ...it, space: 'screen' } : it, a = stance(P, own, Math.max(it.start, t - o), X), b = stance(P, own, Math.min(it.end - 1e-3, t + o), X), f = X.cam ? G.sc / Math.max(1e-4, stance(P, own, t, X).G.sc) : 1, dr = b.r - a.r, gs = b.s / a.s, dx = (b.x - a.x) * f, dy = (b.y - a.y) * f, far = Math.hypot(G.hw, G.hh) * G.sc * I.k, go = (Math.hypot(dx, dy) + far * Math.min(6.3, Math.abs(dr)) + far * Math.abs(gs - 1)) * k; if (!(go > 1.6)) return null;
  const top = X.final ? 7 : X.mbl > 1 ? 6 : 4, m = Math.max(2, Math.min(top, Math.ceil(Math.log2(go / (X.final ? 1.4 : X.mbl > 1 ? 2 : 4))))), pad = Math.ceil(Math.min(420 * k, Math.hypot(dx, dy) * k * 0.5 + 8));
  const c0 = X.cam ? stance(P, it, t, X) : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, A0 = [c0.x - dx / 2, c0.y - dy / 2], lg = Math.log(gs), turns = Math.abs(dr) + Math.abs(lg) > 2e-4;
  return { pad, run(src, M) { const p = (x, y) => [M.a * x + M.c * y + M.e + pad, M.b * x + M.d * y + M.f + pad]; return pull('mbs' + nest, src, p(...A0), p(A0[0] + dx, A0[1] + dy), dr, turns ? lg : 0, m, turns); } };
}
/** pulls a picture along its way: from P0 to P1 (pixels), turning by dr and growing by e^lg. 2^m copies */
function pull(id, src, P0, P1, dr, lg, m, turns) {
  const W = src.width, H = src.height, n = 1 << m; let z = null; if (turns) { const gs = Math.exp(lg), ar = gs * Math.cos(dr), ai = gs * Math.sin(dr), nx = P1[0] - (ar * P0[0] - ai * P0[1]), ny = P1[1] - (ar * P0[1] + ai * P0[0]), dr1 = 1 - ar, di = -ai, d2 = dr1 * dr1 + di * di; z = [(nx * dr1 + ny * di) / d2, (ny * dr1 - nx * di) / d2]; }
  /* the part q of the whole way, as a transform */ const at = (g, q) => { if (!z) return g.setTransform(1, 0, 0, 1, (P1[0] - P0[0]) * q, (P1[1] - P0[1]) * q); const s = Math.exp(lg * q), c = s * Math.cos(dr * q), d = s * Math.sin(dr * q); g.setTransform(c, d, -d, c, z[0] - c * z[0] + d * z[1], z[1] - d * z[0] - c * z[1]); };
  let cur = src; for (let i = 0; i < m; i++) { const d = tmp(id + (i % 2), W, H), g = d.getContext('2d'), q0 = i ? 0 : -0.5; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.imageSmoothingQuality = 'low'; at(g, q0); g.drawImage(cur, 0, 0); at(g, q0 + (1 << i) / (n - 1)); g.drawImage(cur, 0, 0); cur = d; } return cur;
}
/** the mean of n pictures, n a power of two; draw(canvas, i) makes one */
export function meanOf(id, n, W, H, draw, lo = 0) { const c = tmp(id + n, W, H); if (n === 1) { draw(c, lo); return c; } const g = c.getContext('2d'); for (const s of [0, n / 2]) { const q = meanOf(id, n / 2, W, H, draw, lo + s); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(q, 0, 0); } return c; }
/* a picture with an edge or a shadow, drawn once and used again while it only moves. While playing it is at most 1.5% too big or small, which nobody sees; the finished video is always drawn exactly */
const ready = new Map(); let readyPx = 0; const EDGE_OK = new Set('id type name start end parent space plate depth hidden locked size color in out look a k kn tx text style fb ts shape sh media asp crop erase adj fr flip slot stick on rot trim snd op x y sc sx sy rx ry dz blur bri lib'.split(' '));
const rounded = (v, s) => Math.round(v / s) * s;
/** nothing in it moves by itself: a photo, a plain text, a shape */
function stillThing(it, media) { const src0 = it.media && media.get(it.media), T = it.type; if (T === 'image' ? it.media && (!src0 || src0.kind !== 'image' || !src0.ready) : T === 'shape' ? !it.sh || (it.sh.draw && it.sh.draw.on) || it.sh.fill === 'photo' : T !== 'text' || it.tx.anim !== 'none' || it.caps || (it.style || 'custom') !== 'custom') return false; return !it.hold; }
/* the picture is made a second time without a change: from then on it is worth keeping */
const twiceSeen = new Map(); const again = (id, key) => { const y = twiceSeen.get(id) === key; if (!y) { twiceSeen.set(id, key); if (twiceSeen.size > 300) twiceSeen.delete(twiceSeen.keys().next().value); } return y; };
/* an item with effects that do not move (light around it, an edge, a dot pattern): what they add to the picture is kept, and laid down again as long as nothing about the item changes */
const STILLFX = new Set('glow shadow stroke blur color fill gradient halftone rgb rays pixel duo tint vig tex'.split(' ')), laid = new Map(); let laidPx = 0; const FX_OK = new Set([...EDGE_OK, 'layers', 'glide']);
const dupe = (c) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); return o; };
function lay(g, r, dx, dy, f) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (hasFilter) g.filter = 'none'; for (const o of r.ops) { g.globalAlpha = o.a; g.globalCompositeOperation = o.op; g.drawImage(o.c, r.px + (o.x - r.px) * f + dx, r.py + (o.y - r.py) * f + dy, o.w * f, o.h * f); } g.restore(); }
onBack(() => { laid.clear(); laidPx = 0; prints.clear(); twiceSeen.clear(); });
function keptFx(g, P, it, t, X, v, draw, late) {
  if (glLost()) return false;
  if (X.final || X.thumb || X.mb || X.hlIn || !stillThing(it, X.media)) return false; for (const q in it) if (q[0] !== '_' && !FX_OK.has(q)) return false; const L = it.look; if (L.wig || L.tex || (L.rough && L.rough.on) || L.mblur || (it.layers || []).some((x) => x.on !== false && ((!STILLFX.has(x.type) && !(D.FXT2[x.type] && D.FXT2[x.type].worn && !(x.f && x.f.mv > 0))) || (x.type === 'tex' && x.f && x.f.boil > 0)))) return false;
  const G = geom(P, it, t, X.media, X.st), I = inout(it, t, X.nx), s = P.scenes[G.scene]; if (I.a < 0.999 || I.k !== 1 || I.dx || I.dy || I.rot || I.bl || I.wipe < 1 || I.sx !== 1 || (it.space === 'world' && s && s.lights && s.lights.on) || !(G.sc > 1e-3)) return false;
  const M = g.getTransform(), W = g.canvas.width, H = g.canvas.height, fast = NOW && NOW.fast, px = M.a * G.X + M.c * G.Y + M.e, py = M.b * G.X + M.d * G.Y + M.f, fr = fast ? '' : (px % 1).toFixed(2) + ',' + (py % 1).toFixed(2), id = (it._b || it.id) + '|' + nest + '|' + W + (it._s ?? ''), src = it.media && X.media.get(it.media);
  const key = [W, H, M.a.toFixed(4), M.b.toFixed(4), M.c.toFixed(4), M.d.toFixed(4), fr, fast ? 1 : G.sc.toFixed(4), G.rot.toFixed(fast ? 1 : 2), G.rx.toFixed(2), G.ry.toFixed(2), G.blur.toFixed(1), G.bri.toFixed(2), G.op.toFixed(3), (X.alpha ?? 1).toFixed(3), G.hw.toFixed(1), G.hh.toFixed(1), (G.kx ?? 1).toFixed(3), (G.ky ?? 1).toFixed(3), fast ? 'q' : '', src ? src.blob ? src.blob.size : 1 : 0, JSON.stringify([L, it.layers, it.crop, it.erase, it.adj, it.fr, it.flip, it.slot, it.media, it.color, it.shape, it.sh, it.text, it.tx, it.size, it.fb]), it.type === 'text' && document.fonts.check(`${it.tx.weight} 20px "${it.tx.font}"`)].join('|'), r = laid.get(id);
  if (r && r.key === key) { const f = G.sc / r.sc, dx = px - r.px, dy = py - r.py, still = Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02 && Math.abs(f - 1) < 1e-4; if (still || (r.whole && Math.abs(Math.log(f)) < (fast ? 0.03 : 1e-4) && r.box[0] * f + px > 0 && r.box[1] * f + py > 0 && r.box[2] * f + px < W && r.box[3] * f + py < H)) { laid.delete(id); laid.set(id, r); lay(g, r, fast ? dx : Math.round(dx), fast ? dy : Math.round(dy), f); return true; } }
  if (!again('l' + id, key)) return false; let d0 = null; const ops = [], drop = (n) => { const q = laid.get(n); if (q) { laid.delete(n); laidPx -= q.n; } }; drop(id); D.effectLayers(g, v, t, draw, { late, rec: (c, x, y, w, h, op, a, same) => { if (!same || !d0) d0 = dupe(c); ops.push({ c: d0, x, y, w, h, op, a }); } }); if (!ops.length) return true;
  const n = ops.reduce((a, o) => a + o.c.width * o.c.height, 0), x0 = Math.min(...ops.map((o) => o.x)), y0 = Math.min(...ops.map((o) => o.y)), x1 = Math.max(...ops.map((o) => o.x + o.w)), y1 = Math.max(...ops.map((o) => o.y + o.h)); laid.set(id, { key, ops, n, px, py, sc: G.sc, whole: x0 > 0 && y0 > 0 && x1 < W && y1 < H, box: [x0 - px, y0 - py, x1 - px, y1 - py] }); laidPx += n; for (const k of [...laid.keys()]) { if (laidPx < 1.8e7 || k === id) break; drop(k); } return true;
}
function keptEdge(g, P, it, tt, media, bo, { M, a, L, G, Gl, I, S, k, bl, bri, cw, ch }) {
  const T = it.type; if (!stillThing(it, media)) return false; for (const q in it) if (q[0] !== '_' && !EDGE_OK.has(q)) return false;
  const fast = NOW.fast, turn0 = G.rot + I.rot + Math.atan2(M.b, M.a) / R, rq = fast ? rounded(turn0, 0.5) : turn0, Sq = fast ? Math.exp(rounded(Math.log(Math.abs(S)), 0.03)) * Math.sign(S) : S, bq = fast ? rounded(bl, 0.5) : bl, x = G.X + I.dx, y = G.Y + I.dy, tx = M.a * x + M.c * y + M.e, ty = M.b * x + M.d * y + M.f, ex = fast ? 0 : tx - Math.floor(tx), ey = fast ? 0 : ty - Math.floor(ty), pic = !it.media ? T : pictureOf(P, it, tt, media, clamp(Math.round((Gl.hw * 2 * Math.abs(Sq) * k) / 8) * 8, 16, 1920)); if (!pic) return false;
  const e = (L.edge > 0 ? L.edge + (L.edgeDrop ? 26 : 0) : 0) + (L.shadow > 0 ? 58 : 0) + (L.card ? 60 * Math.abs(Sq) : 0) + (T === 'text' ? it.size * 0.4 * Math.abs(Sq) : 0) + (T === 'shape' && it.sh.sw ? it.sh.sw * Math.abs(Sq) : 0), pad = Math.ceil(e * k + bq * 3 + 4), c = Math.abs(Math.cos(rq * R)), s = Math.abs(Math.sin(rq * R)), ww = Gl.hw * 2 * Math.abs(Sq * I.sx) * k, hh = Gl.hh * 2 * Math.abs(Sq) * k, w = Math.ceil(ww * c + hh * s) + 2 * pad, h = Math.ceil(ww * s + hh * c) + 2 * pad; if (w * h > cw * ch * 1.6 || w > 4000 || h > 4000) return false;
  const key = [it.media, Math.round(Sq * 1e4), Math.round(I.sx * 200), rq.toFixed(2), bq.toFixed(1), fast ? '' : ex.toFixed(2) + ',' + ey.toFixed(2), k.toFixed(3), rounded(bri, 0.01).toFixed(2), Gl.hw.toFixed(1), Gl.hh.toFixed(1), JSON.stringify([it.look, it.crop, it.erase, it.adj, it.fr, it.flip, it.slot, ...(T === 'image' ? [] : [T, it.color, it.shape, it.sh, it.text, it.tx, it.size, it.fb])]), T === 'text' && document.fonts.check(`${it.tx.weight} 20px "${it.tx.font}"`)].join('|'); let r = ready.get(key);
  if (!r || r.pic !== pic) { if (!fast && !again('e' + (it._b || it.id) + nest, key)) return false; if (r) readyPx -= r.c.width * r.c.height; const b = tmp('rdb', w, h), z = b.getContext('2d'); z.save(); z.setTransform(1, 0, 0, 1, (w >> 1) + ex, (h >> 1) + ey); z.rotate(rq * R); z.scale(Sq * I.sx * k, Sq * k); body(z, P, it, tt, media, { ...bo, sc: Sq }); z.restore(); z.setTransform(1, 0, 0, 1, 0, 0);
    const o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'), f = looks(L, bri, k); let d = bq >= 0.6 ? soften(b, bq, 'i') : b; if (hasFilter) { q.filter = f.join(' ') || 'none'; q.drawImage(d, 0, 0, w, h); } else { if (d !== b) { const m = tmp('own' + nest, w, h); m.getContext('2d').drawImage(d, 0, 0, w, h); d = m; } finish(q, d, L, { bri }, k); }
    ready.set(key, (r = { c: o, pic })); readyPx += w * h; for (const [n, x] of ready) { if (readyPx < 2.4e7 || n === key) break; ready.delete(n); readyPx -= x.c.width * x.c.height; } } else { ready.delete(key); ready.set(key, r); }
  const f = Math.abs(S / Sq); if (!fast) { g.save(); g.globalAlpha = a; if (L.blend !== 'source-over') g.globalCompositeOperation = L.blend; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(r.c, Math.floor(tx) - (w >> 1), Math.floor(ty) - (h >> 1)); g.restore(); return true; } g.save(); g.globalAlpha = a; if (L.blend !== 'source-over') g.globalCompositeOperation = L.blend; g.setTransform(1, 0, 0, 1, tx, ty); g.rotate((turn0 - rq) * R); g.scale(f, f); g.drawImage(r.c, -(w >> 1), -(h >> 1)); g.restore(); return true;
}
/** the edge, the shadow and the tone as one filter */
function looks(L, bri, k, part) {
  const fx = [], sh = (x, y, b, c) => `drop-shadow(${(x * k).toFixed(1)}px ${(y * k).toFixed(1)}px ${(b * k).toFixed(1)}px ${c})`;
  if (part !== 'edge') { if (Math.abs(bri - 1) > 0.004) fx.push(`brightness(${bri.toFixed(3)})`); if (L.bw) fx.push('grayscale(1) contrast(1.12)'); }
  if (part !== 'tone') { if (L.edge > 0) { const e = L.edge; fx.push(sh(e, 0, 0, L.edgeC), sh(-e, 0, 0, L.edgeC), sh(0, e, 0, L.edgeC), sh(0, -e, 0, L.edgeC)); if (L.edgeDrop) fx.push(sh(5, 8, 9, 'rgba(0,0,0,.42)')); } if (L.shadow > 0) fx.push(sh(10, 14, 18, `rgba(0,0,0,${L.shadow})`)); } return fx;
}
/** the fading is kept for later. What lies inside of a group fades by itself */
function nest9(s, a) { if (s.used) return true; s.used = true; s.a = a; return false; }
function core(g, P, it, t, X, v) {
  const { media, st } = X, G = geom(P, it, t, media, st), I = inout(it, t, X.nx), L = X.bare ? { ...it.look, glow: 0, shadow: 0 } : it.look, plain = X.plain, tt = t - it.start + (it.trim || 0), a9 = clamp(G.op * I.a, 0, 1) * (X.alpha ?? 1), a = X.solid && !nest9(X.solid, a9) ? 1 : a9, kx = G.kx ?? 1, ky = G.ky || 1e-3, S = G.sc * I.k * ky, M = g.getTransform(), k = Math.hypot(M.a, M.b) || X.k, cw = g.canvas.width, ch = g.canvas.height;
  if (a < 0.003 || Math.abs(S) < 1e-3 || Math.abs(kx) < 1e-3) return; I.sx *= kx / ky; const Gl = kx === 1 && ky === 1 ? G : { ...G, hw: G.hw / kx, hh: G.hh / ky };
  if (L.mblur && X.mbl && !X.mb && !plain && it.type !== 'callout') { const w = smear(P, it, t, X, G, I, k); if (w) { const { pad } = w, c = tmp('mbo' + nest, cw + 2 * pad, ch + 2 * pad), q2 = c.getContext('2d'); q2.setTransform(M.a, M.b, M.c, M.d, M.e + pad, M.f + pad); core(q2, P, it, t, { ...X, mb: true }, v); const r = w.run(c, M); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (L.blend !== 'source-over') g.globalCompositeOperation = L.blend; g.drawImage(r, -pad, -pad); g.restore(); return; } }
  if (L.wig && !plain) { const n = (s) => Math.sin(t * 2.1 + s) * 0.6 + Math.sin(t * 3.7 + s * 2.3) * 0.4, s = (it.wg0 ?? it.start) * 7 + it.size; I.dx += n(s) * L.wig; I.dy += n(s + 5) * L.wig; I.rot += n(s + 9) * L.wig * 0.12; }
  const scene = P.scenes[G.scene], lit = !plain && it.space === 'world' && scene && scene.lights && scene.lights.on, rough = !plain && L.rough && L.rough.on, tex = !plain && L.tex, turn = it.type !== 'callout' && (Math.abs(G.rx) > 0.05 || Math.abs(G.ry) > 0.05);
  const bl = plain || X.bare ? 0 : (G.blur + I.bl) * k, bo = { plain, k, sc: S, final: X.final, bare: X.bare, at: { X: G.X + I.dx, Y: G.Y + I.dy, rot: G.rot + I.rot, sx: S * I.sx, sy: S } };
  if (it.type === 'callout' && it.ar && it.ar.k === 'cut') bo.spot = areaOf(it, G, { k: Math.abs(M.a) || k, ox: M.e, oy: M.f, media }, cw, ch, t, P);
  const place = (c) => { c.translate(G.X + I.dx, G.Y + I.dy); c.rotate((G.rot + I.rot) * R); c.scale(S * I.sx, S); };
  const paint = (c) => { if (it.rev && it.rev.k !== 'none' && !plain) reveal(c, it.rev, Gl.hw, Gl.hh); if (I.wipe < 1) { const m = Gl.hw * 1.15 + 30, mh = Gl.hh * 1.3 + 60; c.beginPath(); c.rect(-m, -mh, 2 * m * I.wipe, 2 * mh); c.clip(); } body(c, P, it, tt, media, bo); };
  const fx = hasFilter && !plain ? looks(L, G.bri, k) : [], line = !plain && (L.edge > 0 || L.shadow > 0);
  const own = !hasFilter && !plain && (L.bw || Math.abs(G.bri - 1) > 0.004 || L.edge > 0 || L.shadow > 0);
  if ((line || bl >= 0.6) && !plain && NOW && !X.final && !X.thumb && !X.bare && (NOW.fast || !X.mb) && (it.type === 'image' || it.type === 'shape' || it.type === 'text') && !turn && !lit && !rough && !tex && I.wipe >= 1 && !(it.rev && it.rev.k !== 'none') && !(!hasFilter && L.glow > 0) && Math.abs(M.a - M.d) < 1e-4 && Math.abs(M.b + M.c) < 1e-4 && keptEdge(g, P, it, tt, media, bo, { M, a, L, G, Gl, I, S, k, bl: X.draft ? Math.min(bl, 14) : bl, bri: G.bri, cw, ch })) return;
  g.save(); g.globalAlpha = a; if (!plain && L.blend !== 'source-over') g.globalCompositeOperation = L.blend;
  if (it.type === 'callout' || (bl < 0.6 && !turn && !fx.length && !own && !lit && !rough && !tex && !(it.type === 'group' && (a < 0.999 || L.blend !== 'source-over')))) { place(g); paint(g); g.restore(); return; }
  const b = tmp('body' + nest, cw, ch), z = b.getContext('2d'); z.setTransform(M);
  if (turn) D.draw3D(z, v, elGeom(v, t), { ...I, wipe: 1 }, S, tt, bo, '');
  else if (rough && edges(z, cw, ch, v, Gl, I, S, tt, bo, M, t)) { /* drawn with its rough edge */ } else { z.save(); place(z); paint(z); z.restore(); }
  z.setTransform(1, 0, 0, 1, 0, 0);
  if (tex) D.texEl(z, b, v, cw, ch, (q) => { q.setTransform(M); place(q); }, t);
  if (lit) D.lightItem(b, scene, clamp(t - st[G.scene], 0, scene.dur), it.depth);
  /* fast preview: the edge and the shadow are made at half size, the picture itself stays sharp on top */
  if (X.lite && line && a > 0.99 && L.blend === 'source-over' && !(bl >= 0.6)) { const w2 = cw >> 1, h2 = ch >> 1, s2 = tmp('eh' + nest, w2, h2), o2 = tmp('eo' + nest, w2, h2), q2 = o2.getContext('2d'); s2.getContext('2d').drawImage(b, 0, 0, w2, h2); if (hasFilter) { q2.filter = looks(L, 1, k / 2, 'edge').join(' '); q2.drawImage(s2, 0, 0); q2.filter = 'none'; } else finish(q2, s2, { ...L, glow: 0, bw: false }, { bri: 1 }, k / 2); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(o2, 0, 0, cw, ch); const tone = looks(L, G.bri, k, 'tone'); if (hasFilter) { if (tone.length) g.filter = tone.join(' '); g.drawImage(b, 0, 0); g.filter = 'none'; } else finish(g, b, { ...L, edge: 0, shadow: 0 }, G, k); g.restore(); return; }
  g.setTransform(1, 0, 0, 1, 0, 0); if (fx.length) g.filter = fx.join(' ');
  const r = X.draft ? Math.min(bl, 14) : bl; let c = r >= 0.6 ? soften(b, r, 'i') : b;
  if (own) { if (c !== b) { const m = tmp('own' + nest, cw, ch); m.getContext('2d').drawImage(c, 0, 0, cw, ch); c = m; } finish(g, c, L, G, k); } else g.drawImage(c, 0, 0, cw, ch);
  g.restore(); if (hasFilter) g.filter = 'none';
}
function edges(z, cw, ch, v, G, I, S, tt, o, M, t) { try { return D.edgeDraw(z, cw, ch, v, G, I, S, tt, o, M, 0, 0, t); } catch (e) { console.warn('edges', e); return false; } }

/* ---- atmosphere ---- */
export const FXN = D.OVN;

/** the picture is large enough, and stands so, that it fills the frame while the camera is at rest */
const fillsNow = (X, Y, a, b, W, H) => X - a < 3 && X + a > W - 3 && Y - b < 3 && Y + b > H - 3;
/** the things of this moment in the order they have in scene i */
function forScene(P, i, X) { const W0 = X.whole; if (!clock.any || !W0) return P; const C = X.ords || (X.ords = new Map()); let q = C.get(i); if (!q) { const n = new Map(ordered(W0, i).items.map((x, k) => [x.id, k])); q = { ...P, items: P.items.map((x, k) => [x, n.get(x._b || x.id) ?? n.get(x.id) ?? 1e6, k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((a) => a[0]) }; C.set(i, q); } return q; }
/* ---- one scene, then transitions ---- */
export const order = (P, i) => { const st = starts(P), a = st[i], b = a + P.scenes[i].dur, L = P.items.filter((x) => x.plate && x.space === 'world' && !x.hidden && x.start < b - 1e-3 && x.end > a + 1e-3); return L.sort((a, b) => b.depth - a.depth); };
const nowIn = (x, t) => !x.hidden && t >= x.start - 1e-6 && t < x.end + 1e-6;
/** the thing stands behind the cut-out person at this moment. The switch can change in the middle of a scene */
export const behind = (P, x) => { const p = x.parent && P.items.find((q) => q.id === x.parent), b = x.bh ? x : p && p.bh ? p : null; return !!b && (b.bhv ?? 1) > 0.5; };
const linked = (P, x) => !!(x.bh || (x.parent && (P.items.find((q) => q.id === x.parent) || {}).bh));
/** how far away it is, counted like the Distance in its panel; 0 is the plane of the frame */
export const farNow = (P, x, t) => (base(P, x.who && !x.media ? personOf(P, x, t) || x : x, clamp(t, x.start, x.end)).far / (P.size[0] * 1.3889));
/**
 * Who stands in front of whom: what is nearer covers what is farther. At the same distance the upper row of the timeline is in front.
 * What is fixed on the screen comes last, in the order of the timeline; only a fixed thing that lies under everything in the scene stays under it.
 * L: the items in the order of the timeline
 */
export function stackOf(P, L, t, X, cut) {
  const inW = (x) => x.space === 'world' && x.type !== 'nul' && x.type !== 'group', sc9 = clock.side ?? sceneAt(P, t), st9 = starts(P), here = (x) => x.start < st9[sc9] + P.scenes[sc9].dur - 1e-3 && x.end > st9[sc9] + 1e-3, np = L.findIndex((x) => x.plate && x.space === 'world' && here(x)), n0 = L.findIndex((x) => here(x) && inW(x) && !x.plate && x.type !== 'light' && !(x.who && x.who.bg)) /* only what is in this scene: a 3D layer of another scene says nothing about the rows here */, W = P.items.filter((w) => w.who && !w.who.bg && nowIn(w, t)).map((w) => { const v = videoOf(P, w); return v && { w, v, n: P.items.findIndex((q) => q.id === v.id), low: v.space !== 'world' && n0 >= 0 && L.findIndex((q) => q.id === v.id) >= 0 && L.findIndex((q) => q.id === v.id) < n0, z: Math.round(farNow(P, v, t) * 1000) }; }).filter(Boolean), G = new Map(), D = [];
  L.forEach((x, n) => {
    if (x.who && x.who.bg) return; const p = W.find((q) => q.w.id === x.id); if (x.who && !(p && shows(P, p, t))) return; const lk = !p && linked(P, x), me = p || W.find((q) => q.v.id === x.id) || (lk && W.find((q) => (q.v.space === 'world') === (x.space === 'world'))), under = me ? me.low : ((n0 >= 0 && n < n0) || (np >= 0 && n < np)) && x.space !== 'world', layer = under ? 0 : (p ? p.v.space : x.space) === 'world' ? 1 : 2, o = { x, n: P.items.indexOf(x), layer, z: 0, rank: 0, g: n, i: n };
    if (layer === 1) { o.z = p ? p.z : Math.round(farNow(P, x, t) * 1000); const q = p || W.find((q) => (lk && q.v.space === 'world') || Math.abs(q.z - o.z) <= 4); if (q) { o.z = q.z; o.rank = p ? 2 : x.id === q.v.id ? 0 : lk ? (behind(P, x) ? 1 : 3) : o.n < q.n ? -1 : 3; } }
    else { const q = p || (lk && W.find((q) => q.v.space !== 'world')); if (q) o.g = q.n + (p ? 0.5 : behind(P, x) ? 0.3 : 0.7); else o.g = o.n; }
    const w = x.parent && !x.caps && X ? wholeOf(P, x, t, X, cut) : null; if (w) { const r = G.get(w.id); if (r) { r.z = Math.min(r.z, o.z); r.rank = Math.max(r.rank, o.rank); o.k = r; } else { G.set(w.id, (o.k = { z: o.z, rank: o.rank, g: o.g })); } } D.push(o);
  });
  const K = (o) => o.k || o; let O = D.sort((a, b) => a.layer - b.layer || (a.layer === 1 ? K(b).z - K(a).z || K(a).rank - K(b).rank : 0) || K(a).g - K(b).g || (a.layer === 1 ? b.z - a.z : 0) || a.i - b.i); if (clock.any) { /* what runs through all scenes and is fixed on the screen stands just over the rows that lie under it in this scene */ const R = O.filter((o) => o.x.space !== 'world' && !o.x.who && here(o.x) && runOf(P, o.x)); if (R.length) { O = O.filter((o) => !R.includes(o)); for (const o of R.sort((a, b) => a.n - b.n)) { let k = -1; O.forEach((q, j) => { if (q.n < o.n && here(q.x)) k = j; }); O.splice(k + 1, 0, o); } } } return O.map((o) => o.x);
}
/** the cut-out person has to be drawn on top of its video: something stands behind it, or only one of the two was changed */
const shows = (P, { w, v }, t) => !plainPart(w) || !plainPart(backFor(P, v)) || P.items.some((x) => !x.who && linked(P, x) && nowIn(x, t) && behind(P, x));
/** everything of one scene that is not laid over all of it, in the order it is drawn; the farthest backdrop comes first */
export const sceneStack = (P, i, t, X, pick, cut) => { const b0 = order(P, i)[0], far = b0 && pick(b0) && atBack(P, b0) ? b0 : null, L = stackOf(P, P.items.filter((x) => x !== far && x.type !== 'fx' && x.type !== 'adj' && !x.caps && !x.ins && pick(x)), t, X, cut); return far ? [far, ...L] : L; };
/* ---- the effect layer: a bar on the timeline that changes every row under it ---- */
/** the overlays with nothing in front of them but captions: they lie over the finished picture, through a change of scene too */
const laidOn = (x) => x.type === 'adj' && !!x.layers && !(x.hl && x.hl.length) && x.layers.some((f) => f.on !== false) && x.layers.every((f) => f.on === false || (D.FXT2[f.type] && D.FXT2[f.type].lay));
const lastOnes = (P, a, b) => { const L = []; for (let i = P.items.length - 1; i >= 0; i--) { const x = P.items[i]; if (x.caps || x.hidden || x.start >= b || x.end <= a) continue; if (x.type !== 'fx' && !(laidOn(x) && !P.items.some((c, j) => j < i && c.caps && !c.hidden && c.start < b && c.end > a))) break; L.unshift(x); } return L; };
const layersNow = (P, t, cut, X) => { const L = [], last = (X && X.last) || lastOnes(P, t - 1e-6, t + 1e-6); P.items.forEach((x, n) => { if (x.hidden || (x.type === 'fx' || x.type === 'adj' ? last.includes(x) || (x.type === 'adj' && !active(x) && !(x.hl && x.hl.length)) : true)) return; let u = t; if (cut) { /* each side of a scene change keeps its own */ if (cut.before ? x.start > cut.T - 0.02 : x.end < cut.T + 0.02) return; if (cut.before) { if (x.end >= cut.T - 0.1 && t > x.end - 2e-3) u = x.end - 2e-3; } else if (x.start <= cut.T + 0.05 && t < x.start + 2e-3) u = x.start + 2e-3; } if (u >= x.start - 1e-6 && u < x.end - 1e-6) L.push({ x, n, u }); }); return L; };
/** on which row of the timeline something is; a backdrop lies under all of them */
const rowOf = (P, x) => { const y = x.who ? videoOf(P, x) : x; let q = y || x; for (let n = 0; q.parent && n < 9; n++) { const p = P.items.find((z) => z.id === q.parent); if (!p) break; q = p; } return P.items.findIndex((z) => z.id === q.id); };
/** draws L in the parts that lie between the effect layers, and puts every effect layer on what is under it. low: also what is laid over the picture and the captions, as far as they are under one */
function inRows(g, P, L, t, X, draw, caps, cut) { const A = layersNow(P, t, cut, X); if (!A.length) return draw(L); const R0 = new Map(L.map((x) => [x, rowOf(P, x)])); let from = -2, said = 0; for (const { x, n, u } of A) { const part = L.filter((q) => R0.get(q) >= from && R0.get(q) < n); if (part.length || from === -2) draw(part); from = n; if (x.type === 'fx') { overlay(g, P, x, u, X); continue; } if (caps) P.items.forEach((q, j) => { if (q.caps && !q.hidden && j >= said && j < n) { g.setTransform(X.k, 0, 0, X.k, 0, 0); drawItem(g, P, q, t, X); } }); said = n; onAll(g, P, x, u, X); } const rest = L.filter((q) => R0.get(q) >= from); if (rest.length) draw(rest); }
const topLayer = (P, t) => { const A = layersNow(P, t).filter((a) => a.x.type === 'adj'); return A.length ? A.at(-1).n : -1; };
/** the shape a layer keeps to, as a soft mask */
/** where the points of a mask lie in the picture when its object is turned, or when the camera of a 3D scene looks at it from the side */
function turnedCut(P, it, G, t, media) {
  const it2 = it.type === 'callout' ? { ...it, type: 'adj', space: it.ar.space || it.space } : it, s = P.scenes[G.scene]; if (it2.space !== 'world') { if (Math.abs(G.rx) < 0.05 && Math.abs(G.ry) < 0.05) return null; } else if (s && s.real && ready3()) { const p = stand(P, it2, t, media), F = P.size[0] * 1.3889, cam = shotCam(P, G.scene, t, 1, ...P.size), A = axesOf(p), at = [p.x, p.y, p.d * F]; return (u, v) => { const a = u * p.hw * p.sc, b = v * p.hh * p.sc, q = project(cam, at.map((n, i) => n + A[0][i] * a + A[1][i] * b)); return q; }; }
  if (Math.abs(G.rx) < 0.05 && Math.abs(G.ry) < 0.05) return null; return (u, v) => { const q = D.proj3(u * G.hw * G.sc, v * G.hh * G.sc, G.rx, G.ry, G.rot); return [G.X + q[0], G.Y + q[1]]; };
}
function areaOf(it, G, X, W, H, t, P) { if (P && it.ar.k === 'cut') { const f = turnedCut(P, it, G, t, X.media); if (f) { const m = tmp('adjm' + nest, W, H), z = m.getContext('2d'); z.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); z.fillStyle = '#000'; z.beginPath(); for (const c of it.ar.cs) { for (let i = 0; i < c.length; i += 2) { const q = f(c[i], c[i + 1]); i ? z.lineTo(q[0], q[1]) : z.moveTo(q[0], q[1]); } z.closePath(); } z.fill('evenodd'); const so = clamp(it.ar.soft ?? 0, 0, 1) * Math.min(G.hw, G.hh); return so > 0.5 ? soften(m, so * 0.5 * G.sc * X.k, 'adjs') : m; } }
 const m = tmp('adjm' + nest, W, H), z = m.getContext('2d'); z.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); z.translate(G.X, G.Y); z.rotate(G.rot * R); z.scale(G.sc, G.sc); z.fillStyle = '#000'; z.beginPath(); const so = clamp(it.ar.soft ?? 0.25, 0, 1) * Math.min(G.hw, G.hh), rx = Math.max(1, G.hw - so * 0.5), ry = Math.max(1, G.hh - so * 0.5); if (it.ar.k === 'free') trace(z, shapeAt(it, t), G.hw, G.hh); else if (it.ar.k === 'cut') outlineOf(z, it.ar, G.hw, G.hh); else if (it.ar.k === 'box') z.rect(-rx, -ry, 2 * rx, 2 * ry); else z.ellipse(0, 0, rx, ry, 0, 0, 7); z.fill(it.ar.k === 'cut' ? 'evenodd' : 'nonzero'); return so > 0.5 ? soften(m, so * 0.5 * G.sc * X.k, 'adjs') : m; }
/** one overlay on what is on g so far. over: g is only partly filled, and the overlay stays on what is there */
function overlay(g, P, it, t, X, over) {
  if (it.type === 'adj') return onAll(g, P, it, t, X, over); const me = (e) => e.id === it.id, S = it.ar && it.ar.k; if (!S && !over) { g.setTransform(X.k, 0, 0, X.k, 0, 0); return D.drawOvEls(g, t, me); } const W = g.canvas.width, H = g.canvas.height, c = tmp('ovl' + nest, W, H), q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.drawImage(g.canvas, 0, 0); D.drawOvEls(q, t, me); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; if (over) q.drawImage(g.canvas, 0, 0);
  if (S) { q.globalCompositeOperation = it.ar.inv ? 'destination-out' : 'destination-in'; q.drawImage(areaOf(it, geom(P, it, t, X.media, X.st), X, W, H, t, P), 0, 0, W, H); } q.globalCompositeOperation = 'source-over'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = over ? 'source-atop' : 'source-over'; g.drawImage(c, 0, 0); g.restore();
}
/** a highlighter on something dark: it shines in its own colour, and light words under it turn dark so that they can be read */
function glowInk(g, P, it, t, X) {
  const W = g.canvas.width, H = g.canvas.height, m = tmp('hlm' + nest, W, H), q = m.getContext('2d'), b = tmp('hlb' + nest, W, H), z = b.getContext('2d'), b2 = tmp('hlc' + nest, W, H), y = b2.getContext('2d'), L = it.look; q.setTransform(g.getTransform()); L.blend = 'source-over'; try { drawItem(q, P, it, t, { ...X, fxNo: true }); } finally { L.blend = 'multiply'; }
  const all = (c, f) => { c.fillStyle = f; c.fillRect(0, 0, W, H); }; z.drawImage(g.canvas, 0, 0); z.globalCompositeOperation = 'saturation'; all(z, '#808080'); z.globalCompositeOperation = 'difference'; all(z, '#ffffff'); y.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) y.drawImage(b, 0, 0); y.globalCompositeOperation = 'multiply'; y.drawImage(m, 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(m, 0, 0); y.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.93; g.globalCompositeOperation = 'source-over'; g.drawImage(b2, 0, 0); g.restore();
}
/** one effect layer on the whole picture that is on g so far, or on the part inside its shape */
const CHEAP = new Set(['over', 'finder', 'bars', 'police', 'smoke', 'dustup', 'blast', 'flames', 'gun', 'holes', 'inkw', 'splash', 'soak', 'palm', 'color', 'fill', 'gradient', 'tint', 'duo', 'vig', 'rgb', 'cctv']);
function onAll(g, P, it, t, X, clear) { if (active(it)) onAll0(g, P, it, t, X, clear); if (!it.hl || !it.hl.length || clear || X.lite || (it.ar && it.ar.k)) return; const v = view({ ...it, a: { ...it.a, x: 0.5, y: 0.5, sc: 1, rot: 0, sx: 1, sy: 1 }, k: {}, in: { k: 'none', d: 0 }, out: { k: 'none', d: 0 } }); if (!D.hlActive(v, t)) return; g.save(); g.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); D.drawHL(g, v, t, { from: g.canvas }); g.restore(); }
function onAll0(g, P, it, t, X, clear) {
  const I = inout(it, t, X.nx), v = valuesAt(it, clamp(t, it.start, it.end)), a = clamp(v.op * I.a, 0, 1), W = g.canvas.width, H = g.canvas.height; if (a < 0.004) return; let el = it; if (X.lite && !X.plain) { const L = (it.layers || []).filter((x) => x.on !== false), hard = L.filter((x) => !CHEAP.has(x.type)); if (hard.length) { if (!X.marks.some((q) => q.it.id === it.id)) X.marks.push({ it, n: hard.map((x) => (D.FXT2[x.type] || {}).n || x.type) }); el = { ...it, layers: L.filter((x) => CHEAP.has(x.type)) }; if (!el.layers.length) return; } }
  if (it.ar && it.ar.k === 'free') { /* the shape may reach past the item's own box */ const N = shapeAt(it, t), far = (a, i, o) => Math.max(1, ...N.map((n) => Math.max(Math.abs(n[a]), Math.abs(n[a] + n[i]), Math.abs(n[a] + n[o])))), bx = far('x', 'ix', 'ox'), by = far('y', 'iy', 'oy'); if (bx > 1 || by > 1) el = { ...el, size: el.size * bx, ar: { ...it.ar, asp: ((it.ar.asp || 1) * by) / bx } }; } const G = geom(P, it, t, X.media, X.st), S = it.ar && it.ar.k, c = tmp('adj' + nest, W, H), q = c.getContext('2d'), ox = X.ox || 0, oy = X.oy || 0; nest++; try { q.setTransform(X.k, 0, 0, X.k, ox, oy); D.effectLayers(q, view({ ...el, ...(S && !it.ar.inv ? {} : { ar: null, a: { ...it.a, x: 0.5, y: 0.5, sc: 1, rot: 0, sx: 1, sy: 1 }, k: {} }), look: { ...it.look, glow: 0, half: 0, blend: 'source-over' }, space: S && !it.ar.inv ? it.space : 'screen' }), t, (z) => { const T = z.getTransform(); z.setTransform(1, 0, 0, 1, T.e - ox, T.f - oy); z.drawImage(g.canvas, 0, 0); }, { full: !clear, photo: true }); } finally { nest--; }
  if (S) { const s = areaOf(it, G, X, W, H, t, P); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = it.ar.inv ? 'destination-out' : 'destination-in'; q.drawImage(s, 0, 0, W, H); q.globalCompositeOperation = 'source-over'; { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; if (clear) { g.globalCompositeOperation = it.ar.inv ? 'destination-in' : 'destination-out'; g.drawImage(s, 0, 0, W, H); g.globalCompositeOperation = 'lighter'; } else g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); g.restore(); } return; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (clear) { if (a > 0.999) g.clearRect(0, 0, W, H); else { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'lighter'; } g.globalAlpha = a; g.drawImage(c, 0, 0); g.restore();
}
/** items that go on through a change of scene, with the effect layers above them */
function overCut(g, P, L, t, X, draw) { const A = layersNow(P, t, null, X); if (!A.length) return draw(g, L); let from = -2; const R0 = new Map(L.map((x) => [x, rowOf(P, x)])), cuts = [...A.map((a) => a.n), 1e9]; cuts.forEach((n, i) => { const part = L.filter((q) => R0.get(q) >= from && R0.get(q) < n); from = n; if (!part.length) return; const above = A.slice(i); if (!above.length) return draw(g, part); const c = tmp('ovc' + i, g.canvas.width, g.canvas.height); draw(c.getContext('2d'), part); for (const { x } of above) (x.type === 'fx' ? overlay : onAll)(c.getContext('2d'), P, x, t, X, true); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); }); }
function scenePic(g, P, i, t, X, pick, cut) { const was = clock.side; clock.side = i; try { return scenePic0(g, forScene(P, i, X), i, t, X, pick, cut); } finally { clock.side = was; } }
function scenePic0(g, P, i, t, X, pick, cut) { X = { ...X, main: g.canvas }; const s = P.scenes[i], [w, h] = P.size; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (X.clear) g.clearRect(0, 0, g.canvas.width, g.canvas.height); else { g.fillStyle = X.paper || s.bg || '#000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
  const one = (it) => { let u2 = t, nx = false;
    if (cut) { if (cut.before) { if (it.end >= cut.T - 0.1 && t > it.end - 2e-3) { u2 = it.end - 2e-3; nx = true; } } else if (it.start <= cut.T + 0.05 && t < it.start + 2e-3) u2 = it.start + 2e-3; } // whatever stands at the cut stays through the transition
    g.setTransform(X.k, 0, 0, X.k, 0, 0); drawItem(g, P, it, u2, nx ? { ...X, nx } : X); }, S = sceneStack(P, i, t, X, pick, cut);
  const some = (S) => {
  if (s.real && want3() && realScene(g, P, i, t, X, S, cut, one)) return gradeOf(g, s, t - X.st[i]);
  if (s.grade && s.grade !== 'none') { /* black and white belongs to the backdrops alone */ const plates = S.filter((x) => x.plate); plates.forEach(one); gradeOf(g, s, t - X.st[i]); return inOrder(g, P, S.filter((x) => !x.plate), t, X, cut, one); }
  inOrder(g, P, S, t, X, cut, one); };
  inRows(g, P, S, t, X, some, !cut, cut); }
function gradeOf(g, s, u) { const b = s.grade === 'bw' ? 1 : s.grade === 'bw2color' ? 1 - io(clamp(u / (s.dur * 0.6), 0, 1)) : 0; if (b > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'saturation'; g.globalAlpha = b; g.fillStyle = '#808080'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); } }
/** what is on screen for item it at time t, on both sides of a scene change */
const seenAt = (P, it, t, X, cut) => { let u = t, nx = false; if (cut) { if (cut.before) { if (it.end >= cut.T - 0.1 && t > it.end - 2e-3) { u = it.end - 2e-3; nx = true; } } else if (it.start <= cut.T + 0.05 && t < it.start + 2e-3) u = it.start + 2e-3; } if (it.hidden || it.type === 'group' || it.type === 'nul' || it.type === 'fx' || it.type === 'adj' || it.type === 'legacy' || u < it.start - 1e-6 || u >= it.end - 1e-6) return null; if (it.parent) { const p = P.items.find((q) => q.id === it.parent); if (p && (p.hidden || u < p.start - 1e-6 || u > p.end + 1e-6)) return null; } if (it.on) { const o = P.items.find((q) => q.id === it.on.id); if (!o || o.hidden || !isReal(o) || u < o.start - 1e-6 || u >= o.end - 1e-6) return null; } return { it, t: u, nx }; };
/** a Real 3D scene: the backdrop, then everything with depth seen by one camera, then what is on the glass. Glass items that lie under all of it stay under it */
function realScene(g, P, i, t, X, S, cut, one, cam0) {
  const s = P.scenes[i], cam = cam0 || shotCam(P, i, t, X.k, g.canvas.width, g.canvas.height), F = P.size[0] * 1.3889, c = rigAt(P, s, t - X.st[i]).c; cam.blurAt = X.thumb ? null : (z) => { let b = c.blur + s.dof * Math.abs(z / F - 1) * 3; if (c.k && s.cam.dof) { const zm = cam.zm; b += (c.k.fa ?? 1) * Math.min(80, 24 * zm * zm * (2.8 / Math.max(0.7, c.k.fstop)) * Math.abs(1 / Math.max(0.05, 1 + c.k.focus - (s.cam.ff ? 0 : cam.p[2] / F)) - 1 / Math.max(0.05, z / F))); } return b; }; const deepOne = (x) => (x.space === 'world' || (x.who && (videoOf(P, x) || {}).space === 'world')) && x.type !== 'light', n = S.findIndex((x) => deepOne(x) && !x.plate), under = S.filter((x, k) => k < n && !deepOne(x)), back = S.filter((x) => x.plate && backdrop(P, x)), deep = S.filter((x) => deepOne(x) && !back.includes(x)), over = S.filter((x) => !deepOne(x) && !under.includes(x));
  for (const it of back) { const q = seenAt(P, it, t, X, cut); if (!q) continue; g.setTransform(X.k, 0, 0, X.k, X.ox || 0, X.oy || 0); drawItem(g, P, it, q.t, q.nx ? { ...X, nx: true } : X); } inOrder(g, P, under, t, X, cut, one);
  const L = deep.map((it) => seenAt(P, it, t, X, cut)).filter(Boolean); realInOrder(g, P, L, X, cam); inOrder(g, P, over, t, X, cut, one); return true;
}
export const TRANS = D.TRANS;
const DV = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** the stretch of time a scene change takes */
export const spanOf = (o, T) => (o.type === 'zoomarea' ? [T - o.dur, T] : [T - o.dur / 2, T + o.dur / 2]);
function frame1(g, P, t, X) {
  const n = P.scenes.length, i = sceneAt(P, t), st = X.st, W = g.canvas.width, H = g.canvas.height, base = () => { g.setTransform(X.k, 0, 0, X.k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }; let A = -1, p = 0;
  for (const j of [i - 1, i]) { if (j < 0 || j >= n - 1) continue; const o = P.scenes[j].out; if (o.type === 'cut' || !TRANS[o.type]) continue; const [a, b] = spanOf(o, st[j + 1]); if (t >= a && t < b) { A = j; p = clamp((t - a) / (b - a), 0, 1); } }
  P = forScene(P, i, X); X.main = g.canvas; { let a = t - 1e-6, b = t + 1e-6; if (A >= 0) [a, b] = spanOf(P.scenes[A].out, st[A + 1]); X.last = lastOnes(P, a, b); }
  if (A < 0) scenePic(g, P, i, t, X, () => true);
  else {
    const o = P.scenes[A].out, T = st[A + 1], spans = (x) => x.start < T - 0.02 && x.end > T + 0.02, long = (x) => { if (!spans(x)) return null; const r = clock.any && runOf(P, x); return r ? r.id : x.plate ? x.id : null; }, { top: hi9, low: lo9 } = places(P, A, T, X, spans, long, o.type === 'zoomarea'), over = (x) => { const k = long(x); return k ? hi9.has(k) : spans(x) || (o.type === 'object' && (x.id === o.el || x.id === o.el2)); }, side = (c, j, tt, up) => scenePic(c.getContext('2d'), P, j, tt, up > 1 ? { ...X, k: X.k * up } : X, (x) => { const k = long(x); if (k) return !hi9.has(k) && !lo9.has(k); return !over(x) && (j === A ? homeOf(P, x) <= A : homeOf(P, x) > A); }, { T, before: j === A });
    if (o.type === 'zoomarea') intoArea(g, P, A, t, p, o, X, side);
    else { setEnv({ t }); X.pics = (c, j, tt) => side(c, j, tt); const go = (q) => { D.transition(q, A, p, t); setEnv({ w: W, h: H }); }; if (!lo9.size) go(g); else still9(g, P, i, t, X, go, (x) => lo9.has(long(x)), [P.scenes[A].bg, P.scenes[A + 1].bg], p); }
    overCut(g, P, P.items.filter((x) => !x.caps && !x.ins && x.type !== 'fx' && x.type !== 'adj' && over(x)), t, X, (c, L) => inOrder(c, P, stackOf(P, L, t, X), t, X, null, (x) => { c.setTransform(X.k, 0, 0, X.k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; drawItem(c, P, x, t, X); }));
  }
  const top = topLayer(P, t), free = (e) => P.items.findIndex((q) => q.id === e.id) > top; for (const x of X.last) if (t >= x.start - 1e-6 && t < x.end + 1e-6) overlay(g, P, x, t, X); const C = P.items.filter((x) => x.caps && !x.hidden && (top < 0 || A >= 0 || free(x))); if (top >= 0 && A >= 0) overCut(g, P, C, t, X, (c, L) => { for (const x of L) { c.setTransform(X.k, 0, 0, X.k, 0, 0); drawItem(c, P, x, t, X); } }); else for (const x of C) { base(); drawItem(g, P, x, t, X); } g.setTransform(1, 0, 0, 1, 0, 0);
}
/** what goes on through a change of scene, and has its own place in both: over everything in both, under everything in both, or somewhere between */
function places(P, A, T, X, spans, long, no) {
  const none = { top: new Set(), low: new Set() }; if (!P.items.some((x) => long(x))) return none; const was = clock.side, R = [A, A + 1].map((j, n) => { clock.side = j; const Q = forScene(P, j, X), u = n ? T + 2e-3 : T - 2e-3, now = (x) => !x.hidden && u >= x.start && u < x.end, S = sceneStack(Q, j, u, X, () => true).filter((x) => now(x) && !['group', 'nul'].includes(x.type)), run = (L) => { const o = new Set(); let k = 0; for (; k < L.length; k++) { const q = long(L[k]); if (q) o.add(q); else if (!spans(L[k])) break; } for (; k < L.length; k++) o.delete(long(L[k])); return o; }; return { hi: run([...S].reverse()), lo: run(S), adj: Q.items.some((x) => x.type === 'adj' && now(x)) }; }); clock.side = was;
  const top = new Set([...R[0].hi].filter((k) => R[1].hi.has(k))), low = new Set(no || R[0].adj || R[1].adj ? [] : [...R[0].lo].filter((k) => R[1].lo.has(k) && !top.has(k))); return { top, low };
}
/** the scenes change in front of something that stands still: the change is drawn once on black and once on white, and where the two differ the thing behind shows */
function still9(g, P, i, t, X, go, own, bg, p) {
  const W = g.canvas.width, H = g.canvas.height, a = tmp('sta', W, H), b = tmp('stb', W, H), c = tmp('stc', W, H), qa = a.getContext('2d'), qb = b.getContext('2d'), qc = c.getContext('2d'); X.paper = '#000000'; go(qa); X.paper = '#ffffff'; go(qb); delete X.paper; for (const q of [qa, qb, qc]) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; } qb.globalCompositeOperation = 'difference'; qb.drawImage(a, 0, 0); qb.globalCompositeOperation = 'source-over';
  qc.fillStyle = bg[0] || '#000'; qc.fillRect(0, 0, W, H); qc.globalAlpha = p; qc.fillStyle = bg[1] || '#000'; qc.fillRect(0, 0, W, H); qc.globalAlpha = 1; const Q = forScene(P, i, X); inOrder(qc, Q, stackOf(Q, Q.items.filter((x) => own(x) && !x.caps && !x.ins && x.type !== 'fx' && x.type !== 'adj'), t, X), t, X, null, (x) => { qc.setTransform(X.k, 0, 0, X.k, 0, 0); qc.globalAlpha = 1; qc.globalCompositeOperation = 'source-over'; drawItem(qc, Q, x, t, X); });
  qc.setTransform(1, 0, 0, 1, 0, 0); qc.globalAlpha = 1; qc.globalCompositeOperation = 'multiply'; qc.drawImage(b, 0, 0); qc.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over';
}
/** the camera flies into one part of the scene, which becomes the next one */
function intoArea(g, P, A, t, p, o, X, side) {
  const [w, h] = P.size, W = g.canvas.width, H = g.canvas.height, ar = o.area || { x: 0.35, y: 0.35, w: 0.3, h: 0.3 }, m = Math.max(1.0001, 1 / ar.w), F = [(m * (ar.x + ar.w / 2) * w - w / 2) / (m - 1), (m * (ar.y + ar.h / 2) * h - h / 2) / (m - 1)], s = Math.pow(m, ease(o.ease || 'inout', p, o.str ?? 0.5)), up = X.draft ? 1 : Math.min(s, Math.max(1, Math.min(3, 4096 / Math.max(W, H)))), c = tmp('area', Math.round(W * up), Math.round(H * up));
  const big = c.width / W; if (big > 1) setEnv({ k: X.k * big, w: c.width, h: c.height }); try { side(c, A, t, big); } finally { if (big > 1) setEnv({ k: X.k, w: W, h: H }); } g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const bl = o.mblur ? Math.min(14, Math.abs(Math.log(m)) * 7) * Math.sin(Math.PI * p) * X.k : 0; g.imageSmoothingQuality = 'high'; g.drawImage(bl > 0.6 ? soften(c, bl * up, 't') : c, F[0] * X.k * (1 - s), F[1] * X.k * (1 - s), W * s, H * s);
}
let NOW = null;
wire({ geom: (P, it, t, media, st) => geom(P, it, t, media, st), half: (P, it, media) => half(P, it, media), home: (P, it) => homeOf(P, it), inout: (it, t) => { const o = inout(it, t); return { ...o, wipe: o.wipe }; }, drawItem, body, camera: (P, s, u) => cameraAt(P, s, u), op: (it, t) => valueAt(it.k.op, t, it.a.op ?? 1), scenePic: (c, j, tt) => NOW.pics(c, j, tt), cut: (it, a, c) => cut(it, a, c) });
const chop = (P, t) => { const s = P.scenes[sceneAt(P, t)]; return s.choppy ? Math.floor(t * s.choppy + 1e-6) / s.choppy : t; }, mapsAt = (P, t) => P.items.filter((i) => i.type === 'map' && !i.hidden && t >= i.start - 1 && t < i.end + 1);
/** everything that has to be loaded or worked out before a frame is final */
function asksFire(P, t) { for (const i of P.items) { if (i.hidden || t < i.start - 0.1 || t >= i.end) continue; if (i.fx9) askFire(i.fx9.k, t - (i.clk ? i.clk[0] : i.start) - (i.fx9.at || 0), i.fx9); const F = i.fire; if (!F || !i.geo) continue; const s = i.clk ? i.clk[0] : i.start, go = goesFrom(i); if (F.trail || F.dust) askFire('trail', 1); if (F.smoke) askFire('smoke', t - s + 3, { seed: 1 }); if (F.burn) askFire('fire', t - s + 1, { seed: 2 }); if (F.gun) askFire('gun', 1); if (F.boom) askFire('blast', t - (go ? go[1] : s)); } }
export async function settle(P, t, media) { P = narrow(P, t); if (P.items.some((i) => i.fx9 || i.fire)) await allOpen(() => asksFire(P, t)); setEnv({ P, t, st: starts(P), final: true, draft: false, playing: false }); await Promise.all([P.scenes.some((s) => s.real) && !window.DC3D ? import('../pack/model.js').then((m) => m.load3D()).catch(() => null) : null, P.items.some((i) => i.type === 'map' && t >= i.start - 2 && t < i.end + 2) ? geo().then(() => settleMaps(mapsAt(P, t), chop(P, t)), () => null) : null, fullModels(P.items.filter((i) => i.m3 && !i.hidden && t >= i.start - 0.6 && t < i.end + 0.6).map((i) => media.get(i.media))), chartReady(P.items.filter((i) => i.type === 'chart' && !i.hidden && t >= i.start - 0.6 && t < i.end + 0.6)), media.seek(P, t), D.seekClips(t), readyPages(t), D.ready()]); }

/** draw time t into ctx (canvas size sets the detail). opt: media, final (export), draft (fast) */
const marked = [];
/** what was only marked in the last picture: [{ it, n: names of its effects }] */
export const marksNow = () => marked;
export function render(g, P, t, opt) { setSize(P.size); const was = freeOff, c9 = [clock.t, clock.side, clock.any]; clock.t = t; clock.side = null; clock.any = P.items.some((x) => x.run); freeOff = !!(opt.final || opt.thumb); try { return render0(g, P, t, opt); } finally { freeOff = was; [clock.t, clock.side, clock.any] = c9; } }
function render0(g, P, t, opt) { files = opt.media; if (!opt.final) lightModels(); const st = starts(P), s = P.scenes[sceneAt(P, t)]; if (s.choppy) t = Math.floor(t * s.choppy + 1e-6) / s.choppy; t = clamp(t, 0, Math.max(0, st.total - 1e-4)); const whole0 = P; P = moment(P, t, opt.media, { fast: !opt.final && !!opt.lite }); const X = (NOW = { whole: whole0, fast: !!(opt.playing || opt.draft), thumb: !!opt.thumb, media: opt.media, final: !!opt.final, draft: !!opt.draft, /* motion blur: 2 full, 1 light while it plays, 0 off */ mbl: opt.thumb ? 0 : opt.mbl ?? (opt.draft ? 0 : 2), dim: opt.dim || null, peek: opt.peek || null, k: g.canvas.width / P.size[0], st, /* heavy effects are only marked: see lite.js */ lite: opt.final ? 0 : +opt.lite || 0, marks: (marked.length = 0, marked) }); opt.media.P = whole0; opt.media.pass = (opt.media.pass || 0) + 1; opt.media.still = !!opt.final; setEnv({ P, st, X, k: X.k, w: g.canvas.width, h: g.canvas.height, t, final: X.final, draft: X.draft, lite: X.lite, playing: !!opt.playing, fb: g.canvas, edit: opt.edit || null }); g.canvas.width && g.setTransform(1, 0, 0, 1, 0, 0);
  const on = s.blur === 'on' || (s.blur !== 'off' && P.camBlur), go = on && X.mbl ? sway(P, t, X) : null, mv = go ? go.mv : 0; g.imageSmoothingQuality = 'high'; let n = mv < 3 ? 1 : Math.round(clamp(mv / (opt.final ? 2.5 : 7), 3, opt.final ? 16 : 6)); if (n > 1 && X.mbl === 1) { const w = alike(go); if (w) { frame1(g, P, t, X); const m = Math.max(2, Math.min(4, Math.ceil(Math.log2((mv * X.k) / 4)))), k = X.k, r = pull('mbf', g.canvas, [w.p[0] * k, w.p[1] * k], [w.q[0] * k, w.q[1] * k], w.r, w.lg, m, Math.abs(w.r) + Math.abs(w.lg) > 2e-4); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(r, 0, 0); return; } n = Math.min(n, 4, Math.floor(16 / Math.max(0.5, took))); }
  if (n < 3) { const t0 = performance.now(); frame1(g, P, t, X); took = took * 0.8 + (performance.now() - t0) * 0.2; return; }
  if (opt.final) { const w = alike(go, Infinity), k = X.k, parts = w ? Math.round(clamp(Math.ceil((w.off * k) / 2), 1, 16)) : 16; if (parts < n) { finalBlur(g, P, t, X, parts, st); return; } }
  X.cam = true; const c = tmp('mb', g.canvas.width, g.canvas.height), q = c.getContext('2d'), t0 = performance.now(); for (let i = 0; i < n; i++) { frame1(q, P, clamp(t + (((i + 0.5) / n - 0.5) * P.shutter) / P.fps, 0, st.total - 1e-4), X); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 / (i + 1); g.drawImage(c, 0, 0); } g.globalAlpha = 1; took = took * 0.8 + ((performance.now() - t0) / n) * 0.2; }
/** what the copies need to know about the thing they are made of */
const helpX = (P, t, media) => ({ half: (it) => half(P, it, media), video: (it) => { const a = media.get(it.media); return !!a && a.kind === 'video'; }, along: (id, u) => { const o = id && P.items.find((q) => q.id === id), L = o && lineOf(P, o, clamp(u, o.start, o.end - 1e-3)); return L ? (q) => { const p = along(L, clamp(q, 0, 1)); return p && { x: p.x, y: p.y, a: p.a / R }; } : null; } });
/** the project as it is drawn at time t: only what is there then, with its settings of that moment, and every copy as an item of its own */
export function moment(P, t, media, o = {}) { const was = files; files = media; const N = onMaps(atAll(narrow(P, t), t), t); try { return expand(N, t, helpX(N, t, media), o); } finally { files = was || media; } }
/** masks drawn on a map go along with the map: zoomed, moved, tilted and turned, they keep to the same streets */
function onMaps(P, t) {
  let any = false; const L = P.items.map((x) => { const C = cutOf(x); if (!C || (!C.geo && !(C.mv && C.mv.length))) return x; const m = C.geo && x.fo && x.fo.id ? P.items.find((q) => q.id === x.fo.id && q.type === 'map' && q.map) : null; if (!m && !(C.mv && C.mv.length)) return x;
    try { const T9 = m && clamp(t, m.start, m.end - 1e-3), cs = C.mv && C.mv.length ? csOf(rowsAt(x, clamp(t, x.start, x.end), m && ((g) => rowsBack(m, T9, g)))) : maskFromGeo(m, T9, C.geo), b = [1e9, 1e9, -1e9, -1e9]; for (const c of cs) for (let i = 0; i < c.length; i += 2) { b[0] = Math.min(b[0], c[i]); b[1] = Math.min(b[1], c[i + 1]); b[2] = Math.max(b[2], c[i]); b[3] = Math.max(b[3], c[i + 1]); } const D = { ...C, cs, b: b[2] > b[0] ? b : C.b }; any = true; return x.cut ? { ...x, cut: D } : { ...x, ar: D }; } catch { return x; } }); return any ? { ...P, items: L } : P;
}
/** the outline of a mask as it is at this moment: on a map it goes along with the map */
export const nowOf9 = (P, it, t) => { const C = cutOf(it); if (!C || (!C.geo && !(C.mv && C.mv.length))) return C; const x = onMaps({ ...P, items: [it, ...P.items.filter((q) => it.fo && q.id === it.fo.id).map((q) => at(q, clamp(t, q.start, q.end)))] }, t).items[0]; return cutOf(x); };
/** points with handles, kept as places on the Earth → where they are in the map's own frame now */
export function rowsBack(m, T, g) { return g.map((r) => { const q = maskFromGeo(m, T, [r.flatMap((v) => v)])[0], o = []; for (let i = 0; i < q.length; i += 6) o.push([q[i], q[i + 1], q[i + 2] - q[i], q[i + 3] - q[i + 1], q[i + 4] - q[i], q[i + 5] - q[i + 1]]); return o; }); }
let took = 4; /* how long one frame takes here, to see whether there is time for blur while it plays */
/** the whole picture moves nearly as one sheet: how. Then it can be pulled along at once, which is quick enough while it plays */
function alike(go, tol = 0.4) { const L = go.L, n = L.length; if (!n) return null; const mean = (i) => L.reduce((a, v) => a + v[i], 0) / n, p = [mean(0), mean(1)], q = [mean(2), mean(3)]; let re = 0, im = 0, d = 0; for (const v of L) { const x = v[0] - p[0], y = v[1] - p[1], u = v[2] - q[0], w = v[3] - q[1]; re += x * u + y * w; im += x * w - y * u; d += x * x + y * y; } re /= d || 1; im /= d || 1; let off = 0; for (const v of L) { const x = v[0] - p[0], y = v[1] - p[1]; off = Math.max(off, Math.hypot(q[0] + re * x - im * y - v[2], q[1] + im * x + re * y - v[3])); } return off > go.mv * tol ? null : { p, q, off, r: Math.atan2(im, re), lg: Math.log(Math.hypot(re, im) || 1) }; }
/** how far the picture slides while the shutter is open, because the camera moves */
function sway(P, t, X, h = P.shutter / P.fps / 2) {
  const i = sceneAt(P, t), s = P.scenes[i], u = t - X.st[i], [w, H] = P.size, L = []; let mv = 0;
  if (s.real && ready3()) { const F = w * 1.3889, a = shotCam(P, i, X.st[i] + u - h, 1, w, H), b = shotCam(P, i, X.st[i] + u + h, 1, w, H); for (const z of [0.45, 1]) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { const q = [(x - 0.5) * w * z, (y - 0.5) * H * z], p = [0, 1, 2].map((n) => a.p[n] + (a.r[n] * q[0] + a.d[n] * q[1]) / a.zm + a.w[n] * F * z), A = project(a, p), B = project(b, p); if (B[2] > F * 0.05) { L.push([A[0], A[1], B[0], B[1]]); mv = Math.max(mv, Math.hypot(A[0] - B[0], A[1] - B[1])); } } return { mv: Math.min(mv, w * 0.4), L }; }
  const a = cameraAt(P, s, u - h), b = cameraAt(P, s, u + h), q = (c, x, y) => { let X0 = (x - c.cx * w) * c.s + w / 2, Y0 = (y - c.cy * H) * c.s + H / 2; if (c.M) return [c.M[0] * X0 + c.M[2] * Y0 + c.M[4], c.M[1] * X0 + c.M[3] * Y0 + c.M[5]]; return [X0, Y0]; }; for (const [x, y] of [[0, 0], [w, 0], [0, H], [w, H], [w / 2, H / 2]]) { const p = q(a, x, y), r = q(b, x, y); L.push([...p, ...r]); mv = Math.max(mv, Math.hypot(p[0] - r[0], p[1] - r[1])); } return { mv, L };
}

/**
 * camera motion blur of the finished video, quicker: the picture is drawn a few times (once when the whole picture moves as one sheet)
 * and each drawing is pulled along the short way the camera goes while it is shown. The same look as drawing it up to 16 times, in a fraction of the time.
 * Where near and far things slide by different amounts, more drawings are made, so each pulled piece stays within a pixel or two
 */
function finalBlur(g, P, t, X, parts, st) {
  X.cam = true; const W = g.canvas.width, H = g.canvas.height, k = X.k, span = P.shutter / P.fps, c = tmp('mb', W, H), q = c.getContext('2d'), t0 = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < parts; i++) {
    const ti = clamp(t + ((i + 0.5) / parts - 0.5) * span, 0, st.total - 1e-4); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); frame1(q, P, ti, X);
    const go = sway(P, ti, X, span / parts / 2), w = go && go.mv * k > 1.5 ? alike(go, Infinity) : null; let pic = c;
    if (w) { const m = Math.max(1, Math.min(7, Math.ceil(Math.log2((go.mv * k) / 1.4)))), r = pull('mbx', c, [w.p[0] * k, w.p[1] * k], [w.q[0] * k, w.q[1] * k], w.r, w.lg, m, Math.abs(w.r) + Math.abs(w.lg) > 2e-4), e = tmp('mbe', W, H), z = e.getContext('2d'); /* the edges, where the pulled copies leave a gap, keep the sharp picture */ z.drawImage(c, 0, 0); z.drawImage(r, 0, 0); pic = e; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 / (i + 1); g.drawImage(pic, 0, 0);
  }
  g.globalAlpha = 1; took = took * 0.8 + ((performance.now() - t0) / parts) * 0.2;
}
/** the same moment without the edges of the frame, for the work area: the frame's corner sits at ox, oy and is k times its size */
export function renderAround(g, P, t, opt, ox, oy, k) { setSize(P.size); const whole0 = P; P = moment(P, t, opt.media, { fast: !!opt.lite }); const st = starts(P), i = sceneAt(P, t), X = { whole: whole0, media: opt.media, final: false, draft: true, dim: opt.dim || null, k, st, lite: +opt.lite || 0, marks: [] }; NOW = X; P = forScene(P, i, X); opt.media.P = whole0; setEnv({ P, st, X, k, w: g.canvas.width, h: g.canvas.height, t, final: false, draft: true, lite: X.lite, playing: false, fb: g.canvas }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.imageSmoothingQuality = 'medium'; X.ox = ox; X.oy = oy; const S = sceneStack(P, i, t, X, () => true, null), one = (it) => { if (t < it.start - 1e-6 || t >= it.end) return; g.setTransform(k, 0, 0, k, ox, oy); drawItem(g, P, it, t, X); }; if (P.scenes[i].real && want3()) { realScene(g, P, i, t, X, S, null, one, shotCam(P, i, t, k, g.canvas.width, g.canvas.height, ox, oy)); g.setTransform(1, 0, 0, 1, 0, 0); return; } inOrder(g, P, S, t, X, null, one); P.items.filter((x) => x.caps).forEach(one); g.setTransform(1, 0, 0, 1, 0, 0); }

const within = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i][1] > y !== L[j][1] > y && x < ((L[j][0] - L[i][0]) * (y - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const flatHit = (q) => q.space !== 'world' || q.type === 'light' || q.type === 'nul';
/** which item is under a point (project pixels)? front first; again=skip past the given id */
export function hit(P, t, x, y, media, after) { const P0 = P; P = moment(P, t, media, { fast: true }); const st = starts(P), i = sceneAt(P, t); P = forScene(P, i, { whole: P0 }); const L = [...sceneStack(P, i, t, { media, st, k: 1 }, (q) => q.type !== 'group', null), ...P.items.filter((q) => q.caps)].flatMap((q) => (q.hold ? [q, ...P.items.filter((k) => k.ins && k.parent === q.id)] : [q])).filter((q) => q._s == null && (q.type !== 'part' || q.pt.from === 'point') && !q.hidden && !q.locked && !q.who && !q.on && t >= q.start && t < q.end && (!q.caps || capAt(q, t))).reverse(), H = L.filter((q) => { const G = geom(P, q, t, media, st), r = -G.rot * R, dx = x - G.X, dy = y - G.Y, X = dx * Math.cos(r) - dy * Math.sin(r), Y = dx * Math.sin(r) + dy * Math.cos(r); return G.op > 0.02 && Math.abs(X) <= G.hw * G.sc + 6 && Math.abs(Y) <= G.hh * G.sc + 6; }); if (P.scenes[i].real && ready3()) { const cam = shotCam(P, i, t, 1, ...P.size), far = (q) => { if (flatHit(q)) return -1; if (isReal(q)) { const o = touch3(P, q, t, media, cam, x, y); return o ? o.dist : null; } return project(cam, placeOf(P, q, t, media, cam).at)[2]; }, D = H.map((q) => [q, far(q)]).filter((q) => q[1] != null), firstW = P.items.findIndex((q) => q.space === 'world' && !q.plate), under = (q) => q.space !== 'world' && P.items.indexOf(q) < firstW; /* a press on something written on an object means the object */ for (const q of P.items) { if (!q.on || q.hidden || t < q.start || t >= q.end || homeOf(P, q) !== i) continue; const o = P.items.find((z) => z.id === q.on.id); if (!o || o.locked || o.hidden || D.some((z) => z[0] === o)) continue; const c = quadOn(P, q, t, media, cam); if (c && c.every((z) => z[2] > 1) && within(c, x, y)) D.push([o, c[0][2]]); }
    D.sort((a, b) => (under(a[0]) ? 1e9 : a[1]) - (under(b[0]) ? 1e9 : b[1])); H.splice(0, H.length, ...D.map((q) => q[0])); } const own = [...new Set(H.map((q) => q._b || q.id))].map((id) => P0.items.find((q) => q.id === id)).filter(Boolean); if (!own.length) return null; const n = after ? own.findIndex((q) => q.id === after) : -1; return own[(n + 1) % own.length]; }
