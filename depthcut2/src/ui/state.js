// The open project, the selection and the undo history. Views redraw when told what changed.
import * as M from '../core/model.js';
import { convert, waiting } from '../core/convert.js';
import { Media, store } from '../io/media.js';
import { upgrade } from '../pack/upgrade.js';
import { keyModel, unkeyModel, poseTimes3, timeIn } from '../pack/model.js';
export const A = { P: null, id: null, t: 0, playing: false, sel: [], scene: false, tool: 'pick', auto: false, lockSc: false, safe: false, draft: false, tab: 'media', zoom: 90, media: null, h: [], hi: -1, dirty: true, saved: true, pen: { c: '#f2b705', w: 10, k: 'pen' } };
const subs = {}; export const on = (n, f) => (subs[n] = subs[n] || []).push(f); export const emit = (n, x) => (subs[n] || []).forEach((f) => f(x));
A.media = new Media((n) => { A.dirty = true; emit('media', n); });
export const redraw = () => { A.dirty = true; };
export const item = () => (A.sel.length === 1 ? M.byId(A.P, A.sel[0]) : null);
export const items = () => A.sel.map((i) => M.byId(A.P, i)).filter(Boolean);
export const sceneI = () => M.sceneAt(A.P, A.t);
export const sceneU = () => A.t - M.starts(A.P)[sceneI()];
export function select(ids, sc = false) { A.sel = ids; A.scene = sc && !ids.length; emit('sel'); A.dirty = true; }
export function seek(t, snap = true) { const s = M.starts(A.P), i = sceneI(); let a = 0, b = s.total; if (A.lockSc) { a = s[i]; b = s[i] + A.P.scenes[i].dur - 1e-3; } A.t = Math.max(a, Math.min(b, snap ? M.frame(A.P, t) : t)); A.dirty = true; emit('time'); }
/** record a finished change */
export function commit(label) { M.syncMain(A.P); const j = JSON.stringify(A.P); if (A.h[A.hi] && A.h[A.hi].j === j) return; A.h.length = A.hi + 1; A.h.push({ j, label, at: Date.now() }); if (A.h.length > 150) A.h.shift(); A.hi = A.h.length - 1; A.saved = false; emit('change', label); A.dirty = true; keep(); }
export function goStep(i) { if (i < 0 || i >= A.h.length) return; A.hi = i; A.P = A.media.P = JSON.parse(A.h[i].j); A.sel = A.sel.filter((x) => M.byId(A.P, x)); A.t = Math.min(A.t, M.total(A.P)); A.dirty = true; emit('change'); emit('sel'); keep(); }
export const undo = () => goStep(A.hi - 1), redo = () => goStep(A.hi + 1);
let kt = 0, lastV = 0; export function keep(now) { clearTimeout(kt); const f = async () => { if (!A.P) return; const id = A.id, j = JSON.stringify(A.P), t = Date.now(), th = A.thumb ? A.thumb() : null; const ok = await store.put('docs', 'p:' + id, { id, name: A.P.name, t, j, th, ...(A.file ? { file: A.file } : {}) }); if (t - lastV > 180000) { lastV = t; await store.put('docs', 'v:' + id + ':' + t, { t, j, name: A.P.name }); const ks = ((await store.keys('docs')) || []).filter((k) => String(k).startsWith('v:' + id + ':')).sort(); for (const k of ks.slice(0, -25)) store.del('docs', k); } A.saved = !!ok; emit('saved'); }; if (now) return f(); kt = setTimeout(f, 700); }
/** every file a project uses */
export const filesOf = (P) => [...new Set([...P.items.flatMap((i) => [i.type === 'image' && i.media, i.sh && i.sh.img, ...(i.was || []), i.look.tex && i.look.tex.startsWith('a:') && i.look.tex.slice(2), i.ov && String(i.ov.tex || '').startsWith('a:') && i.ov.tex.slice(2), ...((i.cb && i.cb.parts) || []).map((p) => p.img)]), P.voice && P.voice.media, P.main && P.main.media, ...(P.chars || []).flatMap((c) => ((c.cb && c.cb.parts) || []).map((p) => p.img))].filter(Boolean))];
export async function openProject(json, id, file) { if (A.P && !A.saved) await keep(true); const P = upgrade(convert(json)); A.P = P; A.id = id || M.uid('p'); A.media.reset(A.id); A.media.P = P; A.t = 0; A.playing = false; A.sel = []; A.scene = false; A.tool = 'pick'; A.lockSc = false; A.mode = null; A.solo = null; A.iso = false; A.brush = null; A.file = file || null; A.h = [{ j: JSON.stringify(P), label: 'Opened', at: Date.now() }]; A.hi = 0; lastV = 0; emit('open'); A.media.whole = false; await A.media.load([...filesOf(P), ...(P.files || [])]); A.dirty = true; emit('change'); keep(true); return { missing: missing(), waiting: json.format ? {} : waiting(P) }; }
export const missing = () => filesOf(A.P).filter((n) => !A.media.get(n));

