// A hidden copy of the editor that only draws parts of the finished video (the Windows app opens several).
import { Media } from './media.js';
import { encodePart, keepPart } from './export.js';
import { filesOf } from '../ui/state.js';
export async function help(id) {
  const N = window.dcNative, say = (m) => N.rwTell({ id, ...m }); try { const J = await N.rwJob(), P = JSON.parse(J.P), media = new Media(() => {}); media.scope = J.id; media.P = P; const run = async (p) => { let last = 0; const r = await encodePart(P, media, J.height, p.from, p.to, { onFrame: (n) => { if (n - last > 4) { last = n; say({ type: 'at', n }); } } }); if (!(await keepPart(media, p, r))) throw new Error('no room to keep a finished part'); say({ type: 'done' }); };
    N.onRwJob((m) => { if (m.part) run(m.part).catch((e) => say({ type: 'error', msg: String((e && e.message) || e) })); }); await media.load(filesOf(P)); await document.fonts.ready; say({ type: 'ready' }); } catch (e) { say({ type: 'error', msg: String((e && e.message) || e) }); }
}
