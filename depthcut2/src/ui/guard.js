// Keeps the work when the app is closed by the device: notices a crash, watches the storage, and says so plainly.
import { A, keep, emit, mend } from './state.js';
import { health, awake } from '../io/media.js';
import { save, native, inClaude } from './saving.js';
import { h, btn, dialog } from './dom.js';
import { setLight } from '../io/proxy.js';
import { os } from '../platform.js';
const K = 'dc2-open', put = (v) => { try { if (v) localStorage.setItem(K, JSON.stringify(v)); else localStorage.removeItem(K); } catch { /* private window */ } }, read = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch { return null; } };
const was = read(); let doing = null; put(null);
/** what the app was doing when it was closed without a word, or null */
export const crashed = was && Date.now() - was.t < 7 * 864e5 ? was : null;
/* on the screen: marked. Put away by hand: the mark goes. So a mark that is still there means that it was closed in the middle of work */
const mark = () => put(!document.hidden && A.P ? { id: A.id, name: A.P.name, t: Date.now(), doing } : null);
/** heavy work, so that after a crash the app knows what was going on */
export async function during(what, f) { doing = what; mark(); try { return await f(); } finally { doing = null; mark(); } }
/** the same for work that reports its start and its end */
export const working = (what) => { doing = what; mark(); };
let told = false; if (crashed && /light copy/.test(crashed.doing || '')) setLight(false);
/** what the list of projects says at the top */
export function notes(open) { const o = []; if (crashed && !told) { const at = new Date(crashed.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); o.push(h('div.safe', null, h('p', null, h('b', null, `Depth Cut closed by itself at ${at}`), crashed.doing ? ` while ${crashed.doing}.` : '.', ` “${crashed.name}” was kept.`, /light copy/.test(crashed.doing || '') ? ' Light copies are now off. You can turn them on again in Settings.' : ''), btn('Open it', () => { told = true; open(crashed.id); }, 'key'))); } if (inClaude) o.push(h('div.safe', null, h('p', null, h('b', null, 'You are using Depth Cut inside Claude.'), ' Projects here can disappear, because Claude’s page storage can be emptied at any time. ', os === 'ios' ? 'Use the app from your home screen instead, or save every project to Files.' : 'Use the installed app instead, or save every project as a file.'))); return o; }
let shown = null;
function trouble() { if (native || shown || !(health.dead || health.full) || !A.P) return; const full = health.full, d = dialog('', h('h2', null, full ? 'This device has no room left' : 'Your last changes are not saved yet'), h('p', null, full ? 'The app cannot keep new files. Make room on the device, or save this project as a file now.' : 'The device stopped answering when the app tried to save. Save this project as a file now, then close the app fully and open it again.'), h('div.foot', null, btn('Later', () => d.close(), 'ghost'), btn('Save as a file', async () => { d.close(); await save(true); }, 'key'))); shown = d; d.addEventListener('close', () => setTimeout(() => (shown = null), 60000)); }
export function watch() {
  health.tell = () => { if (A.P && (health.dead || health.full || (A.media.late && A.media.late.size))) A.saved = false; emit('saved'); clearTimeout(watch.z); watch.z = setTimeout(trouble, 400); };
  setInterval(mark, 5000); document.addEventListener('visibilitychange', async () => { mark(); if (!document.hidden && A.P && (await awake()) && (!A.saved || A.media.late.size)) keep(true); }); addEventListener('pagehide', () => put(null)); setInterval(() => { if (A.P && !document.hidden && (!A.saved || A.media.late.size)) keep(true); }, 15000);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then((y) => y || navigator.storage.persist()).catch(() => {}); return mend();
}
