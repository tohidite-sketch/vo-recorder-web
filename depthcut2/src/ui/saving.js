// Saving a project where the person wants it. In the Windows app: a project file, with copies of every imported file in a folder beside it.
import { A, on, emit, filesOf, keep } from './state.js';
import { saveFile, os } from '../platform.js';
import { pack } from '../io/bundle.js';
import { health } from '../io/media.js';
import { toast, dialog, h, btn, menu } from './dom.js';
const N = window.dcNative, clean = (s) => (s || 'Untitled').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Untitled', framed = window.parent !== window;
/** the page inside Claude: its storage can be emptied at any time */
export const inClaude = framed;
export const native = !!(N && N.pickSave), picker = !native && !framed && !window.DCAndroid && !!window.showSaveFilePicker, droid = !!(window.DCAndroid && window.DCAndroid.beginOver);
/** places that never let a page write into a file again: iPad, and the page inside Claude. The app itself keeps every change there */
export const loose = !native && !picker && !droid;
export const inFile = () => (A.file && A.fileJ === JSON.stringify(A.P));
const base = (p) => String(p).split(/[\\/]/).pop().replace(/\.depthcut$/i, '');
const names = () => [...new Set([...filesOf(A.P), ...(A.P.files || [])])].filter((n) => A.media.get(n) && A.media.get(n).blob);
let busy = false;
/** as: ask for the place again */
export async function save(as) {
  if (!A.P || busy) return false; busy = true; try {
    if (native) return await toFolder(as); if (picker) { let hd = !as && A.file && A.file.handle; if (!hd) { try { hd = await window.showSaveFilePicker({ suggestedName: clean(A.P.name) + '.depthcut', types: [{ description: 'Depth Cut project', accept: { 'application/octet-stream': ['.depthcut'] } }] }); } catch (e) { if (e.name === 'AbortError') return false; hd = null; } } if (hd && hd.requestPermission && (await hd.requestPermission({ mode: 'readwrite' })) !== 'granted') return false; if (hd) { const j = JSON.stringify(A.P), w = await hd.createWritable(); await w.write(pack(A.P, A.media, names())); await w.close(); A.file = { handle: hd, name: hd.name }; A.fileJ = j; keep(); emit('file'); toast(`Saved as ${hd.name}, with all its media inside.`); return true; } }
    if (droid) { const nm = !as && A.file && A.file.droid ? A.file.name : clean(A.P.name) + '.depthcut', j = JSON.stringify(A.P); if (as) toast('Making a separate copy.'); const w = await saveFile(pack(A.P, A.media, names()), nm, { over: !as }); A.file = { droid: true, name: nm }; A.fileJ = j; keep(); emit('file'); toast(w); return true; }
    const nm = !as && A.file && A.file.loose ? A.file.name : clean(A.P.name) + '.depthcut'; if (!as && A.file && A.file.loose) { await keep(true); emit('file'); toast(os === 'ios' ? 'Saved in the app. The copy in Files changes when you use “Update the copy in Files”.' : 'Saved in the app. Use “Save as a file” for a fresh file.'); return true; }
    return await toFile(nm);
  } catch (e) { toast('Not saved: ' + (e.message || e)); return false; } finally { busy = false; }
}
/** hand the project out as a file of its own. The name stays the same, so Files can offer to replace the older one */
async function toFile(nm) { const j = JSON.stringify(A.P); toast('Putting the project and its media in one file.'); const w = await saveFile(pack(A.P, A.media, names()), nm); A.file = { loose: true, name: nm }; A.fileJ = j; keep(); emit('file'); toast(w === 'Done.' ? 'The file is out. From now on Save keeps your work in the app.' : w); return true; }
export async function update() { if (busy) return; busy = true; try { await toFile((A.file && A.file.name) || clean(A.P.name) + '.depthcut'); } catch (e) { toast('Not saved: ' + (e.message || e)); } finally { busy = false; } }
/** the entries for saving, the same in the File menu and under the project's name */
export const saveItems = () => [{ t: 'Save', k: 'Ctrl+S', i: 'save', f: () => save() }, loose && A.file && A.file.loose && { t: os === 'ios' ? 'Update the copy in Files' : 'Save as a file', i: 'out', f: update }, { t: loose && !(A.file && A.file.loose) ? (os === 'ios' ? 'Save to Files' : 'Save as a file') : 'Save as a new copy', k: 'Ctrl+Shift+S', i: 'copy', f: () => save(true) }];
async function toFolder(as) {
  let p = !as && A.file && A.file.path; if (p && !(await N.canSave(p))) { toast('The folder of this project is gone. Choose a new place.'); p = null; } const fresh = !p; if (!p) { p = await N.pickSave(clean(A.P.name), (A.file && A.file.path) || ''); if (!p) return false; } if (fresh) { A.P.name = base(p); emit('change'); }
  const j = JSON.stringify(A.P); await N.saveProject(p, JSON.stringify(A.P)); const L = names().map((n) => ({ name: n, size: A.media.get(n).blob.size })), need = await N.needFiles(p, L); let i = 0;
  for (const n of need) { const a = A.media.get(n); emit('saving', { n, i: ++i, of: need.length }); if (a.src && (await N.copyIn(p, n, a.src, a.blob.size))) continue; const S = 8 << 20; for (let o = 0; o === 0 || o < a.blob.size; o += S) await N.putPart(p, n, o, new Uint8Array(await a.blob.slice(o, o + S).arrayBuffer()), o + S >= a.blob.size); }
  emit('saving', null); A.file = { path: p }; A.fileJ = j; keep(); emit('file'); toast(`Saved to ${p}${need.length ? `, with ${need.length} new file${need.length > 1 ? 's' : ''} copied beside it` : ''}.`); return true;
}
/** what the top bar says about where this project is */
export function whereText() { if (!A.file || A.file.loose) return native ? 'Not in a folder yet' : health.dead || health.full ? 'Not saved' : A.media.late.size ? `Saving ${A.media.late.size} file${A.media.late.size > 1 ? 's' : ''}` : A.saved ? (framed ? 'Kept in Claude only' : 'Saved on this device') : 'Saving'; const n = A.file.path ? A.file.path.split(/[\\/]/).slice(-3).join(' › ') : A.file.name; return inFile() ? n : n + ' (changed since)'; }
export function whereMenu(at) { menu(at, [...saveItems(), A.file && A.file.path && { t: 'Show it in its folder', i: 'folder', f: () => N.reveal(A.file.path) }]); }
/** the file on disk and the copy kept in the app differ */
export const askNewer = (file, kept) => new Promise((r) => { const T = (t) => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), d = dialog('', h('h2', null, 'Which one should open?'), h('p', null, `The file was saved ${T(file)}. The app kept later changes from ${T(kept)} that were not saved to the file.`), h('div.foot', null, btn('Open the file', () => { d.close(); r('file'); }, 'ghost'), btn('Open the later changes', () => { d.close(); r('kept'); }, 'key'))); d.stay = true; });
on('open', () => { A.fileJ = null; });
