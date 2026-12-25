// The person in a video, cut out from its background in one scene, so that words and pictures can stand behind.
import { A, commit, select, item, sceneI, redraw } from './state.js';
import * as M from '../core/model.js';
import { matteAt } from '../io/matte.js';
import { findPerson } from '../io/person.js';
import { text } from './make.js';
import { h, btn, dialog, toast } from './dom.js';
import { num, sec, tog, hint } from './controls.js';
import { during } from './guard.js';
const vid = (it) => { const m = it.main ? A.P.main && A.P.main.media : it.media, a = m && A.media.get(m); return a && a.kind === 'video' && a.ready ? a : null; };
/** the video that is meant: the selected one, or the main video, or any video at the playhead */
export function videoHere() { const s = A.P.scenes[sceneI()], it = item(); if (it && it.who) return M.videoOf(A.P, it); if (it && it.type === 'image' && vid(it)) return it; return A.P.items.find((i) => i.main && i.scene === s.id && vid(i)) || A.P.items.find((i) => i.type === 'image' && !i.who && !i.hidden && A.t >= i.start && A.t < i.end && vid(i)) || null; }
export const whoOf = (v) => A.P.items.find((i) => i.who && (v.main ? i.who.of === 'main' && i.who.scene === v.scene : i.who.of === v.id)) || null;
/** the cut-out person on the screen at the same time as an item */
export const whoWith = (it) => (it.who || A.P.items.some((w) => w.who && w.who.of === it.id) || it.main || it.plate || it.caps || it.type === 'fx' ? null : A.P.items.find((i) => i.who && !i.hidden && i.start < it.end - 0.02 && i.end > it.start + 0.02) || null);
/** moments of the file that this video shows here and that are not worked out yet */
function missing(v) { const a = vid(v); if (!a) return []; const L = A.media.mattes(a.name), f = A.P.fps, o = new Map(), near = 0.05; /* a picture of the file may stay for that long */ for (let k = Math.round(v.start * f), e = Math.round(v.end * f); k < e; k++) { const m = M.clipTime(A.P, v, k / f + 1e-4); if (!m || m.s > a.dur + 0.05) continue; const s = Math.min(m.s, Math.max(0, a.dur - 0.02)); if (!matteAt(L, s, near)) o.set(Math.round(s * 500), s); } return [...o.values()].sort((x, y) => x - y); }
let memo = {}; const left = (v) => { const k = [A.hi, v.id, A.P.masks && A.P.masks.length, v.start, v.end].join(); if (memo.k !== k) memo = { k, n: missing(v).length }; return memo.n; };
const secs = (s) => (s > 90 ? `about ${Math.round(s / 60)} minutes left` : s > 1.5 ? `about ${Math.max(2, Math.round(s))} seconds left` : 'nearly done');
/** the whole job for one video in one scene */
export function separate(v = videoHere()) {
  if (!v) return toast('Go to a scene with a video first.'); const a = vid(v); if (!a) return toast('This video is not on this device yet.'); const T = missing(v), had = whoOf(v); if (!T.length) return finish(v, had, null);
  const ac = new AbortController(), ratio = a.w / a.h, cv = h('canvas.pic', { width: ratio > 1 ? 480 : Math.round(270 * ratio), height: ratio > 1 ? Math.round(480 / ratio) : 270 }), bar = h('i'), say = h('p.hint', null, 'Getting ready'), where = h('span.hint', { style: { marginRight: 'auto' } }, 'Keep the app open'), stop = btn('Stop', () => { ac.abort(); stop.disabled = true; say.textContent = 'Stopping'; }, 'ghost'); const d = dialog('', h('h2', null, 'Separating the person'), cv, h('div.pg', null, bar), say, h('div.foot', null, where, stop)); d.stay = true; A.making = true; const g = cv.getContext('2d'), sm = document.createElement('canvas'), z = sm.getContext('2d'); sm.width = cv.width; sm.height = cv.height;
  const show = (pic, mask) => { g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, cv.width, cv.height); z.globalCompositeOperation = 'copy'; z.drawImage(pic, 0, 0, sm.width, sm.height); z.globalCompositeOperation = 'destination-in'; z.drawImage(mask, 0, 0, sm.width, sm.height); g.drawImage(sm, 0, 0); };
  during('separating a person', () => findPerson(a, T, { signal: ac.signal, tell: (p, s, pic, mask) => { bar.style.width = p * 100 + '%'; if (pic) show(pic, mask); if (!ac.signal.aborted) say.textContent = `${Math.round(p * 100)}%${s != null ? ', ' + secs(s) : ''}`; } })).then(async (r) => { d.stay = false; d.close(); A.making = false; if (!r) return; if (r.part < 0.004) return toast('No person was found in this part of the video.'); const name = `${a.name.replace(/\.\w+$/, '')}-${M.uid('m')}.dcmask`; await A.media.add(name, new File([r.blob], name)); (A.P.masks = A.P.masks || []).push(name); finish(v, had, ac.signal.aborted); }).catch((e) => { d.stay = false; d.close(); A.making = false; redraw(); toast(e && e.message ? e.message : 'That did not work.'); });
}
function finish(v, had, part) {
  let it = had; if (!it) { it = M.mkItem('image', v.start, v.end, { name: 'Person', space: v.space, depth: v.depth, who: { of: v.main ? 'main' : v.id, ...(v.main ? { scene: v.scene } : {}), edge: 0, v: 2 } }); A.P.items.push(it); } select([it.id]); commit('Separated the person');
  if (part) return toast('Stopped. The part that was finished is kept; go on any time from the panel on the right.'); if (part === null) return; toast('Done. Everything stays in front. To put something behind the person, select it and turn on “Behind the person”.');
}
/** puts an item behind the person, or in front again */
export function putBehind(it, w, yes) { M.layWho(A.P); const g = it.parent && M.byId(A.P, it.parent); if (g && g.bh) return toast('Its whole group is behind the person. Change that on the group.'); if (yes) it.bh = true; else delete it.bh; commit(yes ? 'Put behind the person' : 'Put in front of the person'); }
export const isBehind = (it, w) => A.P.items.indexOf(it) < A.P.items.indexOf(w);
export function writeBehind(w) { const t = text({ text: 'Your words', size: Math.round(A.P.size[1] * 0.24) }, { tcase: 'upper' }); putBehind(t, w, true); return t; }
/** in the panel of a video */
export function whoSec(v) { if (!vid(v)) return null; const w = whoOf(v); return sec('Person', w ? btn('Go to the cut-out person', () => select([w.id]), 'full', 'body') : btn('Separate the person', () => separate(v), 'full', 'body'), hint(w ? 'The person of this scene is a layer of its own.' : `Cuts the person out of the background${v.main ? ', only in this scene' : ''}, so words can go behind.`)); }
/** in the panel of the person */
export function personSecs(it) {
  const v = M.videoOf(A.P, it); if (!v) return []; const n = left(v), L = A.P.items.filter((i) => i !== it && i !== v && whoWith(i) === it); return [sec('Person', n > 0 && [hint(A.media.mattes((vid(v) || {}).name).length ? `${(n / A.P.fps).toFixed(1)} s of this scene are not separated yet.` : 'The cut-out is not on this device. Make it again.'), btn('Separate the rest', () => separate(v), 'full key', 'body'), h('div', { style: { height: '8px' } })], btn('Write behind', () => writeBehind(it), 'full', 'text'), h('div', { style: { height: '8px' } }), num('Edge', { min: -1, max: 1, step: 0.02, d: 0 }, () => it.who.edge || 0, (x) => (it.who.edge = x)), hint('Right: closer to the body, if the old background shows around it. Left: keeps more hair. The person follows the video, so move the video to move both.')),
    L.length > 0 && sec('Behind the person', L.map((i) => tog(nameIt(i), isBehind(i, it), (on) => putBehind(i, it, on))), L.filter((i) => isBehind(i, it)).length > 1 && btn('Bring everything to the front', () => { L.forEach((i) => { delete i.bh; }); commit('Brought everything to the front'); }, 'full'))];
}
const nameIt = (i) => i.name || (i.type === 'text' ? i.text.replace(/\*/g, '').slice(0, 30) : { shape: 'Shape', ink: 'Drawing', group: 'Group', mark: 'Mark', callout: 'Callout', char: 'Character', chart: 'Chart', map: 'Map' }[i.type] || 'Picture');
