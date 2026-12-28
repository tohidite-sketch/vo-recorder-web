// Groups: many things as one item. One bar on the timeline; opened, a group shows its parts with a timeline of their own.
import { A, on, emit, select, commit, item, items, redraw, seek, hooks } from './state.js';
import * as M from '../core/model.js';
import { hit, geom } from '../render/frame.js';
import { cutsOn, objOf, within } from '../core/cut.js';
import { h, fill, icon, btn, enter } from './dom.js';
import { nameOf } from './panels.js';
import { rehome } from './order.js';
/** the item that a press on o means: the group it is in, or itself inside the group that is open. Null when it lies outside of the open group, or is locked */
export function target(o) { if (!o) return null; let x = o, n = 0; while (n++ < 9 && (x.parent || null) !== (A.inG || null)) { const p = x.parent && M.byId(A.P, x.parent); if (!p) return A.inG ? null : x; x = p; } /* a press on a mask means what the mask is on, until the mask itself is selected */ if ((x.cut || (x.type === 'callout' && x.ar)) && !A.sel.includes(x.id)) { const o = objOf(A.P, x); if (o) return target(o); if (!A.inG) return x; } return x.locked && x !== o ? null : x; }
/** what lies under a point, as something that can be selected; after: go on behind this one */
let lastPart = null; export function pickAt(x, y, after) { let id = after ? lastPart || after : undefined; for (let i = 0; i < 24; i++) { const o = hit(A.P, A.t, x, y, A.media, id); if (!o) return null; const q = target(o); if (q && !(after && q.id === after && i < 20)) { lastPart = o.id; return q; } if (i && o.id === lastPart) return null; id = o.id; if (!i) lastPart = lastPart || o.id; } return null; }
/** opens a group, to work on its parts; part: what to select in it */
export function openGroup(g, part) { if (!g) return; A.inG = g.id; if (part) select([part.id]); else select([]); if (A.t < g.start || A.t >= g.end) seek(g.start + 0.001); redraw(); emit('ingroup'); }
/** back out of it, one step */
export function closeGroup() { const g = A.inG && M.byId(A.P, A.inG); A.inG = g ? g.parent || null : null; if (g) select([g.id]); else select([]); redraw(); emit('ingroup'); return !!g; }
/** double-click or double-tap at a point: opens the group there, with the part under the pointer selected */
export function dive(x, y) { const it = item(), g = M.isBox(it) ? it : it && cutsOn(A.P, it.id).reverse().find((m) => m.hold && A.t >= m.start && A.t < m.end && ((G) => { const r = (-G.rot * Math.PI) / 180, a = x - G.X, b = y - G.Y; return within(m.cut || m.ar, (a * Math.cos(r) - b * Math.sin(r)) / G.sc / G.hw, (a * Math.sin(r) + b * Math.cos(r)) / G.sc / G.hh); })(geom(A.P, m, A.t, A.media))); if (g) { A.inG = g.id; const p = pickAt(x, y); openGroup(g, p || undefined); return true; } if (A.inG && !pickAt(x, y)) { closeGroup(); return true; } return false; }
/* what is added while a group is open belongs to it, and stays where it was put */
hooks.adopt = (L) => { const g = M.byId(A.P, A.inG); if (!g) return; for (const i of L) { if (i.plate || i.caps || i.who || i.main || i.on || i.type === 'fx' || i.type === 'adj' || i.type === 'part' || i.type === 'nul' || i.type === 'light' || i.type === 'legacy') continue; rehome(i, g.id); if (i.end > g.end && i.start < g.end - 0.2) i.end = g.end; if (i.start < g.start && i.end > g.start + 0.2) i.start = g.start; } };
/** the middle of some items, before any camera, so that a group turns and grows around it */
hooks.middle = (L) => { const [W, H] = A.P.size, b = [1e9, 1e9, -1e9, -1e9]; for (const i of L) { if (i.on || i.stick) return [0.5, 0.5]; const t = Math.max(i.start, Math.min(i.end - 1e-3, A.t)), G = geom(A.P, { ...i, space: 'screen' }, t, A.media), r = (G.rot * Math.PI) / 180, w = (Math.abs(G.hw * Math.cos(r)) + Math.abs(G.hh * Math.sin(r))) * G.sc, q = (Math.abs(G.hw * Math.sin(r)) + Math.abs(G.hh * Math.cos(r))) * G.sc; b[0] = Math.min(b[0], G.X - w); b[1] = Math.min(b[1], G.Y - q); b[2] = Math.max(b[2], G.X + w); b[3] = Math.max(b[3], G.Y + q); } return b[2] > b[0] ? [M.r3((b[0] + b[2]) / 2 / W), M.r3((b[1] + b[3]) / 2 / H)] : [0.5, 0.5]; };
/* the way back, over the picture */
let bar; export function mountGroup() { bar = h('div.grpb', { style: { display: 'none' } }); return bar; }
export function drawGroup() { if (!bar) return; const g = A.inG && A.P && M.byId(A.P, A.inG); if (A.inG && !g) A.inG = null; const was = bar.style.display === 'none'; bar.style.display = g && !A.deck && !A.big ? '' : g && !A.deck ? '' : 'none'; if (!g) return; fill(bar, btn('Back', closeGroup, 'ghost', 'back'), h('span', null, icon(g.type === 'group' ? 'group' : 'layers'), 'Inside ' + nameOf(g))); if (was) enter(bar, 'rise'); }
for (const n of ['sel', 'change', 'open', 'ingroup', 'tools', 'space']) on(n, drawGroup); on('open', () => { A.inG = null; drawGroup(); });
on('ingroup1', (g, part) => openGroup(g, part)); on('outgroup', closeGroup); void items; void commit;
