// The sounds that come with the animations: their row on the timeline, and the panel where one of them is changed, made louder or turned off.
import { A, emit, commit, select, seek, on } from './state.js';
import * as M from '../core/model.js';
import { h, fill, icon, btn, drag, menu, hold, toast, pop, closeMenu } from './dom.js';
import { num, tog, sec, hint, gap } from './controls.js';
import { autoSounds, groupsOf, SK, SGROUPS } from '../core/autosound.js';
import { NEWEST, pack, loadPack, addPack, onPack, tryKind, isSoundPack } from '../io/sfxpack.js';
import { nameOf } from './panels.js';
import { os } from '../platform.js';
export { isSoundPack }; onPack(() => { if (A.P) { emit('sounds'); emit('sel'); } }); loadPack();
/** what a new project begins with */
export const FRESH = { on: 1, vol: 1 };
const isOn = () => !!(A.P.sfx && A.P.sfx.on), ownerOf = (id) => M.byId(A.P, id) || A.P.scenes.find((s) => s.id === id) || null;
let memo = null; const groups = () => { const ver = A.ver + '|' + A.hi; if (!memo || memo.ver !== ver || memo.P !== A.P || A.hand || A.slide) memo = { ver, P: A.P, L: groupsOf(autoSounds(A.P, true)) }; return memo.L; }; on('change', () => { memo = null; });
export const isAuto = (id) => typeof id === 'string' && id.startsWith('auto|');
export const autoSel = () => (isAuto(A.snd) ? groups().find((g) => 'auto|' + g.key === A.snd) || null : null);
export function pickAuto(g) { select([]); A.snd = 'auto|' + g.key; emit('sel'); }
const put = (g, q, v) => { const o = ownerOf(g.o); if (!o) return; const c = { ...((o.sf || {})[g.sl] || {}) }; if (v == null) delete c[q]; else c[q] = v; o.sf = { ...(o.sf || {}) }; if (Object.keys(c).length) o.sf[g.sl] = c; else delete o.sf[g.sl]; if (!Object.keys(o.sf).length) delete o.sf; memo = null; }, has = (g) => ((ownerOf(g.o) || {}).sf || {})[g.sl] || {};
export function muteAuto(g, v = !g.off) { put(g, 'off', v ? 1 : null); commit(v ? 'Turned off a sound' : 'Turned on a sound'); emit('sel'); }
on('muteauto', () => { const g = autoSel(); if (g) muteAuto(g, 1); });
const hear = (g) => { seek(Math.max(0, g.a - 0.35)); emit('playfor', Math.min(8, g.b - g.a + 1.4)); };
export const switchAll = (v) => { A.P.sfx = { ...FRESH, ...(A.P.sfx || {}), on: v ? 1 : 0 }; commit(v ? 'Animations have sounds' : 'Animations are silent'); emit('sel'); };
/** the file with the sounds is chosen once on each device */
export async function takePack(f) { try { const n = await addPack(f); if (A.P && !A.P.sfx) switchAll(true); toast(n + ' sounds were added to this device.'); } catch (e) { toast(e.message || 'That file could not be read.'); } }
export function askPack() { const i = h('input', { type: 'file', accept: os === 'desktop' ? '.dcsounds' : '', onchange: () => i.files[0] && takePack(i.files[0]) }); i.click(); }

/* ---- the row ---- */
const lanes = (L, most) => { const o = []; for (const g of L) { let r = o.find((q) => q.end <= g.a + 1e-3); if (!r) { if (o.length < most) o.push((r = { end: 0, L: [] })); else r = o.reduce((a, b) => (a.end < b.end ? a : b)); } r.L.push(g); r.end = Math.max(r.end, g.b, g.a + 46 / A.zoom); } return o.map((q) => q.L); };
export function autoRows(T, a, dur) {
  if (!pack.ready || !isOn()) return []; const b = a + dur, here = groups().filter((g) => g.a < b - 1e-3 && g.b > a + 1e-3); if (!here.length) return [];
  return lanes(here, 3).map((L, i) => h('div.rw.snd.auto', { cls: L.some((g) => 'auto|' + g.key === A.snd) ? 'on' : '' }, h('div.lb', { title: 'The sounds that come with the animations', onclick: () => pickAuto(L[0]) }, icon('bolt'), h('span.nm', null, i ? '' : 'Animations'), i === 0 && h('button.t', { type: 'button', 'aria-label': 'Turn off all animation sounds', title: 'Turn off all animation sounds', onclick: (p) => { p.stopPropagation(); switchAll(false); toast('Animation sounds are off. Turn them on again in Project.'); } }, icon('snd'))), L.map((g) => bar(g, T, a, b))));
}
function bar(g, T, a, b) {
  const x = Math.max(g.a, a), w = Math.max(20, (Math.min(g.b, b) - x) * A.zoom - 1), e = h('div.sb.au', { cls: ('auto|' + g.key === A.snd ? 'on ' : '') + (g.off ? 'off' : ''), title: g.n + ': ' + SK[g.k][0], style: { left: T.X(x) + 'px', width: w + 'px' } }, w > 40 && h('span', null, SK[g.k][0]));
  e.addEventListener('pointerdown', (p) => { if (p.button) return; p.stopPropagation(); drag(p, { move() {}, up: () => pickAuto(g) }); }); hold(e, (p) => { pickAuto(g); menu(p, autoMenu(g)); }); return e;
}
const autoMenu = (g) => [{ t: 'Listen', i: 'play', f: () => hear(g) }, { t: g.off ? 'Turn on' : 'Turn off', i: g.off ? 'snd' : 'mute', f: () => muteAuto(g) }, '-', { t: 'Turn off all animation sounds', i: 'mute', f: () => switchAll(false) }];

