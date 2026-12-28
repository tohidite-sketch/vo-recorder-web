// Finished scenes: making them ahead of time, playing them smoothly, and checking a single frame at full quality.
import { A, on, emit, sceneI, seek } from './state.js';
import * as M from '../core/model.js';
import { h, fill, btn, ib, dialog, toast } from './dom.js';
import { fmt } from './panels.js';
import { parts, makeParts, sceneState, loadParts, clearParts, sceneClip, stillFrame, outHeight, helperCount, signature, canExport } from '../io/export.js';
import { working } from './guard.js';
import { onLight, stopLight } from '../io/proxy.js';
import { saveFile } from '../platform.js';
/* ---- the small bar at the bottom that says what is being made ---- */
const chip = h('div.chipbar', { style: { display: 'none' } }); export function say(text, p, stop) { if (!chip.isConnected) document.getElementById('layer').before(chip); if (!text) { chip.style.display = 'none'; return; } chip.style.display = ''; if (chip.t !== text) { chip.t = text; fill(chip, h('span', null, text), h('div.pg', null, h('i')), stop && btn('Stop', stop, 'ghost')); } chip.querySelector('i').style.width = Math.round((p || 0) * 100) + '%'; }
onLight((j) => { working(j ? 'making a light copy of a video' : null); if (A.making) return; j ? say(`Making a lighter copy of ${j.name.length > 30 ? j.name.slice(0, 28) + '…' : j.name}${j.left ? ` (${j.left} more)` : ''}`, j.p, stopLight) : say(''); });

let states = [], st = 0; export const stateOf = (i) => states[i] || ''; export function refreshStates(now) { clearTimeout(st); const f = () => { if (!A.P) return; const n = A.P.scenes.map((_, i) => { try { return sceneState(A.P, A.media, i); } catch { return ''; } }); if (n.join() !== states.join()) { states = n; emit('states'); } }; now ? f() : (st = setTimeout(f, 250)); }
on('change', () => refreshStates()); on('media', () => refreshStates()); on('open', () => { states = []; drop(); loadParts(A.media).then(() => refreshStates(true)); });
/** make scenes now. list = scene numbers */
export async function makeScenes(list, done) {
  if (!canExport()) return toast('This device cannot write video files.'); if (A.making) return; if (A.playing) emit('stop'); const ac = new AbortController(), hh = outHeight(A.P), L = parts(A.P, A.media, hh, list), n = list.length, P = structuredClone(A.P); A.making = true; const t0 = performance.now(), name = n === 1 ? `Rendering “${A.P.scenes[list[0]].name}”` : `Rendering ${n} scenes`, shade = h('div.veil'); document.getElementById('app').append(shade); let wake = null; try { wake = await navigator.wakeLock.request('screen'); } catch {}
  try { say(name, 0, () => ac.abort()); await makeParts(P, A.media, L, { height: hh, signal: ac.signal, onProgress: (p) => say(name, p, () => ac.abort()) }); const s = (performance.now() - t0) / 1000; toast(n === 1 ? `Scene rendered${s > 2 ? ` in ${s < 60 ? Math.round(s) + ' s' : Math.round(s / 60) + ' min'}` : ''}. It plays smoothly now.` : `${n} scenes rendered. Exporting will reuse them.`); done && done(); } catch (e) { toast(e.name === 'AbortError' ? 'Stopped. Finished parts are kept.' : 'Could not render: ' + e.message); } finally { A.making = false; say(''); shade.remove(); if (wake) wake.release().catch(() => {}); refreshStates(true); A.dirty = true; }
}
export const changedScenes = () => { refreshStates(true); return A.P.scenes.map((_, i) => i).filter((i) => stateOf(i) !== 'ok'); };
export function makeChanged() { const L = changedScenes(); if (!L.length) return toast('Every scene is already rendered and up to date.'); return makeScenes(L); }
export async function forgetScenes() { drop(); await clearParts(A.media); refreshStates(true); toast('Rendered scenes cleared. The project itself is not changed.'); }

