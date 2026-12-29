// The format painter: takes the look, the effects or the movement of one item and puts them on others.
import { A, on, emit, items, commit } from './state.js';
import * as M from '../core/model.js';
import { h, ib, btn, icon, toast } from './dom.js';
import { nameOf } from './panels.js';
import { tog } from './controls.js';
import { takeMotion, giveMotion, WORDS } from './motion.js';
const STYLE = ['fill', 'c2', 'ang', 'sw', 'sc', 'cap', 'dash', 'tip', 'rad', 'tfont', 'tw', 'tcol'], cp = (v) => (v == null ? v : structuredClone(v)); let clip = null;
/** what is taken over. The choice is remembered */
const WHAT = { look: ['Look and colours', 1], adj: ['Photo adjustments', 1], fx: ['Effects and highlights', 1], move: ['Movement and keyframes', 0], io: ['In and out animations', 0], size: ['Size', 0], place: ['Place', 0], depth: ['Depth', 0] }, on9 = Object.fromEntries(Object.entries(WHAT).map(([k, v]) => [k, !!v[1]]));
try { const s = JSON.parse(localStorage.getItem('dc2-painter') || '{}'); for (const k in on9) if (k in s) on9[k] = !!s[k]; } catch { /* as it comes */ }
const keepIt = () => { try { localStorage.setItem('dc2-painter', JSON.stringify(on9)); } catch { /* not remembered */ } };
export function copyLook(it) { clip = cp({ from: it.id, type: it.type, look: { ...it.look, key: undefined }, adj: it.adj, layers: it.layers, hl: (it.hl || []).filter((x) => !x.region), tx: it.tx, style: it.style, color: it.color, sh: it.sh && Object.fromEntries(STYLE.map((k) => [k, it.sh[k]])), size: it.size, v: M.valuesAt(it, A.t), depth: it.depth, mk: it.mk && { color: it.mk.color, w: it.mk.w, rough: it.mk.rough } }); clip.m = takeMotion(it); return clip; }
/** a value that may have keyframes becomes v just now, and its movement stays */
const set = (it, q, v) => { const d = v - (M.valuesAt(it, A.t)[q] ?? 0); if (!isFinite(d) || Math.abs(d) < 1e-6) return; it.a[q] = M.r3((it.a[q] ?? M.PROPS[q].d) + d); for (const k of it.k[q] || []) k.v = M.r3(k.v + d); };
export function pasteLook(L, W = on9) {
  if (!clip) return false; L = L.filter((x) => x.id !== clip.from && !x.locked && !x.who); if (!L.length || !Object.values(W).some(Boolean)) return false; const over = (x) => x.type === 'fx' || x.type === 'adj' || x.type === 'part';
  for (const it of L) {
    const same = clip.type === it.type, lay = over(it) || over(clip);
    if (W.look && !lay) { const key = it.look.key; it.look = { ...it.look, ...cp(clip.look), key }; for (const k of ['tex', 'half', 'rough', 'spill']) if (clip.look[k] === undefined) delete it.look[k]; if (same && it.type !== 'group') { if (it.tx) { const own = Object.fromEntries(WORDS.map((q) => [q, it.tx[q]])); it.tx = { ...cp(clip.tx), ...own }; it.style = clip.style; } if (it.sh && clip.sh) Object.assign(it.sh, cp(clip.sh)); if (it.mk && clip.mk) Object.assign(it.mk, clip.mk); it.color = clip.color; } }
    if (W.adj && it.type === 'image' && clip.type === 'image') { it.adj = cp(clip.adj); if (!it.adj) delete it.adj; }
    if (W.fx && it.type !== 'part' && it.type !== 'fx' && clip.type !== 'part') { it.layers = cp(clip.layers); if (!it.layers) delete it.layers; const own = (it.hl || []).filter((x) => x.region); it.hl = [...own, ...cp(clip.hl)]; if (!it.hl.length) delete it.hl; }
    if ((W.move || W.io) && !lay && it.k && !it.caps) giveMotion(it, clip.m, { move: W.move, io: W.io && it.type !== 'mark' && it.type !== 'ink' });
    if (W.size && !lay) { if (same && it.type !== 'group' && it.size && clip.size) it.size = clip.size; if (it.k && !it.plate) for (const q of ['sc', 'sx', 'sy']) if (clip.v[q] != null) set(it, q, clip.v[q]); }
    if (W.place && !lay && it.k && !it.plate) for (const q of ['x', 'y', 'rot']) if (clip.v[q] != null) set(it, q, clip.v[q]); if (W.depth && !lay && it.k && !it.plate && it.space === 'world') { it.depth = clip.depth; if (clip.v.dz != null) set(it, 'dz', clip.v.dz); }
  }
  commit(L.length > 1 ? `Painted ${L.length} items` : 'Painted like ' + (M.byId(A.P, clip.from) ? nameOf(M.byId(A.P, clip.from)) : 'the other item')); return true;
}
let stay = false; export const paintStop = () => { A.brush = null; emit('tools'); emit('sel'); A.dirty = true; };
export function painter() { if (A.brush) return paintStop(); const it = items()[0]; if (!it) return toast('Select the item you want to copy from.'); copyLook(it); A.brush = { from: it.id }; emit('tools'); emit('sel'); A.dirty = true; }
/** what stands in the panel while the painter is on */
export function paintPanel() {
  const it = M.byId(A.P, A.brush.from), go = (k) => (v) => { on9[k] = v; keepIt(); emit('sel'); };
  return { head: h('div.ih.pt9', null, h('span.pi9', null, icon('brush')), h('b.iht', null, 'Format painter'), btn('Done', paintStop, 'key')), body: [h('section.sec', null, h('p.hint', { style: { marginTop: 0 } }, `From ${it ? nameOf(it) : 'the item'}. Press the next element, on the picture or in the timeline.`), Object.entries(WHAT).map(([k, [n]]) => tog(n, on9[k], go(k)))), h('section.sec', null, tog('Keep painting', stay, (v) => { stay = v; emit('sel'); }, 'Press many elements, one after another'))] };
}
on('sel', () => { if (!A.brush || !A.sel.length || (A.sel.length === 1 && A.sel[0] === A.brush.from) || A.brush.busy) return; const L = items(), id = A.sel.join(); if (A.brush.done === id) return; if (!Object.values(on9).some(Boolean)) return void toast('Switch on what should be copied first.'); const B = A.brush; B.busy = true; try { const ok = pasteLook(L); if (ok) { B.done = id; toast(stay ? 'Done. Press the next one, or Done.' : 'Painted.'); } } finally { B.busy = false; } if (!stay) { A.brush = null; emit('tools'); } A.dirty = true; });