/* ---- the panel ---- */
export const autoHead = (g) => h('div.ih', null, icon('bolt'), h('b.iht', null, g.n), h('button.ib', { type: 'button', 'aria-label': 'Listen', title: 'Listen', onclick: () => hear(g) }, icon('play')));
const kinds = (g, done) => SGROUPS.map(([t, L]) => { const K = L.filter((k) => pack.by[k]); return K.length > 0 && [h('div.sub', null, t), h('div.ch.c2', null, K.map((k) => h('button', { type: 'button', cls: k === g.k ? 'on' : '', onclick: () => { put(g, 'k', k); commit('Changed a sound'); tryKind(k); done && done(k); emit('sel'); } }, SK[k][0])))]; });
export function autoBody(g) {
  const o = M.byId(A.P, g.o), c = has(g), K0 = [...new Set(g.L.map((e) => SK[e.k][0]))].join(' and '); return [sec(null, hint((o ? nameOf(o) + '. ' : '') + (g.L.length > 1 ? `${K0}, ${g.L.length} times.` : K0 + '.')), tog('Play this sound', !g.off, (v) => muteAuto(g, !v)), !g.off && num('Volume', { min: 0, max: 3, step: 0.05, d: 1, pct: 1 }, () => has(g).v ?? 1, (v) => put(g, 'v', v), { nk: 1 }), btn('Listen from here', () => hear(g), 'full', 'play'), (c.k || c.v != null) && btn('Back to its own sound', () => { put(g, 'k', null); put(g, 'v', null); commit('Its own sound'); emit('sel'); }, 'ghost full'), o && btn('Show its animation', () => { select([o.id]); emit('tab', o.type === 'map' ? 'look' : 'time'); }, 'ghost full')), !g.off && sec('Another sound', kinds(g)), sec('All animation sounds', ...master())];
}
const master = () => [tog('Animations have sounds', isOn(), switchAll), isOn() && num('Volume of all', { min: 0, max: 2, step: 0.05, d: 1, pct: 1 }, () => A.P.sfx.vol ?? 1, (v) => (A.P.sfx = { ...A.P.sfx, vol: v }), { nk: 1 })];
const noPack = () => [hint('The sounds are not on this device yet. Choose the file “Depth Cut sounds” once.'), btn('Add the sounds', askPack, 'full', 'folder')];
/** in Project, and on the Sounds page */
export const allSounds = () => sec('Animation sounds', ...(pack.ready ? master() : noPack()), pack.ready && pack.v < NEWEST && [hint('There is a newer sound file, with rain, thunder, a cannon and more. Add it once on this device.'), btn('Add the new sounds', askPack, 'full', 'folder')]);
/** the sounds of one thing, next to its animations. only: some of them */
export function soundsOf(id, only) {
  if (!pack.ready) return null; if (!isOn()) return sec('Sound', tog('Animations have sounds', false, switchAll)); const L = groups().filter((g) => g.o === id && (!only || only(g.sl))); if (!L.length) return null;
  return sec('Sound', h('div.aus', null, L.slice(0, 30).map((g) => h('div.au1', { cls: g.off ? 'off' : '' }, h('button.ib', { type: 'button', 'aria-label': 'Listen', title: 'Listen', onclick: () => hear(g) }, icon('play')), h('button.aut', { type: 'button', title: 'Change the sound', onclick: (e) => { let box; const redo = () => fill(box, kinds(g, closeMenu)); box = h('div'); redo(); pop(e.currentTarget, g.n, () => [h('div.auk', null, box)]); } }, h('b', null, SK[g.k][0]), h('small', null, g.n)), h('button.ib', { type: 'button', 'aria-label': g.off ? 'Turn on' : 'Turn off', title: g.off ? 'Turn on' : 'Turn off', onclick: () => muteAuto(g) }, icon(g.off ? 'mute' : 'snd'))))));
}
