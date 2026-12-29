// The one list of effects: what there is, in groups. Everything in it can go on one thing or on an effect layer.
import * as D from '../pack/draw.js';
import { HL9 } from '../render/hl9.js';
/* a recipe is a list of [effect, settings, blend, strength] */
const o = (kind, more = {}) => ['over', { ov: { kind, amt: (D.FXO[kind] || {}).amt ?? 1, fin: 0, fout: 0, ...more } }], ovp = (kind, p, amt, more = {}) => o(kind, { p: { ...p }, ...(amt != null ? { amt } : {}), ...more });
const SAND = '#cdb48c';
export const READY9 = {
  'Old and archive': {
    'Archive film': [['color', { sat: 0, con: 1.14, bri: 1.04 }], ['tint', { col: '#c4a274', a: 0.5 }], ['grain', { amt: 0.42, size: 1.6 }], ovp('scratch', { n: 6 }), o('dust'), ovp('flicker', { str: 0.28 }), ['vig', { a: 0.7, s: 0.4 }]],
    'Old film': [['color', { sat: 0.35, sep: 0.45, con: 1.1 }], ['grain', { amt: 0.45 }], ovp('scratch', { n: 5 }), o('dust'), ['vig', { a: 0.55 }]],
    'Old newspaper': [['duo', { c1: '#1c1916', c2: '#efe5cc', con: 1.55 }], ['halftone', { cell: 6, mode: 'ink', ink: '#15120f' }, 'multiply', 0.42], ['tex', { k: 'r:paper', sc: 1 }, 'multiply', 1], ['tex', { k: 'r:crumpled', sc: 1 }, 'multiply', 0.55]],
    'Old photo': [['ephoto', {}], ['grain', { amt: 0.25, size: 1.4 }]],
    'Printed photo': [['color', { sat: 0.6, con: 1.15 }], ['halftone', { cell: 7 }, 'source-over', 0.6], ['grain', { amt: 0.3 }]],
    'Freedom-era footage': [['color', { sat: 0, con: 1.26, bri: 1.04 }], ['tint', { col: '#b9ab8c', a: 0.28 }], ['glow', { r: 50, i: 0.5 }], ['grain', { amt: 0.55, size: 2.1 }], ovp('scratch', { n: 9, wander: 6 }), ovp('dust', { n: 120 }), ovp('flicker', { str: 0.45, fps: 14 }), ['vig', { a: 0.85, s: 0.3 }]],
    '1990s TV news': [['color', { sat: 1.3, con: 0.94, bri: 1.03 }], ['rgb', { d: 3 }], ovp('scan', { gap: 4, thick: 0.35, roll: 0.12, bar: 0.1 }, 0.34), ovp('vhs', { streaks: 1, band: 0.2, fringe: 0.5, sp: 0.18 }, 0.6), ['cctv', { cam: 'LIVE', day: '06-12-1992', clk: '18:30:00', z: 0.9 }], ['vig', { a: 0.35, s: 0.6 }]],
  },
  'Crime and scam': {
    'Security camera': [['color', { sat: 0.06, con: 1.22, bri: 0.95 }], ['tint', { col: '#8db59c', a: 0.4 }], ['grain', { amt: 0.3, size: 1.4 }], ovp('scan', { gap: 4, thick: 0.4, roll: 0.18, bar: 0.18 }, 0.4), ovp('vhs', { streaks: 2, band: 0.35, fringe: 0.1, sp: 0.22 }, 0.6), ['vig', { a: 0.75, s: 0.5 }], ['cctv', {}]],
    'Crime scene': [['color', { sat: 0.4, con: 1.28, bri: 0.78 }], ['tint', { col: '#5f86a3', a: 0.4 }], ['police', { s: 0.75, sp: 0.9 }], ['grain', { amt: 0.28 }], ['vig', { a: 0.85, s: 0.35, col: '#020409' }]],
    'Evidence photo': [['color', { sat: 0.55, con: 1.18 }], ['ephoto', { old: 0.12, cr: 0.5, bk: '#2a2d31' }], ['grain', { amt: 0.2 }]],
    'Secret file': [['color', { sat: 0, con: 1.35, bri: 1.05 }], ['tint', { col: '#d9c79b', a: 0.6 }], ['tex', { k: 'r:oldpaper', sc: 1.2 }, 'multiply', 0.9], ['halftone', { cell: 5, mode: 'ink', ink: '#1a140c' }, 'multiply', 0.22], ['coffee', { x: 0.84, y: 0.2, z: 0.6, bl: 0 }], ['vig', { a: 0.75, s: 0.45, col: '#2a1d0a' }]],
    'Phone recording': [['color', { sat: 0.95, con: 1.06, bri: 1.03 }], ['grain', { amt: 0.18 }], ['finder', {}]],
  },
  'War and disaster': {
    'War map': [['color', { sat: 0.35, sep: 0.6, con: 1.12 }], ['tint', { col: '#b48d55', a: 0.6 }], ['tex', { k: 'r:oldpaper', sc: 1.4 }, 'multiply', 0.95], ['tex', { k: 'r:crumpled', sc: 1.2 }, 'multiply', 0.6], ['vig', { a: 0.8, s: 0.45, col: '#2a1606' }]],
    'War zone': [['color', { sat: 0.45, con: 1.28, bri: 0.9 }], ['tint', { col: '#a58d68', a: 0.38 }], ['mist', { a: 0.55, h: 0.9, col: '#8b8172', go: 0.5 }, null, 0.75], ['smoke', { x: 0.82, y: 0.86, z: 1.05, col: '#5a534b' }, null, 0.9], ['grain', { amt: 0.36 }], ['vig', { a: 0.75, s: 0.38 }]],
    'After the blast': [['color', { sat: 0.6, con: 1.12, bri: 0.96 }], ['tint', { col: SAND, a: 0.45 }], ['dustup', { x: 0.5, y: 0.98, z: 1.2, sp: 0.6 }], ['mist', { a: 0.7, h: 1.1, col: SAND, go: 0.4 }, null, 0.8], ovp('dust', { n: 60, ink: 'light' }, 0.7, { blend: 'screen' }), ['vig', { a: 0.6, s: 0.45, col: '#2b1d0c' }]],
    Burning: [['color', { sat: 1.1, con: 1.15, bri: 0.86 }], ['heat', { s: 14, up: 0.6 }], ['tint', { col: '#c8622a', a: 0.28 }], ['flames', { h: 0.5 }], ['vig', { a: 0.8, s: 0.4, col: '#1a0600' }]],
    'Flood and rain': [['color', { sat: 0.65, con: 1.08, bri: 0.86 }], ['tint', { col: '#4f7488', a: 0.35 }], ['mist', { a: 0.4, h: 0.7, col: '#9fb2bd' }, null, 0.7], o('rain', { amt: 1.15 }), ['drops', { n: 0.55, bl: 0.6 }], ['vig', { a: 0.6, s: 0.45 }]],
  },
  Mood: {
    Night: [['color', { bri: 0.5, sat: 0.6, con: 1.12 }], ['tint', { col: '#36558c', a: 0.5 }], ['vig', { a: 0.8, s: 0.35, col: '#02040c' }]],
    'Dream or memory': [['memory', { s: 5, a: 0.55, z: 0.8 }], ['glow', { r: 110, i: 1.1 }], ['vig', { a: 0.75, s: 0.42, col: '#fff4dc' }]],
    Flashback: [['memory', { s: 14, a: 0.85 }], ['rgb', { d: 4 }], ['glow', { r: 80, i: 0.9 }], ['vig', { a: 0.55, s: 0.5, col: '#fff1d4' }]],
    Danger: [['color', { sat: 0.7, con: 1.2, bri: 0.92 }], ['pulse', { s: 0.75, ev: 0.95 }], ['vig', { a: 0.55, s: 0.45, col: '#150000' }]],
    Fear: [['color', { sat: 0.22, con: 1.32, bri: 0.72 }], ['tint', { col: '#4c6560', a: 0.4 }], ['mist', { a: 0.45, h: 0.6, col: '#6c7a78' }, null, 0.6], ['grain', { amt: 0.4, size: 1.6 }], ['vig', { a: 1, s: 0.16 }]],
    'Sad and grey': [['color', { sat: 0.28, con: 0.94, bri: 0.94 }], ['tint', { col: '#7f93a6', a: 0.42 }], o('rain', { amt: 0.5, spd: 0.8 }), ['vig', { a: 0.55, s: 0.45, col: '#10161c' }]],
  },
  Modern: {
    Glitch: [['rgb', { d: 10 }], ['blocks', { s: 1, on: 0.6 }], ovp('scan', { gap: 5, thick: 0.35, roll: 0.3, bar: 0.15 }, 0.3)],
    'Screen glow': [['glow', { r: 80, i: 1 }], ['rgb', { d: 3 }, 'source-over', 0.7], ovp('scan', { gap: 4, thick: 0.4, roll: 0, bar: 0 }, 0.28)],
    'Duotone poster': [['duo', { c1: '#1b1464', c2: '#ffc23d', con: 1.35 }], ['halftone', { cell: 7, mode: 'ink', ink: '#0d0a3a' }, 'multiply', 0.38]],
    'Paper cut-out': [['color', { sat: 1.05, con: 1.05 }], ['escis', {}], ['tex', { k: 'r:paper', sc: 1 }, 'multiply', 0.45]],
    'Cinema look': [['color', { sat: 0.94, con: 1.14, bri: 0.98 }], ['gradient', { c1: '#ff9d4a', c2: '#0f5f78' }, 'soft-light', 0.45], ['glow', { r: 70, i: 0.35 }], ['grain', { amt: 0.16 }], ['bars', {}], ['vig', { a: 0.45, s: 0.5 }]],
  },
  Nature: { Heat: [['heat', {}], ['tint', { col: '#e0a860', a: 0.22 }]], 'Under water': [['water', {}], ['beams', { col: '#bfeef5', s: 0.6, x: 0.35 }]] },
};
export const READY = Object.assign({}, ...Object.values(READY9));
export const TEX = { ...Object.fromEntries(Object.entries(D.RTX).map(([k, v]) => ['r:' + k, v[0]])), 'r:dust_dark': 'Dark film dust', 'r:dust_light': 'Light film dust', 'b:canvas': 'Canvas weave', 'b:newsprint': 'Newsprint', 'b:dots': 'Dot pattern', 'b:grunge': 'Grunge', 'b:dust': 'Dust' };
/** a texture as an effect; dust with light specks has to lighten, all others darken */
export const texFx = (k) => ['tex', { k }, k.startsWith('r:') && D.RTX[k.slice(2)] ? D.RTX[k.slice(2)][1] : 'multiply', 0.8];
/** effects from a recipe */
export const build = (R, rd) => R.map(([type, f, blend, amt]) => { const T = D.FXT2[type], F = { ...D.fxDefaults(type), ...(type === 'tex' ? { fix: 1 } : {}), ...structuredClone(f || {}) }; if (type === 'over') F.ov = D.cleanOv({ v: 2, ...F.ov }); return { id: D.uid('f'), type, on: true, blend: blend || T.b || 'source-over', amt: amt ?? 1, f: F, ...(rd ? { rd } : {}) }; });
/** one effect of the list: { n: name, id: of its small film, R: its recipe, show: how it looks in the small picture, cd: on which card, hl: a highlight instead } */
const fx = (k, cd, show, f) => ({ n: D.FXT2[k].n, id: 'fx:' + k, R: [[k, f || {}, null, D.FXT2[k].a]], bi: D.FXT2[k].bi, show: [[k, { ...f, ...show }, D.FXT2[k].bi]], cd }), ov = (k, n, cd, more, show) => ({ n: n || D.OVN[k], id: 'fx:o-' + (more && more.id ? more.id : k), R: [o(k, more && more.o)], show: [o(k, { ...(more && more.o), ...show })], cd }), clip = (k) => ({ n: D.CLIPS[k][0], id: 'fx:c-' + k, clip: k, R: [o('clip', { clip: k, blend: D.CLIPS[k][1], amt: k.startsWith('leak') ? 0.9 : 0.75, cspd: 1 })], cd: 'n' }), hl = (k) => ({ n: HL9[k][0], id: 'hl:' + k, hl: k });
const tex = (k) => ({ n: TEX[k], id: 'tex:' + k, R: [texFx(k)], show: [[texFx(k)[0], { ...texFx(k)[1], sc: 2.2 }, texFx(k)[2], 1], [texFx(k)[0], { ...texFx(k)[1], sc: 2.2 }, texFx(k)[2], 1]], cd: texFx(k)[2] === 'screen' ? 'n' : 'p', pp: 1 });
let made = null;
/** the groups: { key: [name, items or { heading: items }] } */
export function groups() {
  if (made) return made; const big = (z, more) => ({ z, at: 0, ...more });
  made = {
    ready: ['Ready-made', Object.fromEntries(Object.entries(READY9).map(([g, L]) => [g, Object.entries(L).map(([n, R]) => ({ n, id: 'ready:' + n, R, rd: n, cd: 'a' }))]))],
    color: ['Colour', [fx('color', 'h', { sat: 1.6, con: 1.25, hue: 60 }), fx('tint'), fx('duo'), fx('fill'), fx('gradient'), fx('halftone', 0, { cell: 15, mode: 'ink', paper: '#ffffff' }), fx('pixel', 0, { s: 24 })]],
    light: ['Light', [fx('glow', 'e#1c2026'), fx('rays', 'n'), fx('beams', 'n'), ov('leak', 0, 'n'), clip('leak_warm'), clip('leak_burst'), clip('leak_orb'), fx('police', 'n'), fx('pulse', 0, { s: 1 })]],
    film: ['Film and TV', [fx('grain', 0, { amt: 1, size: 3 }), ov('grain', 'Fine soft grain', 0, { id: 'fine', o: { amt: 0.8, sc: 0.45 } }, { amt: 2.4, sc: 1 }), ov('dust', 0, 'p', null, { amt: 1.4, p: { n: 160, size: 0.45, hair: 9 } }), ov('scratch', 0, 'n', null, { amt: 1.4 }), ov('flicker'), ov('scan', 0, 0, null, { amt: 0.8, p: { gap: 26, thick: 0.45, bar: 0.4 } }), ov('vhs', 0, 'n', null, { amt: 1.5 }), fx('cctv', 'k', { z: 2.4 }), fx('finder', 'k', { z: 1.9 }), fx('bars', 0, { r: 2.6 }), fx('blocks', 0, { on: 1, s: 1.6 }), fx('rgb', 0, { d: 14 }), clip('grunge_dust'), clip('scratch_loop'), clip('film_burn'), clip('vhs_lines'), clip('vhs_static')]],
    air: ['Smoke and weather', [fx('smoke', 'n', big(1.5)), fx('thick', 'n', { a: 0.5 }), fx('mist', 'n', { a: 0.75, h: 0.8 }), fx('clouds', 0, { h: 0.55 }), fx('dustup', 'n', { z: 1.3 }), ov('rain', 0, 'n', null, { amt: 1.6 }), fx('bolt', 'n', { ev: 1.4, x: 0.62 }), fx('drops', 0, { z: 2, n: 1.2 })]],
    fire: ['Fire and blast', [fx('flames', 'n', { h: 0.7 }), fx('edgeburn', 0, { s: 1.1, gr: 0.1 }), fx('blast', 'n', big(1.3)), fx('gun', 'n', { z: 1.2, ev: 0.6, n: 0, x: 0.75 }), fx('holes', 'p', { z: 1.7, n: 3, ev: 0.45 }), fx('glass', 0, { z: 1.2 })]],
    blood: ['Blood and ink', [fx('splash', 'p', { z: 1.25, in: 0.4 }), fx('soak', 'p', { z: 1.1, in: 2.6 }), fx('drips', 'p', { len: 1.4, sp: 1.6 }), fx('dried', 'p', { z: 1.2 }), fx('palm', 'p', { z: 1.05, in: 0.3 }), fx('inkw', 'p', { z: 1.6, in: 2 }), fx('inkb', 'p', { z: 1.2, in: 0.6 }), fx('paint', 'p', { z: 1.2, ev: 0.35 }), fx('coffee', 'p', { z: 1.2 })]],
    bend: ['Bend and blur', [fx('blur', 0, { r: 14 }), fx('wave', 0, { amp: 14 }), fx('heat', 0, { s: 30, up: 0 }), fx('water'), fx('rings', 0, { s: 60, w: 120, ev: 1, sp: 300 }), fx('memory'), fx('rush', 'n', { s: 1.2 })]],
    paper: ['Paper', [ov('paper', 'Paper that moves', 'p', { id: 'paper' }, { amt: 1.8 }), ...Object.keys(TEX).map(tex), ov('lines', 0, 0, null, { amt: 0.9, p: { gap: 60, w: 6 } }), ov('grid', 0, 0, null, { amt: 0.9, p: { gap: 90, w: 4 } })]],
    edge: ['Edges', [fx('etorn', 'b#c99a5b'), fx('escis', 'b#c99a5b'), fx('eburnt', 'b#241a14'), fx('ebrush', 'b#f4ece0'), fx('ephoto', 'b#c99a5b'), fx('estamp', 't#f4ece0'), fx('stroke', 'e#5a626e', { w: 12 }), fx('shadow', 'e#cfd4da', { d: 26, soft: 22 }), fx('vig')]],
    worn: ['Digital look off', [fx('wprint', 't#eee7d7'), fx('wpaint', 't#e6ded0'), fx('wcopy', 't#eee7d7', { own: 'i' }), fx('wscreen', 't#eee7d7'), fx('whand', 't#eee7d7'), fx('wtype', 't#eee7d7'), fx('wsoak', 't#eee7d7')]],
    hl: ['Highlight', { 'The whole thing': ['rim', 'back', 'line', 'sticker', 'chalk', 'shine'].map(hl), 'A part of it': ['marker', 'ring', 'under', 'spot', 'lift', 'sweep'].map(hl) }],
  }; return made;
}
export const flat = () => Object.values(groups()).flatMap(([, L]) => (Array.isArray(L) ? L : Object.values(L).flat()));
