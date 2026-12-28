// The person in a video, cut out from its background in one scene, so that words and pictures can stand behind.
import { A, commit, select, item, sceneI, redraw } from './state.js';
import * as M from '../core/model.js';
import { matteAt } from '../io/matte.js';
import { findPerson } from '../io/person.js';
import { text } from './make.js';
import { h, btn, dialog, toast } from './dom.js';
import { num, sec, tog, hint } from './controls.js';
import { during } from './guard.js';
import { keepPlace } from './order.js';
export const vid = (it) => { const m = it.main ? A.P.main && A.P.main.media : it.media, a = m && A.media.get(m); return a && a.kind === 'video' && a.ready ? a : null; };
/** the video that is meant: the selected one, or the main video, or any video at the playhead */
export function videoHere() { const s = A.P.scenes[sceneI()], it = item(); if (it && it.who) return M.videoOf(A.P, it); if (it && it.type === 'image' && vid(it)) return it; return A.P.items.find((i) => i.main && i.scene === s.id && vid(i)) || A.P.items.find((i) => i.type === 'image' && !i.who && !i.hidden && A.t >= i.start && A.t < i.end && vid(i)) || null; }
export const whoOf = (v) => M.personFor(A.P, v), bgOf = (v) => M.backFor(A.P, v);
/** the video a part (person or background) belongs to, or the item itself */
export const whole = (it) => (it && it.who ? M.videoOf(A.P, it) || it : it);
/** the video whose person or background is selected is the one that is worked on */
export const partHere = (v) => A.sel.length === 1 && A.P.items.find((i) => i.id === A.sel[0] && i.who && M.videoOf(A.P, i) === v) || null;
/** the cut-out person on the screen at the same time as an item */
export const whoWith = (it) => (it.who || A.P.items.some((w) => w.who && w.who.of === it.id) || it.main || it.plate || it.caps || it.type === 'fx' ? null : A.P.items.find((i) => i.who && !i.who.bg && !i.hidden && i.start < it.end - 0.02 && i.end > it.start + 0.02) || null);
/** moments of the file that this video shows here and that are not worked out yet */
function missing(v, all) { const a = vid(v); if (!a) return []; const L = all ? [] : A.media.mattes(a.name), f = A.P.fps, o = new Map(), near = 0.05; /* a picture of the file may stay for that long */ for (let k = Math.round(v.start * f), e = Math.round(v.end * f); k < e; k++) { const m = M.clipTime(A.P, v, k / f + 1e-4); if (!m || m.s > a.dur + 0.05) continue; const s = Math.min(m.s, Math.max(0, a.dur - 0.02)); if (!matteAt(L, s, near)) o.set(Math.round(s * 500), s); } return [...o.values()].sort((x, y) => x - y); }
let memo = {}; const left = (v) => { const k = [A.ver, v.id, A.P.masks && A.P.masks.length, v.start, v.end].join(); if (memo.k !== k) memo = { k, n: missing(v).length }; return memo.n; };
const secs = (s) => (s > 90 ? `about ${Math.round(s / 60)} minutes left` : s > 1.5 ? `about ${Math.max(2, Math.round(s))} seconds left` : 'nearly done');
/** the cut-outs of this video were made with the closer look along the edge */
const fine = (v) => { const a = vid(v); return !a || A.media.mattes(a.name).every((m) => m.fine) || missing(v).length > 0; };
/** the whole job for one video in one scene. then: the part to go on with; again: also what was worked out before */
export function separate(v = videoHere(), then = 'who', again = false) {
  if (!v) return toast('Go to a scene with a video first.'); const a = vid(v); if (!a) return toast('This video is not on this device yet.'); const T = missing(v, again), had = whoOf(v); if (!T.length) return finish(v, had, null, then);
  const ac = new AbortController(), ratio = a.w / a.h, cv = h('canvas.pic', { width: ratio > 1 ? 480 : Math.round(270 * ratio), height: ratio > 1 ? Math.round(480 / ratio) : 270 }), bar = h('i'), say = h('p.hint', null, 'Getting ready'), where = h('span.hint', { style: { marginRight: 'auto' } }, 'Keep the app open'), stop = btn('Stop', () => { ac.abort(); stop.disabled = true; say.textContent = 'Stopping'; }, 'ghost'); const d = dialog('', h('h2', null, 'Separating the person'), cv, h('div.pg', null, bar), say, h('div.foot', null, where, stop)); d.stay = true; A.making = true; const g = cv.getContext('2d'), sm = document.createElement('canvas'), z = sm.getContext('2d'); sm.width = cv.width; sm.height = cv.height;
  const show = (pic, mask) => { g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, cv.width, cv.height); z.globalCompositeOperation = 'copy'; z.drawImage(pic, 0, 0, sm.width, sm.height); z.globalCompositeOperation = 'destination-in'; z.drawImage(mask, 0, 0, sm.width, sm.height); g.drawImage(sm, 0, 0); };
  during('separating a person', () => findPerson(a, T, { signal: ac.signal, tell: (p, s, pic, mask) => { bar.style.width = p * 100 + '%'; if (pic) show(pic, mask); if (!ac.signal.aborted) say.textContent = `${Math.round(p * 100)}%${s != null ? ', ' + secs(s) : ''}`; } })).then(async (r) => { d.stay = false; d.close(); A.making = false; if (!r) return; if (r.part < 0.004) return toast('No person was found in this part of the video.'); const name = `${a.name.replace(/\.\w+$/, '')}-${M.uid('m')}.dcmask`; await A.media.add(name, new File([r.blob], name)); (A.P.masks = A.P.masks || []).push(name); finish(v, had, ac.signal.aborted, then); }).catch((e) => { d.stay = false; d.close(); A.making = false; redraw(); toast(e && e.message ? e.message : 'That did not work.'); });
}
function finish(v, had, half, then) {
  let it = had; if (!it) { it = M.mkItem('image', v.start, v.end, { name: 'Person', space: v.space, depth: v.depth, who: { of: v.main ? 'main' : v.id, ...(v.main ? { scene: v.scene } : {}), edge: 0, v: 2 } }); A.P.items.push(it); } commit('Separated the person'); part(v, then || 'who');
  if (half) return toast('Stopped. The part that was finished is kept; go on any time from the panel on the right.'); if (half === null) return; toast('Done. Select something and turn on “Behind the person” to put it behind. Everything else stays in front.');
}
const nameIt = (i) => i.name || (i.type === 'text' ? i.text.replace(/\*/g, '').slice(0, 30) : { shape: 'Shape', ink: 'Drawing', group: 'Group', mark: 'Mark', callout: 'Callout', char: 'Character', chart: 'Chart', map: 'Map' }[i.type] || 'Picture');
/** puts an item behind the person, or in front again. Behind means: as far away as the person, between the person and the background */
export function putBehind(it, w, yes) {
  M.layWho(A.P); const g = it.parent && M.byId(A.P, it.parent); if (g && g.bh) return toast('Its whole group is behind the person. Change that on the group.'); const L = it.type === 'group' ? A.P.items.filter((k) => k.parent === it.id && k.type !== 'group') : [it], v = M.videoOf(A.P, w);
  if (yes) { it.bh = true; for (const x of L) { x.bhz = { d: x.depth, s: x.space }; if (v) keepPlace(x, () => { x.depth = v.depth; x.space = v.space; }); } } else { delete it.bh; delete it.bhv; delete it.k['~bhv']; for (const x of L) { const z = x.bhz; delete x.bhz; if (z) keepPlace(x, () => { x.space = z.s; x.depth = v ? Math.min(z.d, v.depth) : z.d; }); } } commit(yes ? 'Put behind the person' : 'Put in front of the person');
}
export const isBehind = (it) => !!it.bh;
/** behind or in front from the playhead on */
function fromHere(it, back) { const t = M.frame(A.P, Math.max(it.start, Math.min(it.end, A.t))), v = back ? 1 : 0, tr = it.k['~bhv']; if (!tr && t <= it.start + 0.03) it.bhv = v; else { it.kn = { ...(it.kn || {}), '~bhv': 'Behind the person' }; const L = tr || (it.k['~bhv'] = [{ t: it.start, v: it.bhv ?? 1, e: 'hold' }]), k = L.find((x) => Math.abs(x.t - t) < 1 / 120); if (k) k.v = v; else L.push({ t, v, e: 'hold' }); L.sort((a, b) => a.t - b.t); it.k['~bhv'] = L.filter((x, i) => !i || x.v !== L[i - 1].v); if (it.k['~bhv'].length < 2) { it.bhv = it.k['~bhv'][0].v; delete it.k['~bhv']; } } commit(back ? 'Behind the person from here on' : 'In front from here on'); }
/** in the panel of anything that is on screen together with a cut-out person */
export function behindSec(it, w) {
  const tr = it.bh && it.k['~bhv'], now = (M.at(it, A.t).bhv ?? 1) > 0.5; return sec(null, tog('Behind the person', isBehind(it), (on) => putBehind(it, w, on)), it.bh && [h('div.sub', null, 'From the playhead on'), h('div.seg', null, [[true, 'Behind'], [false, 'In front']].map(([v, t]) => h('button', { type: 'button', cls: now === v ? 'on' : '', onclick: () => now !== v && fromHere(it, v) }, t))), tr && h('p.hint', { style: { margin: '6px 0 0' } }, 'It changes at ' + tr.slice(1).map((k) => M.r3(k.t - M.starts(A.P)[sceneI()]) + ' s').join(', ') + '. The keyframes on its bar can be moved.'), hint('Same depth as the person, so both stay together when the camera moves.')]);
}
export function writeBehind(w) { const t = text({ text: 'Your words', size: Math.round(A.P.size[1] * 0.24) }, { tcase: 'upper' }); putBehind(t, w, true); return t; }
/** Whole video, Person, Background: three things that can be changed, one bar on the timeline */
export function partSeg(it) {
  const v = whole(it); if (!v || !vid(v)) return null; const w = whoOf(v), b = bgOf(v), now = it.who ? (it.who.bg ? 'bg' : 'who') : 'all', go = (k) => { if (k === now) return; if (k === 'all') return select([v.id]); if (!w) return separate(v, k); part(v, k); };
  return h('div.pseg', null, h('div.seg', { role: 'group', 'aria-label': 'What you change' }, [['all', 'Whole video', 'Changes the whole picture'], ['who', 'Person', 'Changes the person only'], ['bg', 'Background', 'Changes everything except the person']].map(([k, t, tip]) => h('button', { type: 'button', title: tip, cls: now === k ? 'on' : '', 'aria-pressed': String(now === k), onclick: () => go(k) }, t))), !w && hint('Person and Background: the app first finds the person in this scene, on this device.')); void b;
}
/** selects one part; the background gets its own settings the first time */
export function part(v, k) { const w = whoOf(v); if (!w) return; if (k === 'who') return select([w.id]); let b = bgOf(v); if (!b) { b = M.mkItem('image', w.start, w.end, { name: 'Background', space: v.space, depth: v.depth, who: { ...w.who, bg: 1 } }); A.P.items.splice(A.P.items.indexOf(w), 0, b); commit('Background'); } select([b.id]); }
/** puts the whole thing back: no person, nothing behind it */
function unmake(it) { const v = whole(it), w = whoOf(v), b = bgOf(v); for (const x of A.P.items.filter((q) => q.bh && w && q.start < w.end && q.end > w.start)) putBehind(x, w, false); A.P.items = A.P.items.filter((x) => x !== w && x !== b); select([v.id]); commit('Removed the cut-out'); }
/** in the panel of the person or the background */
export function personSecs(it) {
  const v = M.videoOf(A.P, it), w = v && whoOf(v); if (!v || !w) return []; if (it.who.bg) return [sec('Background', hint('What you change here changes everything except the person. The place behind the person is filled in softly.'))];
  const n = left(v), L = A.P.items.filter((i) => !i.who && i !== v && i.bh && whoWith(i) === w); return [sec('Person', n > 0 && [hint(A.media.mattes((vid(v) || {}).name).length ? `${(n / A.P.fps).toFixed(1)} s of this scene are not separated yet.` : 'The cut-out is not on this device. Make it again.'), btn('Separate the rest', () => separate(v), 'full key', 'body'), h('div', { style: { height: '8px' } })], btn('Write behind', () => writeBehind(w), 'full', 'text'), h('div', { style: { height: '8px' } }), num('Edge', { min: -1, max: 1, step: 0.02, d: 0 }, () => w.who.edge || 0, (x) => (w.who.edge = x)), hint('Right: closer to the body, if the old background shows around it. Left: keeps more hair.'), n === 0 && !fine(v) && [btn('Sharper hair and hands', () => separate(v, 'who', true), 'ghost full', 'fast'), hint('This cut-out was made by an older version. The new one looks again at the full picture along the edge.')]),
    L.length > 0 && sec('Behind the person', L.map((i) => tog(nameIt(i), true, () => putBehind(i, w, false))), L.length > 1 && btn('Bring everything to the front', () => { L.forEach((i) => putBehind(i, w, false)); }, 'full')), sec(null, btn('Remove the cut-out', () => unmake(it), 'ghost full', 'trash'))];
}
