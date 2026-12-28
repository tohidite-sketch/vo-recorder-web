// Quick depth: four distances one press away, in the panel and under the depth bar.
import { A, items, commit, item, farOf, setFar } from './state.js';
import { h, toast } from './dom.js';
export const DEPTHS = [['Far', 3, 'Far away'], ['Mid', 1.2, 'In the middle'], ['Near', 0.4, 'Near'], ['Front', -0.4, 'In front, close to the camera']];
const can = (i) => !i.locked && !i.who && !i.bh && !i.caps && !i.ins && !['fx', 'adj', 'group', 'legacy'].includes(i.type);
/** every selected item goes to this distance and becomes part of the scene */
export function toDepth(z, name) { const L = items().filter(can); if (!L.length) { toast(items().length ? 'This item has no distance of its own.' : 'Select an item first.'); return; } for (const i of L) { if (!i.plate) i.space = 'world'; setFar(i, z); } commit('Depth: ' + name.toLowerCase()); }
export const quickDepth = (cls = '') => { const it = item(), at = it && it.space === 'world' && can(it) ? farOf(it) : null; return h('div.qd', { cls: cls + (A.sel.length ? '' : ' none'), role: 'group', 'aria-label': 'Quick depth' }, DEPTHS.map(([n, z, tip]) => h('button', { type: 'button', title: tip, cls: at != null && Math.abs(at - z) < 2e-3 ? 'on' : '', onclick: () => toDepth(z, n) }, cls || n !== 'Front' ? n : 'In front'))); };
