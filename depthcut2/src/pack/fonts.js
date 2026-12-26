// The typefaces of the app. Every one of them is a file of the app itself (fonts/t), read the first time it is used and kept on the device.
import { TABLE } from './fonttable.js';
export const FONTS = TABLE.map(([g, L]) => [g, L.map(([f, w, it]) => [f, w, it])]);
export const FONTMAP = {}; const files = new Map(), own = new Map(), started = new Map(), done = new Set(); let tell = () => {};
for (const [g, L] of TABLE) for (const [f, w, it, sub, range, iw] of L) { FONTMAP[f] = { w, it: !!it, grp: g, hindi: sub.includes('d'), sub }; files.set(f, { s: f.toLowerCase().replace(/[^a-z0-9]+/g, '-'), w, it, sub, range, iw }); }
export const onFonts = (f) => (tell = f);
const RANGE = { l: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', e: 'U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF', d: 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF' };
const DEV = /[\u0900-\u097f\ua8e0-\ua8ff]/, EXT = /[\u0100-\u02ff\u1e00-\u1eff\u20a0-\u20ab\u20ad-\u20c0]/, CORE = new Set(['Montserrat', 'Hanken Grotesk']); /* their plain files belong to the app's own look and are in styles.css */
/** does this text need Hindi letters, and has the typeface got them? */
export const isHindi = (t) => DEV.test(t || ''); export const hasHindi = (f) => !!(FONTMAP[f] && (FONTMAP[f].hindi || own.has(f)));
/** tells the browser where the files of a typeface are. Nothing is read yet */
function declare(f) {
  if (started.has(f)) return; const F = files.get(f); if (!F || typeof FontFace === 'undefined') return; started.set(f, 1); const add = (sub, w, it) => { try { document.fonts.add(new FontFace(f, `url(fonts/t/${F.s}-${sub}-${F.range ? 'v' : w}${it ? 'i' : ''}.woff2)`, { weight: F.range ? F.range.join(' ') : String(w), style: it ? 'italic' : 'normal', unicodeRange: RANGE[sub], display: 'swap' })); } catch (e) { console.warn('font', f, e); } };
  for (const sub of F.sub) { for (const w of F.range ? [0] : F.w) if (!(CORE.has(f) && sub === 'l')) add(sub, w, 0); if (F.it && sub !== 'd') for (const w of F.range ? [0] : F.iw || F.w) add(sub, w, 1); if (F.it && sub === 'd' && F.iw) for (const w of F.iw) add(sub, w, 1); }
}
const ask = (t) => 'Aa' + (EXT.test(t) ? '₹ā' : '') + (DEV.test(t) ? 'कि' : ''), keyOf = (f, w, it, t) => [f, w, it ? 1 : 0, EXT.test(t) ? 1 : 0, DEV.test(t) ? 1 : 0].join('|');
/** reads what this text needs. The promise is over when it can be drawn */
export function ensureFont(f, w, it, text = '') {
  if (!f || typeof document === 'undefined' || !document.fonts) return null; const k = keyOf(f, w, it, text); if (done.has(k)) return null; if (started.get(k)) return started.get(k); declare(f);
  const p = document.fonts.load(`${it ? 'italic ' : ''}${w} 40px "${f}"`, ask(text)).then((L) => { done.add(k); if (L.length) tell(f); }).catch(() => { started.delete(k); /* no connection: asked again the next time it is drawn, but not at once */ done.add(k); setTimeout(() => done.delete(k), 15000); }); started.set(k, p); return p;
}
/** near enough to the wanted weight, from what the typeface has */
export const nearW = (f, w) => { const M = FONTMAP[f]; return !M || M.w.includes(+w) ? w : M.w.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)); };
/** everything the texts of a project need, for a finished picture */
export const fontsFor = (items) => Promise.all(items.flatMap((e) => { const L = [], T = e.text || '', x = e.tx; if (e.type === 'text' && x) { const t = e.caps ? e.caps.list.slice(0, 400).flatMap((l) => l.w.map((w) => w[0])).join('') : T; L.push(ensureFont(x.font, nearW(x.font, x.weight), x.italic, t)); if (x.hiF) L.push(ensureFont(x.hiF, nearW(x.hiF, x.hiW || 400), x.hiI, t)); } if (e.sh && e.sh.tfont) L.push(ensureFont(e.sh.tfont, e.sh.tw, false, e.sh.text || '')); return L; }).filter(Boolean));

/* ---- typefaces the person added: a file of the project ---- */
export const OWN = /\.(ttf|otf|woff2?|ttc)$/i;
export const ownName = (file) => file.replace(/^.*\//, '').replace(/\.\w+$/, '').replace(/[_]+/g, ' ').replace(/-(?=(regular|bold|black|medium|light|italic|semibold|variable)\b)/i, ' ').replace(/["\\]/g, '').trim() || 'My font';
export async function addOwn(file, blob) { const n = ownName(file); if (own.has(n)) return n; const f = new FontFace(n, await blob.arrayBuffer(), { weight: '100 900' }); await f.load(); document.fonts.add(f); own.set(n, { file, f }); FONTMAP[n] = { w: [400], it: false, grp: 'My fonts', own: true, sub: 'led' }; for (const k of [...done, ...started.keys()]) if (String(k).startsWith(n + '|')) { done.delete(k); started.delete(k); } tell(n); return n; }
export const ownFonts = () => [...own].map(([n, o]) => ({ n, file: o.file }));