/* ---- edits used by several views ---- */
export function add(it, label) { A.P.items.push(it); select([it.id]); commit(label); return it; }
export function newSpan() { const s = M.starts(A.P), i = sceneI(), e = s[i] + A.P.scenes[i].dur, t = A.t >= e - 0.3 ? s[i] : M.frame(A.P, A.t); return [M.t3(t), M.t3(e)]; }
export function removeSel() { if (!A.sel.length) return; const n = A.sel.length, g = new Set(A.sel); A.P.items.forEach((i) => { if (i.main && g.has(i.id) && A.P.main) A.P.main.off[i.scene] = 1; }); A.P.items = A.P.items.filter((i) => !g.has(i.id)); A.P.items.forEach((i) => { if (g.has(i.parent)) i.parent = null; }); select([]); commit(n > 1 ? `Deleted ${n} items` : 'Deleted an item'); }
let clip = null; export function copySel() { const L = items().filter((i) => !i.main); if (!L.length) return false; clip = { t: A.t, L: structuredClone(L) }; return true; }
export function paste() { if (!clip) return false; const dt = A.t - Math.min(...clip.L.map((i) => i.start)), map = {}; clip.L.forEach((i) => (map[i.id] = M.uid('i'))); const L = structuredClone(clip.L); L.forEach((i) => { i.id = map[i.id]; i.parent = map[i.parent] || (M.byId(A.P, i.parent) ? i.parent : null); M.shiftItem(i, dt); A.P.items.push(i); }); select(L.map((i) => i.id)); commit('Pasted'); return true; }
export function duplicate() { const c = clip; if (!copySel()) return; clip.t = 0; const L = structuredClone(clip.L), map = {}; L.forEach((i) => { map[i.id] = M.uid('i'); }); L.forEach((i) => { i.id = map[i.id]; i.parent = map[i.parent] || i.parent; if (!i.plate) { i.a.x += 0.02; i.a.y += 0.02; for (const q of ['x', 'y']) (i.k[q] || []).forEach((k) => (k.v += 0.02)); } A.P.items.push(i); }); clip = c; select(L.map((i) => i.id)); commit('Duplicated'); }
export function groupSel() { const L = items().filter((i) => !i.plate); if (L.length < 2) return false; const g = M.mkItem('group', Math.min(...L.map((i) => i.start)), Math.max(...L.map((i) => i.end)), { name: 'Group', pivot: [0.5, 0.5], stagger: 0, space: 'screen' }); A.P.items.push(g); L.forEach((i) => (i.parent = g.id)); select([g.id]); commit('Grouped'); return true; }
export function cutScene() { const i = M.splitScene(A.P, A.t); if (i < 0) return false; commit('Split the scene'); return true; }
export function cutAtMarkers() { let n = 0; for (const m of [...A.P.markers].sort((a, b) => a.t - b.t)) if (m.t > 0 && m.t < M.total(A.P) - 0.02 && M.splitScene(A.P, m.t) > 0) n++; if (n) commit(`Split at ${n} markers`); return n; }
export function pose() { const it = item(); if (it && it.m3 && !it.plate && A.tool3 !== 'layer') { const on = poseTimes3(it).some((t) => Math.abs(t - timeIn(it, A.t)) < 0.02); on ? unkeyModel(it, A.t) : keyModel(it, A.t, A.part3); commit(on ? 'Removed a 3D pose' : '3D pose'); return true; } if (it) { M.keysAt(it, A.t).length ? M.removePose(it, A.t) : M.addPose(it, M.frame(A.P, Math.max(it.start, Math.min(it.end, A.t)))); commit('Keyframe'); return true; } const c = A.P.scenes[sceneI()].cam, u = M.frame(A.P, sceneU()); if (c.on && (A.scene || A.tool === 'cam')) { M.keysAt(c, u).length ? M.removePose(c, u) : M.addPose(c, u, M.CAM); commit('Camera keyframe'); return true; } return false; }
