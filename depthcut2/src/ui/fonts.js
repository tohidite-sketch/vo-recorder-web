// The Font menu: every typeface shown in its own look, with the words that were typed. Recently used ones come first.
import { A } from './state.js';
import { h, fill, icon, ib, toast, finger, leave } from './dom.js';
import { FONTS, FONTMAP, ensureFont, nearW, isHindi, hasHindi, OWN, addOwn, ownName, ownFonts } from '../pack/fonts.js';
import { store } from '../io/media.js';
const KEEP = 'dc2-fonts', NW = { 100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };
export const weightNames = (f) => Object.fromEntries(((FONTMAP[f] && FONTMAP[f].w) || [400, 700]).map((w) => [w, NW[w] || w]));
let recent = []; try { recent = JSON.parse(localStorage.getItem(KEEP) || '[]').filter((x) => typeof x === 'string').slice(0, 8); } catch { /* private window */ }
export function usedFont(f) { recent = [f, ...recent.filter((x) => x !== f)].slice(0, 8); try { localStorage.setItem(KEEP, JSON.stringify(recent)); } catch { /* only for now */ } }
/* ---- the person's own files: kept on this device for every project, and inside each project that uses one ---- */
const MINE = 'myfonts/'; let mine = null;
export async function myFonts() { if (!mine) mine = ((await store.keys('files')) || []).filter((k) => String(k).startsWith(MINE)).map((k) => String(k).slice(MINE.length)); return mine; }
async function wake(file) { const n = ownName(file); if (FONTMAP[n]) return n; const b = await store.get('files', MINE + file); if (!b) return null; try { return await addOwn(file, b); } catch { return null; } }
async function intoProject(n) { const o = ownFonts().find((x) => x.n === n); if (!o || (A.P.fonts || {})[n]) return; const b = await store.get('files', MINE + o.file); if (!b) return; A.P.fonts = { ...(A.P.fonts || {}), [n]: o.file }; await A.media.add(o.file, b); }
async function bring(files) { let last = null; for (const f of files) { if (!OWN.test(f.name)) { toast('Choose a font file: .ttf, .otf or .woff2.'); continue; } try { last = await addOwn(f.name, f); await store.put('files', MINE + f.name, f); mine = [...new Set([...(await myFonts()), f.name])]; } catch { toast(`“${f.name}” is not a font this device can read.`); } } return last; }

