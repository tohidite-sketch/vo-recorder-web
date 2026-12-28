// The overlays in the Add tab: in groups, each one shown moving over the scene that is being worked on.
import { A } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import * as K from './make.js';
import { snapshotTo } from './stage.js';
import { moving } from './motion.js';
import { own } from './transview.js';
import { templateScene, likes } from './templates.js';
import { LIGHTS, mkLt } from '../render/light.js';
import { geo, geoNow } from '../render/map.js';
const preset = (id) => { const x = D.FXP.find((q) => q[0] === id); return [x[1], () => K.preset(id), x[2], x[3]]; }, plain = (k) => [D.OVN[k], () => K.atmosphere(k), k, {}], clip = (k) => [D.CLIPS[k][0], () => K.footage(k), 'clip', { clip: k }];
/** [name of the group, [[name, add it, kind, settings], …]] */
export const overlays = () => [['Weather and light', ['rain', 'leak', 'vignette'].map(plain)], ['Old film', [...['grain', 'dust', 'scratch', 'flicker'].map(plain), preset('fgrain')]], ['TV and VHS', ['scan', 'vhs'].map(plain)], ['Paper and textures', [plain('paper'), ...D.FXP.filter((x) => x[2] === 'texture' && x[0] !== 'fgrain' && x[0] !== 'paper').map((x) => preset(x[0]))]], ['Lines', ['lines', 'grid'].map(plain)], ['Real footage', Object.keys(D.CLIPS).map(clip)]];
/* ---- the picture under them ---- */
let back = null, stamp = '';
/** an evening by the water, for a scene that is still empty or nearly black */
function evening(g, w, h) { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#31506e'); s.addColorStop(0.55, '#c98d6b'); s.addColorStop(0.62, '#e8b98a'); s.addColorStop(0.63, '#2f4a5c'); s.addColorStop(1, '#1d2f3d'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe2b0'; g.beginPath(); g.arc(w * 0.68, h * 0.5, h * 0.09, 0, 7); g.fill(); g.fillStyle = '#20303c'; for (const [x, y, q] of [[0, 0.44, 0.1], [0.09, 0.36, 0.08], [0.16, 0.48, 0.13], [0.28, 0.3, 0.07], [0.34, 0.42, 0.1]]) g.fillRect(x * w, y * h, q * w, (0.64 - y) * h); g.fillStyle = '#ffffff22'; for (let i = 0; i < 9; i++) g.fillRect(w * (0.56 + ((i * 37) % 23) / 100), h * (0.66 + i * 0.035), w * 0.12, 1.5); }
export function under() {
  const k = [A.P.id, A.ver, A.t.toFixed(2)].join(); if (back && stamp === k) return back; stamp = k; const c = document.createElement('canvas'), W = 336, H = 208, g = c.getContext('2d', { alpha: false, willReadFrequently: true }); c.width = W; c.height = H;
  try { const s = snapshotTo(A.t, 420), q = Math.max(W / s.width, H / s.height); g.drawImage(s, (W - s.width * q) / 2, (H - s.height * q) / 2, s.width * q, s.height * q); const d = g.getImageData(0, 0, W, H).data; let n = 0; for (let i = 0; i < d.length; i += 64) n += d[i] + d[i + 1] + d[i + 2]; const m = n / (d.length / 64) / 3; if (m < 26) evening(g, W, H); else if (m < 115) { /* a dark scene is shown lighter here, otherwise nothing of a texture would be seen on it */ const v = Math.round(255 * (1 - 1 / Math.min(2.6, 115 / m))); g.globalCompositeOperation = 'color-dodge'; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; } } catch { evening(g, W, H); } return (back = c);
}
const strips = new Map(), strip = (k) => { let i = strips.get(k); if (!i) { i = new Image(); i.src = `assets/ov/${k}.webp`; strips.set(k, i); } return i; };
const STILL = new Set(['vignette']);
/** one overlay as a small moving picture. A little stronger than it starts, so that it can be seen in this size */
export function airPic(kind, o) {
  const film = kind === 'clip' && strip(o.clip), e = moving((g, t) => {
    const b = under(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (film) { g.drawImage(b, 0, 0, 168, 104); if (film.complete && film.naturalWidth) { g.globalCompositeOperation = 'screen'; g.drawImage(film, (Math.floor(t * 4) % 12) * 176, 4, 176, 109, 0, 0, 168, 104); g.globalCompositeOperation = 'source-over'; return; } return false; }
    own.pics['ov:bg'] = b; const P = M.mkProject({ size: [400, 248] }), ov = D.cleanOv({ kind, amt: 1, fin: 0, fout: 0, ...structuredClone(o) }); ov.amt = Math.min(2, (ov.amt || 1) * (String(o.tex).startsWith('b:') ? 2 : kind === 'texture' ? 1.25 : 1.5)); if (String(o.tex).startsWith('b:')) ov.sc = (ov.sc || 1) * 2; P.items = [M.mkItem('image', 0, 9, { media: 'ov:bg', size: 402, space: 'screen' }), M.mkItem('fx', 0, 9, { ov })]; own.P = P; render(g, P, 0.6 + t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P;
  }, 6, 0.9); if (STILL.has(kind) || (kind === 'texture' && !(o.boil > 0 || o.dx || o.dy))) e._x.gap = 1500; else if (kind === 'texture') e._x.gap = 240; return e;
}
/** a light over the scene, moving the way it does in the video */
export function lightView(k) {
  const d = LIGHTS[k][2], P = M.mkProject({ size: [1120, 694] }), full = d.full; P.items = [M.mkItem('image', 0, 9, { media: 'ov:bg', size: 1124, space: 'screen' }), k !== 'torch' && k !== 'room' && k !== 'tint' && M.mkItem('shape', 0, 9, { shape: 'rect', size: 1200, color: '#0b1017', sh: D.mkSh('rect', { asp: 1 }), space: 'screen', a: { op: 0.45 } }), M.mkItem('light', 0, 4, { lt: { ...mkLt(k), ...(full ? { asp: 0.62 } : {}) }, size: full ? 1120 : d.size * 0.72, space: 'screen' })].filter(Boolean);
  return moving((g, t) => { own.pics['ov:bg'] = under(); own.P = P; render(g, P, t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; }, k === 'flash' ? 1.6 : 4, { sweep: 0.85, bolt: 0.72, flash: 0.1, police: 1.85, neon: 2, rays: 1.2, leak: 1.5, tint: 2 }[k] ?? 1);
}
/* ---- templates: the template itself with a few sample pictures in its empty places ---- */
const SAMPLE = { 'tp:a': 'assets/waterfront.webp', 'tp:b': 'assets/dabbawala.webp', 'tp:c': 'assets/marine-drive.webp' }; let asked = false;
const sample = () => { if (asked) return; asked = true; for (const [k, src] of Object.entries(SAMPLE)) { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = 520; c.height = Math.round((520 * i.naturalHeight) / i.naturalWidth); const g = c.getContext('2d'); g.fillStyle = '#6f8597'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); own.pics[k] = c; }; i.src = src; } };
const crop = (k, asp) => { const id = k + asp, s = own.pics[k]; if (own.pics[id] || !s) return own.pics[id] ? id : k; const c = document.createElement('canvas'), w = Math.min(s.width, s.height / asp); c.height = s.height; c.width = Math.round(w); c.getContext('2d').drawImage(s, (s.width - w) / 2, 0, w, s.height, 0, 0, c.width, c.height); own.pics[id] = c; return id; };
export function templateView(k, up, still) {
  sample(); const W = up ? 694 : 1120, H = up ? 1120 : 694, d = Math.min(8, likes(k)); let R = null, P = null, holes = []; const make = () => { R = templateScene(k, d, W, H); P = M.mkProject({ size: [W, H], scenes: [M.mkScene({ dur: d, bg: '#1b1d21', ...R.scene })] }); if (R.keep) P.items = [M.mkItem('image', 0, d, { slot: 'Backdrop', plate: true, size: 1.1 })]; P.items.push(...R.items); holes = P.items.filter((x) => x.type === 'image' && !x.media); };
  const e = moving((g, t) => { if (!P) { if (k === 'map' || k === 'route') geo(); make(); } if (own.pics['tp:a'] && own.pics['tp:b']) holes.forEach((x, i) => { if (x.media && own.pics[x.media]) return; const n = x.plate ? 'tp:a' : i % 2 ? 'tp:b' : 'tp:c'; x.media = x.asp && !x.plate ? crop(n, x.asp) : n; }); own.P = P; render(g, P, Math.min(d - 0.05, t), { media: own, draft: true, thumb: true, mbl: 0 }); A.media.P = A.P; return !!(own.pics['tp:a'] && own.pics['tp:b'] && own.pics['tp:c']) && (k !== 'map' && k !== 'route' || !!geoNow()); }, d + 0.4, still ?? d * 0.6); e._x.own = true; return e;
}