/* ---- smooth playback from finished scenes ---- */
const clips = new Map(), sigs = new Map(); /** the code of a scene, worked out once after each change */ const sigNow = (i) => { const k = A.ver + '|' + i + '|' + A.id + '|' + A.media.list().length, id = A.P.scenes[i].id, c = sigs.get(id); if (c && c.k === k) return c.v; const v = signature(A.P, A.media, i, outHeight(A.P)); if (sigs.size > 400) sigs.clear(); sigs.set(id, { k, v }); return v; }; let live = null; function drop() { for (const c of clips.values()) if (c.v) { c.v.pause(); URL.revokeObjectURL(c.v.src); } clips.clear(); live = null; }
function want(i) { if (i >= A.P.scenes.length || stateOf(i) !== 'ok') return null; const s = A.P.scenes[i], sig = sigNow(i), c = clips.get(s.id); if (c && c.sig === sig) return c; if (c && c.v) { c.v.pause(); URL.revokeObjectURL(c.v.src); } const n = { sig, v: null, from: 0 }; clips.set(s.id, n); if (clips.size > 8) { const k = clips.keys().next().value; if (k !== s.id) { const o = clips.get(k); if (o.v) { o.v.pause(); URL.revokeObjectURL(o.v.src); } clips.delete(k); } } sceneClip(A.P, A.media, i).then((r) => { if (!r) return; const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(r.blob); n.from = r.from; v.onloadeddata = () => (n.v = v); }).catch(() => {}); return n; }
let lastI = -1, lastT = 0; /** the finished picture for this moment of playback, when there is one */
export function clipAt(t) { if (A.iso || (A.solo && A.solo.size)) return null; const i = M.sceneAt(A.P, t); if (i !== lastI || Math.abs(t - lastT) > 0.5) { lastI = i; want(i + 1); } lastT = t; const c = want(i); if (!c || !c.v) return null; const v = c.v, u = Math.max(0, t - c.from); if (live && live !== v) live.pause(); live = v; if (Math.abs(v.currentTime - u) > 0.12) v.currentTime = Math.min(u, v.duration - 0.01); if (v.paused && !v.ended) v.play().catch(() => {}); return v.readyState >= 2 && !v.seeking && Math.abs(v.currentTime - u) < 0.2 ? v : null; }
export function clipsOff() { if (live) { live.pause(); live = null; } lastI = -1; }
on('open', () => (lastI = -1));

/* ---- one frame, exactly as in the finished video ---- */
export async function checkFrame() {
  if (A.making) return; if (A.playing) emit('stop'); const box = h('div.still'), info = h('p', null, 'Drawing it at full quality.'), d = dialog('still-d', h('h2', null, 'Frame check at ' + fmt(A.t)), box, info), P = structuredClone(A.P); let c = null, z = false; const go = async (t) => { A.making = true; try { c = await stillFrame(P, A.media, t); c.className = 'pic'; c.style.aspectRatio = `${c.width}/${c.height}`; show(); info.textContent = `${c.width} by ${c.height}, the same as in the exported video. Click the picture to see it at its real size.`; } catch (e) { info.textContent = 'This frame could not be drawn: ' + e.message; } A.making = false; A.dirty = true; }, show = () => { fill(box, c); box.classList.toggle('big', z); }; box.onclick = () => { z = !z; show(); }; let t = A.t; const step = (n) => { t = Math.max(0, Math.min(M.total(A.P) - 1 / A.P.fps, t + n / A.P.fps)); d.querySelector('h2').textContent = 'Frame check at ' + fmt(t); go(t); };
  d.querySelector('.dlg').append(h('div.foot', null, ib('prev', 'One frame back', () => A.making || step(-1)), ib('next', 'One frame on', () => A.making || step(1)), h('span.grow'), btn('Close', () => { d.close(); seek(t); }, 'ghost'), btn('Save this picture', () => c && c.toBlob(async (b) => { try { toast(await saveFile(b, `${A.P.name || 'Frame'} ${fmt(t).replace(':', '-')}.png`)); } catch (e) { toast(e.message); } }, 'image/png'), 'key', 'save'))); await go(t);
}
export const helpText = () => { const n = helperCount(); return n > 1 ? `${n} helpers work on it at the same time.` : ''; }; export const thisScene = () => makeScenes([sceneI()]);