/** what the menu writes in every typeface */
const sample = (it) => (it && it.text ? it.text.replace(/\*/g, '').split('\n').map((x) => x.trim()).filter(Boolean)[0] || '' : '').slice(0, 34);
let pop = null; const shut = () => { if (!pop) return; const p = pop; pop = null; p.off(); leave(p); }; export const closeFonts = shut;
/** get() gives the text item, set(name) puts a typeface on it */
export function fontMenu(at, get, set, now) {
  if (pop) return shut(); const it = get(), words = sample(it), hin = isHindi(words), list = h('div.fls'), tabs = h('div.ftb'), find = h('input.nf.wide', { type: 'search', placeholder: 'Find a font', 'aria-label': 'Find a font', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') shut(); }, oninput: () => draw() }), inp = h('input', { type: 'file', accept: finger() ? '' : '.ttf,.otf,.woff2,.woff', multiple: true, style: { display: 'none' }, onchange: async () => { const n = await bring([...inp.files]); inp.value = ''; if (n) { draw(); choose(n); } } });
  const eye = new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { eye.unobserve(x.target); show(x.target); } }, { root: list, rootMargin: '300px 0px' });
  const show = (e) => { const f = e.dataset.f, no = hin && !hasHindi(f), t = no || !words ? f : words, w = nearW(f, 600), b = e.querySelector('b'); const p = ensureFont(f, w, false, t); b.textContent = t; const on = () => { b.style.fontFamily = `"${f}",sans-serif`; b.style.fontWeight = w; b.classList.add('in'); }; p ? p.then(on) : on(); };
  const row = (f) => { const no = hin && !hasHindi(f), e = h('button.frw', { type: 'button', data: { f }, cls: now() === f ? 'on' : '', 'aria-label': f, onclick: () => choose(f) }, h('b', null, f), h('small', null, f, no && h('i', null, 'No Hindi letters'))); eye.observe(e); return e; };
  const choose = async (f) => { if (FONTMAP[f] && FONTMAP[f].own) await intoProject(f); usedFont(f); set(f); for (const e of list.querySelectorAll('.frw')) e.classList.toggle('on', e.dataset.f === f); };
  const draw = () => {
    if (!pop) return; const q = find.value.trim().toLowerCase(), own = ownFonts().map((o) => o.n); let G = [...FONTS.map(([g, L]) => [g, L.map((x) => x[0])]), ['My fonts', own]]; if (hin) { const all = G.flatMap((g) => g[1]).filter((f, i, a) => a.indexOf(f) === i), H = all.filter(hasHindi); G = [['Hindi', [...FONTS.find((g) => g[0] === 'Hindi')[1].map((x) => x[0]), ...H.filter((f) => !FONTS.find((g) => g[0] === 'Hindi')[1].some((x) => x[0] === f))]], ...G.filter((g) => g[0] !== 'Hindi')]; } const R = recent.filter((f) => FONTMAP[f]); if (R.length) G.unshift(['Recently used', R]);
    const out = []; if (q) { const L = [...new Set(G.flatMap((g) => (g[0].toLowerCase().includes(q) ? g[1] : g[1].filter((f) => f.toLowerCase().includes(q)))))]; out.push(...(L.length ? L.map(row) : [h('div.empty', null, 'No font by that name.')])); }
    else for (const [g, L] of G) { if (!L.length && g !== 'My fonts') continue; out.push(h('h5', { data: { g } }, g)); out.push(...L.map(row)); if (g === 'My fonts') out.push(h('button.frw.add', { type: 'button', onclick: () => inp.click() }, icon('plus'), h('span', null, 'Add a font file', h('small', null, 'It is saved with the project')))); }
    fill(tabs, ...(q ? [] : G.map(([g]) => h('button', { type: 'button', data: { g }, onclick: () => { const e = list.querySelector(`h5[data-g="${g}"]`); if (e) list.scrollTop = e.offsetTop - list.offsetTop; } }, g === 'Recently used' ? 'Recent' : g)))); fill(list, out); mark();
  };
  const mark = () => { let g = null; for (const e of list.querySelectorAll('h5')) if (e.offsetTop - list.offsetTop <= list.scrollTop + 30) g = e.dataset.g; for (const b of tabs.children) { const on = b.dataset.g === g; if (on && !b.classList.contains('on')) tabs.scrollLeft = b.offsetLeft - tabs.offsetLeft - 40; b.classList.toggle('on', on); } }; list.addEventListener('scroll', mark, { passive: true });
  pop = h('div.fpop', { role: 'dialog', 'aria-label': 'Fonts' }, h('div.fhd', null, find, ib('x', 'Close', shut)), tabs, list, inp); document.getElementById('layer').append(pop); const r = at.getBoundingClientRect(), w = pop.offsetWidth, H = pop.offsetHeight; pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.bottom + 6)) + 'px';
  const out = (e) => { if (pop && !pop.contains(e.target) && !at.contains(e.target)) shut(); }, key = (e) => { if (e.key === 'Escape' && pop) { e.stopPropagation(); shut(); } }; addEventListener('pointerdown', out, true); addEventListener('keydown', key, true); pop.off = () => { removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); eye.disconnect(); };
  draw(); myFonts().then(async (L) => { await Promise.all(L.map(wake)); if (pop && L.length) { const y = list.scrollTop; draw(); list.scrollTop = y; } }); if (!finger()) find.focus({ preventScroll: true });
}
/** the button in the panel: the name of the typeface, in its own look */
export function fontButton(label, get, name, set) { const f = name(); ensureFont(f, nearW(f, 600), false); const b = h('button.sel.fbt', { type: 'button', 'aria-label': label + ': ' + f, onclick: (e) => fontMenu(e.currentTarget, get, set, name) }, h('span', { style: { fontFamily: `"${f}",sans-serif`, fontWeight: nearW(f, 600) } }, f), icon('down')); return h('div.pk', null, h('span', null, label), b); }
