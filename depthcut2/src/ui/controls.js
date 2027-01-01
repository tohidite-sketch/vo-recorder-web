// The controls every panel is made of: numbers, switches, colours, choices, folding sections.
import { A, emit, commit, redraw } from './state.js';
import * as M from '../core/model.js';
import { h, icon, touch, tapped } from './dom.js';
import { track } from './keys.js';
import { waits } from '../render/parts.js';
/* while a slider is pulled the picture may be drawn lighter, and the small moving pictures wait */
addEventListener('pointerdown', (e) => { if (!e.target.matches || !e.target.matches('input[type=range]')) return; A.slide = waits.hold = true; const off = () => { A.slide = waits.hold = false; for (const n of ['pointerup', 'pointercancel', 'blur']) removeEventListener(n, off, true); redraw(); }; for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, off, true); }, true);
const L = { live: [] };
export const live = () => L.live; export const resetLive = () => (L.live = []);
/** press on a number box and pull sideways to change it; a plain click still lets you type */
function pullBox(n, get, p, go, done) {
  const per = Math.max(p.step, Math.min((p.max - p.min) / 400, p.step * 5)); n.title = 'Pull left or right to change it, or click to type'; n.addEventListener('pointerdown', (e) => {
    if (e.button || document.activeElement === n) return; const mouse = e.pointerType === 'mouse', x0 = e.clientX, y0 = e.clientY, id = e.pointerId, v = get(); let on = false; if (mouse) e.preventDefault();
    const mv = (q) => { if (q.pointerId !== id) return; const dx = q.clientX - x0; if (!on) { if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(q.clientY - y0) * 1.4) return; on = true; document.body.classList.add('pulling'); try { n.setPointerCapture(id); } catch { /* gone */ } } q.preventDefault(); const w = Math.round((v + dx * per * (q.shiftKey ? 5 : q.altKey ? 0.2 : 1)) / p.step) * p.step; go(M.r3(Math.max(p.hard || p.min === 0 ? p.min : -1e6, Math.min(p.hard ? p.max : 1e6, w)))); };
    const end = (q) => { if (q.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); document.body.classList.remove('pulling'); if (on) { n.blur(); const no = (z) => { z.preventDefault(); z.stopPropagation(); }; n.addEventListener('click', no, { once: true, capture: true }); setTimeout(() => n.removeEventListener('click', no, true), 60); done(); } else if (mouse && q.type === 'pointerup') n.focus(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}
/** a number: its name, slider, box, and (when it can move) a keyframe button */
export function num(name, p, get, put, o = {}) {
  if (!o.key && !o.apply && !o.nk) { const T = track(name, get, put, (v) => (typeof v !== 'number' || !isFinite(v) ? null : M.r3(v + p.step * 3) <= p.max ? M.r3(v + p.step * 3) : M.r3(v - p.step * 3))); if (T) { get = T.get; put = T.put; o = { ...o, key: T.key, toggle: T.toggle }; } }
  const k = p.pct ? 100 : 1, dec = p.pct ? 0 : p.step < 0.1 ? 2 : p.step < 1 ? 1 : 0, u = p.pct ? '%' : p.u || '', f = (v) => (Math.round(v * k * 10 ** dec) / 10 ** dec).toString() + (u ? (u === '°' ? '°' : ' ' + u) : ''), lg = p.log ? Math.log(p.max / p.min) : 0, to9 = (v) => (lg ? (Math.log(Math.max(p.min, v) / p.min) / lg) * 1000 : v), of9 = (v) => (lg ? Math.round((p.min * Math.exp((v / 1000) * lg)) / p.step) * p.step : v), pos = (v) => (lg ? to9(v) / 10 : ((v - p.min) / (p.max - p.min)) * 100), r = h('input', { type: 'range', min: lg ? '0' : String(p.min), max: lg ? '1000' : String(p.max), step: lg ? '1' : String(p.step), 'aria-label': name }), n = h('input.nf', { type: 'text', inputmode: 'decimal', 'aria-label': name + ' value' }), lb = h('label', { title: name }, name), zero = Math.max(0, Math.min(100, pos(p.min < 0 && p.max > 0 && !p.pct ? 0 : p.min)));
  const show = () => { const v = get(); if (document.activeElement !== n) n.value = f(v); r.value = to9(v); r.style.setProperty('--v', Math.max(0, Math.min(100, pos(v))) + '%'); r.style.setProperty('--z', zero + '%'); if (kb) { const s = o.key(); kb.className = 'kb ' + (s === 2 ? 'on' : s ? 'tr' : ''); } }, go = (v) => { put(v); redraw(); show(); }, kb = o.key ? h('button.kb', { type: 'button', 'aria-label': 'Keyframe ' + name, title: 'Add or remove a keyframe here', onclick: () => { o.toggle(); commit('Keyframe'); } }) : null, done = () => { if (o.apply) o.apply(); commit(o.label || name); };
  r.addEventListener('input', () => { let v = of9(+r.value), hit = false; if (p.snaps) { const tol = ((p.max - p.min) * 6) / Math.max(60, r.clientWidth), s = p.snaps.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)); if (Math.abs(s - v) <= tol) { v = s; hit = true; } } n.classList.toggle('snp', hit); go(v); }); r.addEventListener('change', () => { n.classList.remove('snp'); done(); }); r.addEventListener('dblclick', () => { if (p.d != null) { go(p.d); done(); } }); n.addEventListener('focus', () => n.select()); n.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') n.blur(); if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); go(M.r3(get() + (e.key === 'ArrowUp' ? 1 : -1) * p.step * (e.shiftKey ? 10 : 1))); n.value = f(get()); } }); n.addEventListener('change', () => { let v = parseFloat(n.value.replace(',', '.')); if (isFinite(v)) { v /= k; if (p.hard) v = Math.max(p.min, Math.min(p.max, v)); go(v); done(); } });
  pullBox(n, get, p, (v) => { go(v); n.value = f(get()); }, done); show(); L.live.push(show);
  /* with a finger there is no double-click on a slider: its name shows a small arrow back when it was changed */ if (touch() && p.d != null) { lb.classList.add('rs'); lb.addEventListener('click', () => { if (Math.abs(get() - p.d) > 1e-6) { go(p.d); done(); } }); const mark = () => lb.classList.toggle('ch0', Math.abs(get() - p.d) > 1e-6); mark(); L.live.push(mark); } return h('div.p.sc2', { cls: kb ? '' : 'nk' }, lb, r, n, kb);
}
export const plain = (name, p, o, q, x) => num(name, p, () => o[q], (v) => (o[q] = v), x);
export const tog = (name, v, f, sub) => { const e = h('button.tg', { type: 'button', role: 'switch', 'aria-checked': String(!!v), cls: v ? 'on' : '', onclick: () => f(!v) }, h('span', null, name, sub && h('small', null, sub)), h('i')); return e; };
export function color(name, v, f) {
  let cur = v; const T = track(name, () => cur, (x) => { cur = x; f(x); }, (x) => (/^#[0-9a-f]{6}$/i.test(x || '') ? (x.toLowerCase() === '#123456' ? '#654321' : '#123456') : null)); if (T) cur = v;
  const val = () => (T ? T.get() : v), i = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val()) ? val() : '#ffffff', 'aria-label': name, oninput: (e) => { if (T) T.put(e.target.value); else f(e.target.value); redraw(); see(); }, onchange: () => commit(name) }), kb = T && h('button.kb', { type: 'button', 'aria-label': 'Keyframe ' + name, title: 'Add or remove a keyframe here', onclick: () => { T.toggle(); commit('Keyframe'); } });
  const see = () => { if (!T) return; const s = T.key(); kb.className = 'kb ' + (s === 2 ? 'on' : s ? 'tr' : ''); const c = T.get(); if (document.activeElement !== i && /^#[0-9a-f]{6}$/i.test(c)) i.value = c; }; see(); if (T) L.live.push(see); return h('div.cl', { cls: T ? 'kyc' : '' }, h('span', null, name), i, kb);
}
const pairs = (m) => (Array.isArray(m) ? m : Object.entries(m));
export const chips = (map, v, f, c = '') => h('div.ch', { cls: c }, pairs(map).map(([k, n]) => h('button', { type: 'button', cls: k === v ? 'on' : '', 'aria-pressed': String(k === v), onclick: () => f(k) }, n)));
export const seg = (map, v, f) => h('div.seg', null, pairs(map).map(([k, n]) => h('button', { type: 'button', cls: String(k) === String(v) ? 'on' : '', onclick: () => f(k) }, n)));
/** longer help stands open for the first days with the app; after that it waits behind a small ? beside the title */
const runs = (() => { try { const L = localStorage; let n = +(L.getItem('dc2-runs') || 0); if (!n && Object.keys(L).some((k) => k.startsWith('dc2-'))) n = 9; L.setItem('dc2-runs', String(Math.min(99, n + 1))); return n; } catch { return 9; } })(), asked = new Set();
export const quiet = () => runs > 4;
export function sec(t, ...k) { const K = k.flat(9).filter(Boolean), e = h('section.sec', null, t && h('h4', null, t), K); if (!t) return e; const H = K.filter((x) => x.nodeType === 1 && x.matches('p.hint:not(.cred):not(.bad):not(.stay)') && x.textContent.length > 62); if (H.length && K.length > H.length) helps(e.firstChild, H, t); return e; }
/** puts a ? on a title that shows and hides its help */
export function helps(title, H, key) { if (!quiet()) return title; const b = h('button.hq', { type: 'button', title: 'What is this?', 'aria-label': 'Help: ' + key, 'aria-expanded': String(asked.has(key)), onclick: (e) => { e.preventDefault(); e.stopPropagation(); asked.has(key) ? asked.delete(key) : asked.add(key); see(); } }, '?'), see = () => { const on = asked.has(key); b.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); for (const x of H) x.classList.toggle('hid', !on); }; title.append(b); title.classList.add('hh'); see(); return title; }
/** a section that is nothing but help */
export const helpSec = (t, text) => { const p = hint(text), e = h('section.sec', null, h('h4', null, t), p); helps(e.firstChild, [p], t); return e; };
export const put = (o, q, label) => (v) => { o[q] = v; commit(label); };
/** a drop-down */
export const pickOne = (name, map, v, f, sub) => h('label.pk', null, h('span', null, name, sub && h('small', null, sub)), h('select.sel', { 'aria-label': name, onchange: (e) => f(e.target.value) }, Object.entries(map).map(([k, n]) => h('option', { value: k, selected: String(v) === k }, n))));
/** a section that folds; it remembers whether it was open */
const open = {}; export function fold(key, title, on, ...k) { const d = h('details.sec.fold', { open: open[key] ?? on }, h('summary', null, h('span', null, title), icon('down')), k); d.addEventListener('toggle', () => { open[key] = d.open; }); return d; }
export const unfold = (key) => { open[key] = true; };
export const gap = (px = 8) => h('div', { style: { height: px + 'px' } });
export const hint = (t) => h('p.hint', null, tapped(t));
export const text = (name, v, f, rows) => { const e = rows ? h('textarea.ta', { 'aria-label': name }) : h('input.nf.wide', { type: 'text', 'aria-label': name }); e.value = v || ''; e.addEventListener('input', () => { f(e.value); redraw(); }); e.addEventListener('change', () => commit(name)); e.addEventListener('keydown', (q) => { q.stopPropagation(); if (!rows && q.key === 'Enter') e.blur(); }); return e; };
/** a colour that can also be off */
export const colorOff = (name, v, d, f) => h('div', null, tog(name, !!v, (x) => { f(x ? d : ''); commit(name); }), v ? color('Colour', v, f) : null);
/** controls from a table: [key, label, 'rng'|'n'|'sel'|'col'|'colopt', …]. The two number kinds list their default in a different place. */
export function rows(T, o, label, redo) {
  return T.map((r) => { const [k, name, kind] = r, set = (v) => { o[k] = v; }, done = (v) => { set(v); commit(label || name); };
    if (kind === 'sel') return pickOne(name, r[3], o[k] ?? r[4], done);
    if (kind === 'txt') return h('div.tl', null, h('span', null, name), text(name, o[k] ?? r[3], set));
    if (kind === 'col') return color(name, o[k] ?? (r.length > 5 ? r[7] : r[3]), set);
    if (kind === 'colopt') return colorOff(name, o[k], '#ffd27a', set);
    const [, , , a, b, st] = r, d = kind === 'n' ? r[7] : r[6], u = kind === 'n' ? r[6] : r[7]; return num(name, { min: a, max: b, step: st, d, u: (u || '').trim() }, () => +(o[k] ?? d), set, { label });
  });
}
