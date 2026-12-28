// The overlays in the Add tab: in groups, each one shown moving over a coloured card.
import { A } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import * as K from './make.js';
import { moving, film } from './motion.js';
import { own, card } from './cards.js';
import { templateScene, likes, tlook, TEMPLATES } from './templates.js';
import { LIGHTS, mkLt } from '../render/light.js';
import { geo, geoNow } from '../render/map.js';
const preset = (id) => { const x = D.FXP.find((q) => q[0] === id); return [x[1], () => K.preset(id), x[2], x[3], 'p-' + id]; }, plain = (k) => [D.OVN[k], () => K.atmosphere(k), k, {}], clip = (k) => [D.CLIPS[k][0], () => K.footage(k), 'clip', { clip: k }, 'c-' + k];
/** [name of the group, [[name, add it, kind, settings], …]] */
export const overlays = () => [['Weather and light', ['rain', 'leak', 'vignette'].map(plain)], ['Old film', [...['grain', 'dust', 'scratch', 'flicker'].map(plain), preset('fgrain')]], ['TV and VHS', ['scan', 'vhs'].map(plain)], ['Paper and textures', [plain('paper'), ...D.FXP.filter((x) => x[2] === 'texture' && x[0] !== 'fgrain' && x[0] !== 'paper').map((x) => preset(x[0]))]], ['Lines', ['lines', 'grid'].map(plain)], ['Real footage', Object.keys(D.CLIPS).map(clip)]];
/** the card under them */
const under = (k = 'a') => own.get('cd:' + k).el;
const strips = new Map(), strip = (k) => { let i = strips.get(k); if (!i) { i = new Image(); i.src = `assets/ov/${k}.webp`; strips.set(k, i); } return i; };
const STILL = new Set(['vignette']), CDS = { dust: 'p', paper: 'p', texture: 'p', rain: 'n', scratch: 'n', vhs: 'n', leak: 'n', clip: 'n' };
/** one overlay as a small moving picture. A little stronger than it starts, so that it can be seen in this size */
export const airPic = (kind, o, id) => film('over:' + (id || kind), () => air1(kind, o));
function air1(kind, o) {
  const foot = kind === 'clip' && strip(o.clip), cd = CDS[kind] || 'a', twice = kind === 'texture' && cd === 'p', e = moving((g, t) => {
    const b = under(cd); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (foot) { g.drawImage(b, 0, 0, 168, 104); if (foot.complete && foot.naturalWidth) { g.globalCompositeOperation = 'screen'; for (let i = o.clip.startsWith('vhs') ? 3 : 1; i > 0; i--) g.drawImage(foot, (Math.floor(t * 4) % 12) * 176, 4, 176, 109, 0, 0, 168, 104); g.globalCompositeOperation = 'source-over'; return; } return false; }
    own.pics['ov:bg'] = b; const P = M.mkProject({ size: [400, 248] }), ov = D.cleanOv({ kind, amt: 1, fin: 0, fout: 0, ...structuredClone(o), ...(kind === 'dust' ? { n: 140, size: 0.45, hair: 9 } : {}) }); ov.amt = Math.min(2, (ov.amt || 1) * (String(o.tex).startsWith('b:') ? 2 : kind === 'texture' ? 1.25 : 1.5)); if (String(o.tex).startsWith('b:')) ov.sc = (ov.sc || 1) * 2; P.items = [M.mkItem('image', 0, 9, { media: 'ov:bg', size: 402, space: 'screen' }), M.mkItem('fx', 0, 9, { ov }), twice && M.mkItem('fx', 0, 9, { ov: { ...ov } })].filter(Boolean); own.P = P; render(g, P, 0.6 + t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P;
  }, kind === 'clip' ? 3 : 6, 0.9); e._x.cd = cd; if (STILL.has(kind) || (kind === 'texture' && !(o.boil > 0 || o.dx || o.dy))) e._x.gap = 1500; else if (kind === 'texture') e._x.gap = 240; return e;
}
/** a light over the scene, moving the way it does in the video */
export const lightView = (k) => film('light:' + k, () => light1(k));
function light1(k) {
  const d = LIGHTS[k][2], P = M.mkProject({ size: [1120, 694] }), full = d.full; P.items = [M.mkItem('image', 0, 9, { media: 'ov:bg', size: 1124, space: 'screen' }), k !== 'torch' && k !== 'room' && k !== 'tint' && M.mkItem('shape', 0, 9, { shape: 'rect', size: 1200, color: '#0b1017', sh: D.mkSh('rect', { asp: 1 }), space: 'screen', a: { op: 0.45 } }), M.mkItem('light', 0, 4, { lt: { ...mkLt(k), ...(full ? { asp: 0.62 } : {}) }, size: full ? 1120 : d.size * 0.72, space: 'screen' })].filter(Boolean);
  return moving((g, t) => { own.pics['ov:bg'] = under(); own.P = P; render(g, P, t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; }, k === 'flash' ? 1.6 : 4, { sweep: 0.85, bolt: 0.72, flash: 0.1, police: 1.85, neon: 2, rays: 1.2, leak: 1.5, tint: 2 }[k] ?? 1);
}
/* ---- templates: the template itself with a few sample pictures in its empty places ---- */
const sample = () => { for (const [k, c] of [['tp:a', 'c'], ['tp:b', 'a'], ['tp:c', 'b']]) if (!own.pics[k]) own.pics[k] = card(c, 520, 322); };
const crop = (k, asp) => { const id = k + asp, s = own.pics[k]; if (own.pics[id] || !s) return own.pics[id] ? id : k; const c = document.createElement('canvas'), w = Math.min(s.width, s.height / asp); c.height = s.height; c.width = Math.round(w); own.pics[id] = card({ 'tp:a': 'c', 'tp:b': 'a', 'tp:c': 'b' }[k], c.width, c.height); return id; };
export const templateView = (k) => film(`tpl-${tlook().k}:${k}`, () => tpl1(k));
function tpl1(k) {
  sample(); const W = 1120, H = 694, d = Math.min(8, likes(k)); let R = null, P = null, holes = []; const make = () => { R = templateScene(k, d, W, H); P = M.mkProject({ size: [W, H], scenes: [M.mkScene({ dur: d, bg: '#1b1d21', ...R.scene })] }); if (R.keep) P.items = [M.mkItem('image', 0, d, { slot: 'Backdrop', plate: true, size: 1.1 })]; P.items.push(...R.items); holes = P.items.filter((x) => x.type === 'image' && !x.media); };
  const e = moving((g, t) => { if (!P) { if (k === 'map' || k === 'route') geo(); make(); } if (own.pics['tp:a'] && own.pics['tp:b']) holes.forEach((x, i) => { if (x.media && own.pics[x.media]) return; const n = x.plate ? 'tp:a' : i % 2 ? 'tp:b' : 'tp:c'; x.media = x.asp && !x.plate ? crop(n, x.asp) : n; }); own.P = P; render(g, P, Math.min(d - 0.05, t), { media: own, draft: true, thumb: true, mbl: 0 }); A.media.P = A.P; return !!(own.pics['tp:a'] && own.pics['tp:b'] && own.pics['tp:c']) && (k !== 'map' && k !== 'route' || !!geoNow()); }, d + 0.4, d * 0.6); e._x.own = true; return e;
}

/** every film of this file, by name */
export const airFilms = () => [...overlays().flatMap(([, L]) => L.map(([, , k, o, id]) => ['over:' + (id || k), () => air1(k, o)])), ...Object.keys(LIGHTS).map((k) => ['light:' + k, () => light1(k)])];
export const tplFilms = () => Object.keys(TEMPLATES).map((k) => [`tpl-${tlook().k}:${k}`, () => tpl1(k)]);
