// J cut and L cut: a choice of its own under every scene change. The picture changes one way, the sound may change earlier or later.
import { A, emit, commit, seek, redraw } from './state.js';
import * as M from '../core/model.js';
import { atCut } from '../io/sound.js';
import { h, btn, drag, finger } from './dom.js';
import { sec, seg, num, hint } from './controls.js';
const KINDS = { t: 'Together', j: 'J cut', l: 'L cut' }, r2 = (v) => Math.round(v * 100) / 100;
/** what will really be heard: { d: seconds, say: a message when something is missing } */
export function lapNow(i) {
  const s = A.P.scenes[i], o = s && s.out.snd; if (!o || !A.P.scenes[i + 1]) return null; const C = atCut(A.P, i, A.media), j = o.k === 'j', own = j ? C.after : C.before, len = (j ? s.dur : A.P.scenes[i + 1].dur) * 0.95, d = Math.min(o.d, C.room, len);
  const say = !own.length ? (j ? 'The next scene has no video with sound that starts right at this change, so nothing can be heard early.' : 'This scene has no video with sound that lasts up to this change, so nothing can be heard on.') : C.room < 0.05 ? (j ? 'The next video starts with the very first moment of its file. Cut a little off its beginning, then there is sound to play early.' : 'This video is used to the very end of its file. Cut a little off its end, then there is sound to play on.') : d < o.d - 0.05 ? `Only ${r2(d)} s of its sound ${j ? 'lies before' : 'is left after'} the cut, so it takes ${r2(d)} s.` : '';
  return { d: own.length ? Math.max(0, d) : 0, say };
}
/** hear it: from a moment before to a moment after */
const hear = (i) => { const T = M.starts(A.P)[i + 1], s = A.P.scenes[i], o = s.out.snd || { d: 0.4, k: 't' }, b = Math.max(o.k === 'j' ? o.d : 0, s.out.type === 'cut' ? 0 : s.out.dur / 2) + 1, e = Math.max(o.k === 'l' ? o.d : 0, s.out.type === 'cut' ? 0 : s.out.dur / 2) + 1; seek(Math.max(0, T - b)); emit('playfor', b + e); };
const bars = (k, p) => { const a = k === 'l' ? 50 + p * 34 : 50, b = k === 'j' ? 50 - p * 34 : 50; return h('div.lapb', { 'aria-hidden': 'true' }, h('span', null, 'Picture'), h('i', null, h('b', { style: { left: 0, width: '49.6%' } }), h('b.n', { style: { left: '50.4%', width: '49.6%' } })), h('span', null, 'Sound'), h('i.two', null, h('b', { style: { left: 0, width: a - 0.4 + '%' } }), h('b.n', { style: { left: b + 0.4 + '%', width: 100 - b - 0.4 + '%' } }))); };
export function lapSec(s, i) {
  const o = s.out.snd, k = o ? o.k : 't', now = o && lapNow(i);
  return sec('Sound of this change', seg(KINDS, k, (v) => { if (v === k) return; if (v === 't') delete s.out.snd; else s.out.snd = { k: v, d: (o && o.d) || 0.7 }; commit(KINDS[v]); if (v !== 't') hear(i); }), bars(k, o ? Math.min(1, 0.35 + o.d / 3) : 0),
    hint(k === 'j' ? 'The next scene is heard before you see it.' : k === 'l' ? 'This scene is heard on after it is gone.' : 'Picture and sound change together. With a J cut the next scene is heard early, with an L cut this one is heard on.'),
    o && num('How long', { min: 0.2, max: 3, step: 0.05, d: 0.7, u: 's' }, () => o.d, (v) => (o.d = v), { nk: 1 }), now && now.say && h('p.lapw', { role: 'status' }, now.say), o && btn('Listen', () => hear(i), 'ghost full', 'play'));
}
/** the overlaps on the strip of scenes. Their loose end can be pulled */
export function lapMarks(x, pps) {
  const S = M.starts(A.P); return A.P.scenes.slice(0, -1).map((s, i) => { const o = s.out.snd; if (!o) return null; const T = S[i + 1], n = lapNow(i), e = h('div.lapm', { title: `${KINDS[o.k]}, ${r2(o.d)} s${n.say ? '. ' + n.say : ''}`, cls: o.k + (n.d < 0.05 ? ' none' : ''), style: { left: x(o.k === 'j' ? T - o.d : T) + 'px', width: Math.max(4, o.d * pps) + 'px' } }, h('u'));
    e.addEventListener('pointerdown', (p) => { if (p.button) return; p.stopPropagation(); const d0 = o.d; drag(p, { slop: finger() ? 6 : 2, move: (dx) => { o.d = Math.max(0.2, Math.min(3, r2(d0 + ((o.k === 'j' ? -dx : dx) / pps)))); e.style.width = Math.max(4, o.d * pps) + 'px'; e.style.left = x(o.k === 'j' ? T - o.d : T) + 'px'; redraw(); }, up: (on) => { if (on) commit('Length of the sound overlap'); else { seek(Math.max(0, T - 0.02)); emit('tab', 'trans'); } } }); }); e.addEventListener('click', (p) => p.stopPropagation()); return e; }).filter(Boolean);
}
