// Which layer is in front: drag a row up or down, or step it from the menus. The top of a list is the front.
import { A, commit, items, sceneI } from './state.js';
import * as M from '../core/model.js';
import { geom } from '../render/frame.js';
import { h, toast } from './dom.js';
import { nameOf, rowsOf } from './panels.js';
const kind = (it) => (it.caps || it.on ? '' : it.type === 'fx' ? 'fx' : it.plate ? 'plate' : 'front'), kidsOf = (g) => A.P.items.filter((k) => k.parent === g.id);
export const canMove = (it) => !!kind(it) && !it.locked;
/** put an item in a group, or take it out, without it moving on the screen */
export function rehome(it, pid) { if ((it.parent || null) === (pid || null)) return; keepPlace(it, () => { it.parent = pid || null; }); }
/** changes something about how an item stands, by f, and then puts it back where it was seen: place, size and turn */
export function keepPlace(it, f) {
  const P = A.P, t = Math.max(it.start, Math.min(it.end - 1e-3, A.t)), see = () => geom(P, it, t, A.media), was = see(), r5 = (v) => Math.round(v * 1e6) / 1e6, add = (q, d) => { it.a[q] = (it.a[q] ?? M.PROPS[q].d) + d; for (const k of it.k[q] || []) k.v += d; }, mul = (q, f) => { it.a[q] = (it.a[q] ?? M.PROPS[q].d) * f; for (const k of it.k[q] || []) k.v *= f; };
  f(); let now = see(); if (now.sc > 1e-6 && Math.abs(was.sc / now.sc - 1) > 1e-4) mul('sc', was.sc / now.sc); if (Math.abs(was.rot - now.rot) > 1e-3) add('rot', was.rot - now.rot);
  for (let i = 0; i < 4; i++) { now = see(); const ex = was.X - now.X, ey = was.Y - now.Y; if (Math.hypot(ex, ey) < 0.02) break; const e = 0.01; add('x', e); const a = see(); add('x', -e); add('y', e); const b = see(); add('y', -e); const ax = (a.X - now.X) / e, ay = (a.Y - now.Y) / e, bx = (b.X - now.X) / e, by = (b.Y - now.Y) / e, D = ax * by - bx * ay; if (Math.abs(D) < 1) break; add('x', (ex * by - bx * ey) / D); add('y', (ax * ey - ex * ay) / D); }
  for (const q of ['x', 'y', 'sc', 'rot']) { if (it.a[q] != null) it.a[q] = r5(it.a[q]); for (const k of it.k[q] || []) k.v = r5(k.v); }
}
/** move items next to another one: 'above' (in front of it), 'below' (behind it) or 'into' a group */
export function reorder(ids, bid, mode) {
  const P = A.P, B = M.byId(P, bid), L = ids.map((id) => M.byId(P, id)).filter((x) => x && x !== B && kind(x) === kind(B) && canMove(x)); if (!B || !L.length) return false; const sig = () => P.items.map((x) => x.id + (x.parent || '') + x.depth).join(), before = sig();
  if (kind(B) === 'plate') for (const it of L) { const D = rowsOf(M.homeOf(P, B)).filter((x) => x.plate && !x.main && x !== it), n = D.indexOf(B) + (mode === 'above' ? 0 : 1), near = D[n - 1], far = D[n]; it.depth = M.r3(near && far ? (near.depth + far.depth) / 2 : near ? near.depth + 0.5 : Math.max(-0.8, far.depth - 0.25)); P.items = P.items.filter((x) => x !== it); P.items.splice(far ? P.items.indexOf(far) + 1 : P.items.indexOf(near), 0, it); }
  else {
    const block = [...new Set(L.flatMap((x) => (x.type === 'group' ? [...kidsOf(x), x] : [x])))]; if (block.includes(B)) return false; const mv = P.items.filter((x) => block.includes(x)), grp = L.some((x) => x.type === 'group' || x.main), into = mode === 'into' && B.type === 'group' && !grp, T = grp && B.parent ? M.byId(P, B.parent) || B : B;
    if (kind(B) === 'front') for (const x of L) if (x.type !== 'group' && !x.main) rehome(x, into ? T.id : T.parent || null); const rest = P.items.filter((x) => !block.includes(x)), own = T.type === 'group' ? rest.map((x, i) => (x === T || x.parent === T.id ? i : -1)).filter((i) => i >= 0) : [rest.indexOf(T)]; rest.splice(mode === 'below' ? Math.min(...own) : Math.max(...own) + 1, 0, ...mv); P.items = rest;
  }
  if (sig() === before) return false; /* past a cut-out person by hand: that is meant */ for (const w of P.items.filter((x) => x.who)) for (const x of L) if (!x.plate && !x.main && x.start < w.end - 0.02 && x.end > w.start + 0.02) { const v = M.videoOf(P, w), n = P.items.indexOf(x); if (n < P.items.indexOf(w) && (!v || v.plate || n > P.items.indexOf(v))) x.bh = true; else delete x.bh; } commit(mode === 'into' ? 'Moved into the group' : 'Changed the order'); return true;
}
/** one step nearer (1) or farther (-1), or all the way (±2) */
export function step(d) { const L = items().filter(canMove); if (!L.length) return; for (const it of d > 0 ? L : [...L].reverse()) { const Z = rowsOf(sceneI()), who = Z.some((x) => x.who) && kind(it) === 'front', R = Z.filter((x) => kind(x) === kind(it) && (x.parent || null) === (it.parent || null) && !(who && (x.who || (!it.main && (x.main || !!x.bh !== !!it.bh))))), i = R.indexOf(it), to = Math.abs(d) > 1 ? (d > 0 ? 0 : R.length - 1) : i - d; if (who && i >= 0 && Math.abs(d) === 1 && (to < 0 ? it.bh : to >= R.length && !it.bh)) toast(`To put it ${it.bh ? 'in front of' : 'behind'} the person, turn “Behind the person” ${it.bh ? 'off' : 'on'} in the panel.`); if (i < 0 || to < 0 || to >= R.length || to === i) continue; reorder([it.id], R[to].id, d > 0 ? 'above' : 'below'); } }
/** lets a row of a list be dragged. With a finger only its handle drags, so the list can still be scrolled */
export function rowDrag(row, grab, it, list) {
  row.dataset.rid = it.id; if (!canMove(it)) return; const grip = grab.querySelector('.grip'); if (grip) grip.addEventListener('pointerdown', (e) => { e.stopPropagation(); go(e); });
  grab.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button || e.target.closest('button,input')) return; go(e); });
  function go(e) {
    const x0 = e.clientX, y0 = e.clientY, id = e.pointerId, ids = A.sel.includes(it.id) ? A.sel.filter((q) => { const o = M.byId(A.P, q); return o && kind(o) === kind(it) && canMove(o); }) : [it.id], grp = ids.some((q) => { const o = M.byId(A.P, q); return o.type === 'group' || o.main; }); let on = false, line, ghost, to = null, X = 0, Y = 0, raf = 0;
    const begin = () => { on = true; line = h('div.dropl'); ghost = h('div.dragg', null, ids.length > 1 ? `${ids.length} layers` : nameOf(it)); document.body.append(line, ghost); document.body.classList.add('ordering'); raf = requestAnimationFrame(roll); };
    const roll = () => { const b = list.getBoundingClientRect(), v = Y < b.top + 46 ? -(b.top + 46 - Y) / 6 : Y > b.bottom - 26 ? (Y - b.bottom + 26) / 6 : 0; if (v) { list.scrollTop += Math.max(-9, Math.min(9, v)); aim(); } raf = requestAnimationFrame(roll); };
    const aim = () => {
      list.querySelectorAll('.dropin').forEach((q) => q.classList.remove('dropin')); to = null; let best = null, all = [...list.querySelectorAll('[data-rid]')].map((el) => ({ el, it: M.byId(A.P, el.dataset.rid), b: el.getBoundingClientRect() })).filter((q) => q.it).map((q, i, L) => ({ ...q, top: q.b.top, bot: L[i + 1] && L[i + 1].b.top - q.b.bottom < 400 ? L[i + 1].b.top : q.b.bottom }));
      if (grp) all = all.filter((q) => !q.it.parent).map((q) => ({ ...q, bot: Math.max(q.bot, ...all.filter((k) => k.it.parent === q.it.id).map((k) => k.bot)) })); for (const q of all) { if (kind(q.it) !== kind(it) || ids.includes(q.it.id) || ids.includes(q.it.parent)) continue; const d = Y < q.top ? q.top - Y : Y > q.bot ? Y - q.bot : 0; if (!best || d < best.d) best = { ...q, d }; } if (!best) return void (line.style.display = 'none');
      const f = (Y - best.top) / Math.max(1, best.bot - best.top), G = best.it, kids = G.type === 'group' && all.some((k) => k.it.parent === G.id); let mode = f < 0.5 ? 'above' : 'below', B = G; if (G.type === 'group' && !grp) mode = f < 0.3 ? 'above' : f > 0.75 && !kids ? 'below' : 'into'; else if (G.parent && best.d > 8 && Y > best.bot) { B = M.byId(A.P, G.parent) || G; mode = 'below'; }
      to = { id: B.id, mode }; if (mode === 'into') { best.el.classList.add('dropin'); line.style.display = 'none'; return; } const r = list.getBoundingClientRect(), y = mode === 'above' ? best.top : best.bot; line.style.cssText = `left:${best.b.left + (B.parent ? 22 : 0)}px;width:${Math.min(r.right - best.b.left, best.b.width) - (B.parent ? 22 : 0)}px;top:${Math.max(r.top, Math.min(r.bottom, y)) - 1}px`;
    };
    const mv = (q) => { if (q.pointerId !== id) return; X = q.clientX; Y = q.clientY; if (!on) { if (Math.hypot(X - x0, Y - y0) < 5) return; begin(); } q.preventDefault(); ghost.style.transform = `translate(${X + 14}px,${Y + 8}px)`; aim(); }, key = (q) => { if (q.key === 'Escape') { q.stopPropagation(); q.preventDefault(); to = null; end(q); } };
    const end = (q) => { if (q.pointerId != null && q.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', stop); removeEventListener('twofingers', two); removeEventListener('keydown', key, true); if (!on) return; on = false; cancelAnimationFrame(raf); line.remove(); ghost.remove(); document.body.classList.remove('ordering'); list.querySelectorAll('.dropin').forEach((z) => z.classList.remove('dropin')); const no = (z) => { z.stopPropagation(); z.preventDefault(); }; addEventListener('click', no, true); setTimeout(() => removeEventListener('click', no, true), 0); if (to && reorder(ids, to.id, to.mode) && kind(it) === 'plate') toast(`${nameOf(it)} is now at depth ${it.depth}.`); }, stop = (q) => { if (q.pointerId === id) { to = null; end(q); } };
    const two = () => { to = null; end({}); }; addEventListener('twofingers', two); addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', stop); addEventListener('keydown', key, true);
  }
}
