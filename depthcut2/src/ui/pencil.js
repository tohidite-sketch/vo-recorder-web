// The Apple Pencil: touches that Safari forgets to announce, and a small test that shows what the iPad reports.
import { h, btn, dialog, stylus } from './dom.js';
/** Safari sometimes sends the older touch events of the pencil without the newer ones. Then the newer ones are made from them */
export function helpPencil(el) {
  let seen = -1e9, own = null; el.addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType !== 'mouse') { seen = performance.now(); if (own) own = null; } }, true);
  const send = (type, t) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9071, pointerType: 'pen', isPrimary: true, clientX: t.clientX, clientY: t.clientY, screenX: t.screenX, screenY: t.screenY, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, pressure: type === 'pointerup' ? 0 : t.force || 0.5 })), mine = (e) => own && [...e.changedTouches].find((t) => t.identifier === own.id);
  el.addEventListener('touchstart', (e) => { const t = [...e.changedTouches].find((q) => q.touchType === 'stylus'); if (!t) return; const at = performance.now(); own = { id: t.identifier, t, on: false, over: false }; const me = own; setTimeout(() => { if (own !== me || seen > at - 90) { if (own === me) own = null; return; } me.on = true; send('pointerdown', me.t); if (me.now) send('pointermove', me.now); if (me.over) { send('pointerup', me.now || me.t); own = null; } }, 34); }, { passive: true });
  el.addEventListener('touchmove', (e) => { const t = mine(e); if (!t) return; own.now = t; if (own.on) send('pointermove', t); }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, (e) => { const t = mine(e); if (!t) return; own.now = t; if (own.on) { send('pointerup', t); own = null; } else own.over = true; }, { passive: true });
}
/** what the iPad says about one tap, in words that can be photographed */
export function pencilTest() {
  const L = [], out = h('pre.ptest', { 'aria-live': 'polite' }, 'Tap the box once with the Pencil.\nThen once with a finger.'), pad = h('div.ppad', null, 'Tap here'), t0 = performance.now(), p = (v) => (v == null ? '-' : Math.round(v)), put = (s) => { L.push(Math.round(performance.now() - t0) + ' ' + s); if (L.length > 16) L.shift(); out.textContent = L.join('\n'); };
  for (const n of ['pointerdown', 'pointerup', 'pointercancel']) pad.addEventListener(n, (e) => put(`${n.slice(7)} ${e.pointerType || 'none'} first ${e.isPrimary ? 1 : 0} button ${e.button} at ${p(e.clientX)},${p(e.clientY)} glass ${p(e.screenX)},${p(e.screenY)}`)); for (const n of ['touchstart', 'touchend', 'touchcancel']) pad.addEventListener(n, (e) => { const t = e.changedTouches[0]; put(`${n.slice(5)} touch ${(t && t.touchType) || '-'} ${t ? p(t.clientX) + ',' + p(t.clientY) : ''} fingers ${e.touches.length}`); }, { passive: true });
  pad.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); pad.addEventListener('click', () => put('click'));
  const vv = window.visualViewport, d = dialog('', h('h2', null, 'Pencil test'), h('p', null, 'It shows what this device reports. Take a screenshot of it.'), pad, out, h('p.hint', null, `Window ${innerWidth} by ${innerHeight}, page moved ${p(window.scrollY)}, ${vv ? p(vv.offsetTop) : '-'}. Pencil seen: ${stylus() ? 'yes' : 'no'}.`), h('div.foot', null, btn('Done', () => d.close(), 'key')));
}
