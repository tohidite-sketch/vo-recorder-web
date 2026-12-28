// Following: an item goes along with another one, most often with a null, an invisible handle. Linking and unlinking never moves anything.
// it.fo = { id: what it follows, at: how that stood when they were linked, pos, rot, sc, dep: what it takes over }
import { KEY } from './look.js';
import { A, on, emit, commit, select, items, item, sceneI, newSpan } from './state.js';
import * as M from '../core/model.js';
import { base, geom, hit, half } from '../render/frame.js';
import { cutOf } from '../core/cut.js';
import { h, btn, icon, menu, toast, finger, touch, drag } from './dom.js';
import { sec, hint } from './controls.js';
import { nameOf, iconOf } from './panels.js';
import { keepPlace } from './order.js';
import { addMode, setMode } from './hands.js';
const WHAT = { pos: 'Position', rot: 'Turn', sc: 'Size', dep: 'Depth' }, F = () => A.P.size[0] * 1.3889, clampT = (x) => Math.max(x.start, Math.min(x.end - 1e-3, A.t));
const snap = (o) => { const b = base(A.P, o, clampT(o)), r = (v) => Math.round(v * 1e4) / 1e4; return { X: r(b.X), Y: r(b.Y), sc: r(b.sc), rot: r(b.rot), rx: r(b.rx), ry: r(b.ry), far: r(b.far) }; };
/** b can be followed by a: not itself, and nothing that already goes along with a */
export function canFollow(a, b) { if (!a || !b || a === b || b.type === 'fx' || b.type === 'adj' || b.type === 'part' || M.wide(a) || a.type === 'part' || a.ins || b.ins || b.caps || b.who || b.on || a.caps || a.who || a.on || a.main || a.type === 'legacy') return false; const seen = new Set(); let L = [b]; while (L.length) { const x = L.pop(); if (!x || seen.has(x.id)) continue; if (x === a) return false; seen.add(x.id); for (const id of [x.fo && x.fo.id, x.parent, x.fp && x.fp.id]) if (id) L.push(M.byId(A.P, id)); } return true; }
export const followers = (id) => A.P.items.filter((x) => x.fo && x.fo.id === id);
/** takes the link away; everything stays where it is now */
export function loosen(it) { if (!it.fo) return; { const C = cutOf(it), o = C && C.on && M.byId(A.P, it.fo.id); if (o) { const [a, b] = half(A.P, o, A.media), v = base(A.P, o, clampT(o)); it.size = M.r3(2 * a * v.kx); C.asp = M.r3((b * v.ky) / (a * v.kx)); C.on = 0; } } const t = clampT(it), was = base(A.P, it, t).far; keepPlace(it, () => { delete it.fo; const d = (was - base(A.P, it, t).far) / F(); if (Math.abs(d) > 1e-4) it.depth = M.r3((it.depth || 0) + d); }); }
export function follow(L, id, quiet) {
  const o = M.byId(A.P, id), ok = L.filter((x) => canFollow(x, o)); if (!ok.length) { if (!quiet) toast('These two cannot be linked: one of them already goes along with the other.'); return false; } for (const x of ok) { const old = x.fo; loosen(x); x.fo = { id, pos: 1, rot: 1, sc: 1, dep: 1, ...(old ? { pos: old.pos, rot: old.rot, sc: old.sc, dep: old.dep } : {}), at: snap(o) }; } if (quiet) return true;
  commit(ok.length > 1 ? `${ok.length} items follow ${nameOf(o)}` : 'Follow'); toast(ok.length > 1 ? `${ok.length} items follow ${nameOf(o)} now.` : `${nameOf(ok[0])} follows ${nameOf(o)} now.`); emit('sel'); return true;
}
export function unfollow(L) { const n = L.filter((x) => x.fo); n.forEach(loosen); if (n.length) { commit('Stopped following'); toast(n.length > 1 ? `${n.length} items are free again.` : `${nameOf(n[0])} is free again.`); emit('sel'); } }
on('removing', (gone) => { for (const x of A.P.items) if (!gone.has(x.id)) { if (x.fo && gone.has(x.fo.id)) loosen(x); if (x.fp && gone.has(x.fp.id)) keepPlace(x, () => { delete x.fp; if (x.k) delete x.k['~fp.p']; }); } for (const s of A.P.scenes) if (s.cam.fo && gone.has(s.cam.fo.id)) freeCam(s); });

