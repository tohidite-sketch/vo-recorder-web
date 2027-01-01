// Lights and templates in the Add tab, each one shown moving over a coloured card.
import { A } from './state.js';
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { render } from '../render/frame.js';
import { moving, film } from './motion.js';
import { own, card } from './cards.js';
import { templateScene, likes, tlook, TEMPLATES } from './templates.js';
import { LIGHTS, mkLt } from '../render/light.js';
import { geo, geoNow } from '../render/map.js';
/** the card under them */
const under = (k = 'a') => own.get('cd:' + k).el;
/** a light over the scene, moving the way it does in the video */
export const lightView = (k) => film('light:' + k, () => light1(k));
function light1(k) {
  const d = LIGHTS[k][2], P = M.mkProject({ size: [1120, 694] }), full = d.full; P.items = [M.mkItem('image', 0, 9, { media: 'ov:bg', size: 1124, space: 'screen' }), k !== 'torch' && k !== 'room' && k !== 'tint' && M.mkItem('shape', 0, 9, { shape: 'rect', size: 1200, color: '#0b1017', sh: D.mkSh('rect', { asp: 1 }), space: 'screen', a: { op: 0.45 } }), M.mkItem('light', 0, 4, { lt: { ...mkLt(k), ...(full ? { asp: 0.62 } : {}) }, size: full ? 1120 : d.size * 0.72, space: 'screen' })].filter(Boolean);
  return moving((g, t) => { own.pics['ov:bg'] = under(); own.P = P; render(g, P, t, { media: own, draft: false, thumb: true, mbl: 0 }); A.media.P = A.P; }, k === 'flash' ? 1.6 : 4, { sweep: 0.85, bolt: 0.72, flash: 0.1, police: 1.85, neon: 2, rays: 1.2, leak: 1.5, tint: 2 }[k] ?? 1);
}
/* ---- templates: the template itself with a few sample pictures in its empty places ---- */
const sample = () => { for (const [k, c] of [['tp:a', 'c'], ['tp:b', 'a'], ['tp:c', 'b']]) if (!own.pics[k]) own.pics[k] = card(c, 520, 322); };
const crop = (k, asp) => { const id = k + asp, s = own.pics[k]; if (own.pics[id] || !s) return own.pics[id] ? id : k; const c = document.createElement('canvas'), w = Math.min(s.width, s.height / asp); c.height = s.height; c.width = Math.round(w); own.pics[id] = card({ 'tp:a': 'c', 'tp:b': 'a', 'tp:c': 'b' }[k], c.width, c.height); return id; };
/** a picture for the home page; tall ones are drawn here, as they will look in a Short */
export const startPic = (k, tall) => (tall ? tpl1(k, true) : templateView(k));
export const templateView = (k) => film(`tpl-${tlook().k}:${k}`, () => tpl1(k));
function tpl1(k, tall) {
  sample(); const [W, H] = tall ? [1080, 1920] : [1120, 694], d = Math.min(8, likes(k)); let R = null, P = null, holes = []; const make = () => { R = templateScene(k, d, W, H); P = M.mkProject({ size: [W, H], scenes: [M.mkScene({ dur: d, bg: '#1b1d21', ...R.scene })] }); if (R.keep) P.items = [M.mkItem('image', 0, d, { slot: 'Backdrop', plate: true, size: 1.1 })]; P.items.push(...R.items); holes = P.items.filter((x) => x.type === 'image' && !x.media); };
  const e = moving((g, t) => { if (!P) { if (k === 'map' || k === 'route') geo(); make(); } if (own.pics['tp:a'] && own.pics['tp:b']) holes.forEach((x, i) => { if (x.media && own.pics[x.media]) return; const n = x.plate ? 'tp:a' : i % 2 ? 'tp:b' : 'tp:c'; x.media = x.asp && !x.plate ? crop(n, x.asp) : n; }); own.P = P; render(g, P, Math.min(d - 0.05, t), { media: own, draft: true, thumb: true, mbl: 0 }); A.media.P = A.P; return !!(own.pics['tp:a'] && own.pics['tp:b'] && own.pics['tp:c']) && (k !== 'map' && k !== 'route' || !!geoNow()); }, d + 0.4, d * 0.6, ...(tall ? [117, 208] : [])); e._x.own = true; return e;
}

/** every film of this file, by name */
export const airFilms = () => [...Object.keys(LIGHTS).map((k) => ['light:' + k, () => light1(k)])];
export const tplFilms = () => Object.keys(TEMPLATES).map((k) => [`tpl-${tlook().k}:${k}`, () => tpl1(k)]);
