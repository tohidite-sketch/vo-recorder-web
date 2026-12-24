// What differs between a browser tab, an iPad home-screen app, an Android tablet and the Windows app.
export const VERSION = '2.9.1';
export const os = /android/i.test(navigator.userAgent) ? 'android' : /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : 'desktop';
let mem = null; const get = (k) => { try { return localStorage.getItem(k); } catch { return mem; } }, put = (k, v) => { mem = v; try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
export const uiPref = () => get('dc2-ui') || 'auto';
if (get('dc2-mouse') === '1') { put('dc2-mouse', null); put('dc2-ui', 'mouse'); }
export function applyUI(v) { if (v) put('dc2-ui', v === 'auto' ? null : v); const p = uiPref(), t = p === 'auto' ? os !== 'desktop' || matchMedia('(pointer:coarse)').matches : p === 'touch'; document.documentElement.dataset.ui = t ? 'touch' : 'mouse'; document.documentElement.dataset.os = os; }
/** hand a finished file to the person, whichever way this device allows */
export async function saveFile(blob, name, o = {}) {
  if (window.dcNative && window.dcNative.save) { const p = await window.dcNative.save(name, await blob.arrayBuffer()); return p ? 'Saved to ' + p : 'Saved.'; }
  if (window.DCAndroid) { const ty = blob.type || 'application/octet-stream', id = (o.over && window.DCAndroid.beginOver && window.DCAndroid.beginOver(name)) || window.DCAndroid.begin(name, ty); if (!id) throw new Error('This tablet would not create the file. Check that it has free space.'); const n = 786432; for (let i = 0; i < blob.size; i += n) { const u = new Uint8Array(await blob.slice(i, i + n).arrayBuffer()); let b = ''; for (let j = 0; j < u.length; j += 32768) b += String.fromCharCode(...u.subarray(j, j + 32768)); if (!window.DCAndroid.chunk(id, btoa(b))) throw new Error('The file could not be written. Check that the tablet has free space.'); } const w = window.DCAndroid.end(id, false); if (!w) throw new Error('The file could not be finished.'); return 'Saved in ' + w; }
  if (window.claude && window.claude.use) { try { const d = await window.claude.use('downloads'); await d.save({ filename: name, data: blob }); return 'Saved to your downloads.'; } catch (e) { if (e && /cancel|declin|denied/i.test(e.message || '')) throw new Error('Saving was cancelled.'); } }
  if (os !== 'desktop' && navigator.canShare) { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'Done.'; } catch (e) { if (e.name === 'AbortError') throw new Error('Saving was cancelled.'); } } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'Saved to your downloads.';
}
export const installable = () => !window.DCAndroid && !window.dcNative && 'serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname);