/* ---- nulls ---- */
let count = () => A.P.items.filter((x) => x.type === 'nul').length + 1;
/** a null in the middle of these items, which then follow it; or one by itself */
export function addNull(L = []) {
  L = L.filter((x) => !x.plate && !x.who && !x.caps && !x.on && !x.main && x.type !== 'fx' && x.type !== 'legacy'); let [a, b] = newSpan(), x = 0.5, y = 0.5, depth = 0, space = 'world'; const [W, H] = A.P.size;
  if (L.length) { a = Math.min(...L.map((i) => i.start)); b = Math.max(...L.map((i) => i.end)); const Q = L.map((i) => base(A.P, i, clampT(i))), mid = (q) => (Math.min(...Q.map((v) => v[q])) + Math.max(...Q.map((v) => v[q]))) / 2; x = M.r3(mid('X') / W); y = M.r3(mid('Y') / H); space = L.every((i) => i.space === 'world') ? 'world' : 'screen'; const D = L.map((i) => i.depth || 0); depth = D.every((d) => Math.abs(d - D[0]) < 1e-3) ? D[0] : 0; }
  const n = M.mkItem('nul', a, b, { name: 'Null ' + count(), space, depth, size: Math.round(W * (finger() ? 0.085 : 0.055)), a: { x, y } }); A.P.items.push(n); if (!L.length) { n.space = 'screen'; keepPlace(n, () => { n.space = 'world'; }); } if (L.length) follow(L, n.id, true); select([n.id]); commit(L.length ? 'Null for the selected items' : 'Added a null');
  toast(L.length ? `${L.length} item${L.length > 1 ? 's follow' : ' follows'} this null. Move, turn or scale it, and they go along.` : 'A null: select anything else and press Follow to link it to this.'); emit('added'); return n;
}

/* ---- choosing what to follow ---- */
const here = (x) => A.t >= x.start - 1e-4 && A.t < x.end && !x.hidden;
export const choices = (L) => A.P.items.filter((o) => here(o) && L.some((x) => canFollow(x, o)) && !L.includes(o)).sort((a, b) => (b.type === 'nul') - (a.type === 'nul') || (b.type === 'group') - (a.type === 'group'));
/** the list, and the way to tap it on the picture */
export function followMenu(at, L = items()) {
  const C = choices(L), linked = L.filter((x) => x.fo); menu(at, [!A.space && C.length > 0 && { t: 'Tap it on the picture', i: 'target', f: () => pickOn(L) }, { t: L.length > 1 ? 'A new null for these' : 'A new null', i: 'nul', f: () => addNull(L) }, C.length > 0 && '-', ...C.slice(0, 14).map((o) => ({ t: nameOf(o), i: iconOf(o), on: L.every((x) => x.fo && x.fo.id === o.id), f: () => follow(L, o.id) })), linked.length > 0 && '-', linked.length > 0 && { t: 'Stop following', i: 'x', f: () => unfollow(linked) }]);
}
export const pickOn = (L) => { if (!L.length) return; setMode({ k: 'link', ids: L.map((x) => x.id) }); };
const cands = () => { const m = A.mode, L = m.ids.map((i) => M.byId(A.P, i)).filter(Boolean); return [L, choices(L)]; };
/** which of them is under a point: nulls first, because they are small */
function under(C, x, y, r) { let b = null; for (const o of C) if (o.type === 'nul') { const G = geom(A.P, o, A.t, A.media), d = Math.hypot(G.X - x, G.Y - y); if (d < Math.max(r, G.hw * G.sc) && (!b || d < b.d)) b = { o, d }; } if (b) return b.o; let id = null; for (let i = 0; i < 12; i++) { const o = hit(A.P, A.t, x, y, A.media, id); if (!o || (i && o.id === id)) break; if (C.includes(o)) return o; const g = o.parent && C.find((q) => q.id === o.parent); if (g) return g; if (id === o.id) break; id = o.id; } return null; }
let hot = null, wire = null;
addMode('link', {
  text: () => 'Tap what it should follow', done: false, free: true, leave() { hot = null; },
  down(e, x, y) { const [L, C] = cands(), o = under(C, x, y, 44 / S); if (!o) return void toast('Tap one of the outlined things.'); emit('mode', null); A.sel = L.map((q) => q.id); follow(L, o.id); },
  overlay(g, it, V) { S = V.S(); const [, C] = cands(); for (const o of C) outline(g, o, V, o === hot); },
});
let S = 1;
function outline(g, o, V, on_) { const c = quad(o, V); g.save(); g.lineWidth = on_ ? 4 : 2.5; g.strokeStyle = on_ ? KEY : '#7fd4ff'; g.fillStyle = on_ ? KEY + '30' : '#7fd4ff18'; g.beginPath(); c.forEach((p) => g.lineTo(...p)); g.closePath(); g.fill(); g.stroke(); tag(g, nameOf(o), c[0][0], Math.min(...c.map((p) => p[1])) - 8, on_ ? KEY : '#7fd4ff'); g.restore(); }
function tag(g, t, x, y, c) { t = t.length > 26 ? t.slice(0, 25) + '…' : t; g.font = '600 12.5px "Hanken Grotesk",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const w = g.measureText(t).width; g.fillStyle = '#16171ae0'; g.beginPath(); g.roundRect(x - 5, y - 14, w + 10, 19, 5); g.fill(); g.fillStyle = c; g.fillText(t, x, y); }
function quad(o, V) { const G = geom(A.P, o, A.t, A.media), r = (G.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), w = Math.max(G.hw * G.sc, 16 / V.S()), hh = Math.max(G.hh * G.sc, 16 / V.S()); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V.px(G.X + a * w * c - b * hh * s, G.Y + a * w * s + b * hh * c)); }

/* ---- the line that is pulled out of an item with the mouse or the pencil ---- */
const grip = (V) => { const it = item(); if (!it || touch() || A.playing || A.mode || A.tool !== 'pick' || it.locked || it.caps || it.who || it.on || it.main || M.wide(it) || it.type === 'part' || it.ins || it.plate || !here(it) || A.P.items.length < 2) return null; const q = quad(it, V), x = Math.max(...q.map((p) => p[0])), y = (Math.min(...q.map((p) => p[1])) + Math.max(...q.map((p) => p[1]))) / 2; return [x + 24, y]; };
/** pressed on the link handle: true when it was */
export function pull(e, sx, sy, V, toP) {
  const p = grip(V); if (!p || Math.hypot(p[0] - sx, p[1] - sy) > 13) return false; S = V.S(); const it = item(), C = choices([it]); let moved = false; const at = (dx, dy) => { wire = { a: p, b: [sx + dx, sy + dy] }; const [x, y] = toP([sx + dx, sy + dy]); hot = under(C, x, y, 20 / S); A.dirty = true; };
  drag(e, { slop: 4, move: (dx, dy) => { moved = true; at(dx, dy); }, cancel: () => { wire = hot = null; }, up: () => { const o = hot; wire = hot = null; A.dirty = true; if (!moved) return followMenu({ x: e.clientX, y: e.clientY }, [it]); if (o) follow([it], o.id); } }); return true;
}
export const overGrip = (sx, sy, V) => { const p = grip(V); return !!p && Math.hypot(p[0] - sx, p[1] - sy) < 13; };
const chain = (g, x, y, c, k = 1) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 4); g.strokeStyle = c; g.lineWidth = 1.8 * k; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(d * 3.1 * k - 4.2 * k, -2.6 * k, 8.4 * k, 5.2 * k, 2.6 * k); g.stroke(); } g.restore(); };
/** nulls, and the lines between what is linked */
export function drawLinks(g, V) {
  if (A.playing || A.space || A.deck) return; const L = A.P.items, mid = (o) => { const G = geom(A.P, o, clampT(o), A.media); return V.px(G.X, G.Y); };
  const line = (a, b, c) => { for (const [w, q] of [[4, '#0008'], [1.8, c]]) { g.strokeStyle = q; g.lineWidth = w; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.setLineDash([]); };
  for (const it of items()) { if (it.fo) { const o = M.byId(A.P, it.fo.id); if (o && here(o)) line(mid(it), mid(o), '#7fd4ff'); } for (const x of followers(it.id)) if (here(x)) { const p = mid(x); line(p, mid(it), KEY); g.fillStyle = KEY; g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); } }
  for (const o of L) if (o.type === 'nul' && here(o)) { const G = geom(A.P, o, A.t, A.media), p = V.px(G.X, G.Y), on_ = A.sel.includes(o.id), c = on_ ? KEY : '#ffb84d', r = Math.max(9, Math.min(60, (o.size / 2) * G.sc * V.S())), a = (G.rot * Math.PI) / 180; g.save(); g.translate(...p); g.rotate(a); for (const [w, q] of [[4, '#0009'], [1.8, c]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.rect(-r, -r, 2 * r, 2 * r); g.moveTo(-r * 0.55, 0); g.lineTo(r * 0.55, 0); g.moveTo(0, -r * 0.55); g.lineTo(0, r * 0.55); g.moveTo(0, -r); g.lineTo(0, -r - 6); g.stroke(); } g.restore(); if (!on_) tag(g, nameOf(o), p[0] - r, p[1] + r + 18, c); }
  const p = grip(V); if (p && !wire) { g.beginPath(); g.arc(p[0], p[1], 11, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#1b1c1e'; g.lineWidth = 1; g.stroke(); chain(g, p[0], p[1], '#1b1c1e', 0.85); }
  if (wire) { for (const o of choices(items())) outline(g, o, V, o === hot); for (const [w, q] of [[5, '#0009'], [2.4, KEY]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(...wire.a); g.lineTo(...wire.b); g.stroke(); } g.fillStyle = KEY; g.beginPath(); g.arc(...wire.b, 6, 0, 7); g.fill(); }
}
/* ---- in the panel ---- */
export function linkSec(it) {
  if (it.caps || it.who || it.on || it.main || it.type === 'fx' || it.type === 'legacy') return null; const o = it.fo && M.byId(A.P, it.fo.id), n = followers(it.id); if (!o && !n.length && it.type !== 'nul') return null;
  return sec(o ? 'Follows ' + nameOf(o) : 'Followed by', o && [h('div.ch.c4', null, Object.entries(WHAT).map(([k, t]) => h('button', { type: 'button', cls: it.fo[k] ? 'on' : '', 'aria-pressed': String(!!it.fo[k]), onclick: () => { const v = !it.fo[k]; const far = base(A.P, it, clampT(it)).far; keepPlace(it, () => { it.fo[k] = v ? 1 : 0; }); if (k === 'dep') { const d = (far - base(A.P, it, clampT(it)).far) / F(); it.depth = M.r3((it.depth || 0) + d); } commit('What it follows'); } }, t))), h('div.row', null, btn('Follow something else', (e) => followMenu(e.currentTarget, [it]), 'ghost', 'link'), btn('Stop following', () => unfollow([it]), 'ghost'))],
    n.length > 0 && [o && h('div.sub', null, 'Followed by'), h('div.keys', null, n.map((x) => h('button.keyb', { type: 'button', onclick: () => select([x.id]) }, nameOf(x))))], it.type === 'nul' && !n.length && hint('Nothing follows this null yet. Select something else and press Follow.'));
}
/* ---- the camera of the scene ---- */
export function camFollow(at) { const s = A.P.scenes[sceneI()], C = A.P.items.filter((o) => here(o) && !o.caps && !o.who && !o.on && o.type !== 'fx' && !o.plate).sort((a, b) => (b.type === 'nul') - (a.type === 'nul')); menu(at, [...C.slice(0, 14).map((o) => ({ t: nameOf(o), i: iconOf(o), on: !!s.cam.fo && s.cam.fo.id === o.id, f: () => { if (s.cam.fo) freeCam(s); s.cam.on = true; s.cam.fo = { id: o.id, at: snap(o), dep: true }; commit('The camera follows'); toast(`The camera goes along with ${nameOf(o)} now.`); } })), !C.length && { t: 'Add a null first', i: 'nul', f: () => addNull() }, s.cam.fo && '-', s.cam.fo && { t: 'Stop following', i: 'x', f: () => { freeCam(s); commit('The camera is free'); } }]); }
function freeCam(s) { const f = s.cam.fo, o = f && M.byId(A.P, f.id); delete s.cam.fo; if (!o || !f.at) return; const n = snap(o), add = (q, d) => { s.cam.a[q] = (s.cam.a[q] ?? M.CAM[q].d) + d; for (const k of s.cam.k[q] || []) k.v += d; }; add('x', n.X - f.at.X); add('y', n.Y - f.at.Y); if (f.dep !== false) add('z', (n.far - f.at.far) / F()); }
export { icon as _i }; void finger;
