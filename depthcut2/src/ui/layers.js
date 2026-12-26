// Cut one picture into layers by distance, look at it moving, then put the layers on the timeline.
import { A, commit, select } from './state.js';
import * as M from '../core/model.js';
import { h, fill, btn, toast, dialog } from './dom.js';
import { num, gap } from './controls.js';
import { depthOf, cuts, layersOf, blobOf } from '../io/cut.js';
import { nameOf } from './panels.js';
export async function layersBox(it) {
  const a = A.media.get(it.media); if (!a || a.kind !== 'image') return toast('Only pictures can be cut into layers.'); let n = 3, soft = 0.3, deep = 1, D = null, L = [], T = [], raf = 0, busy = true, gone = false; const asp = a.h / a.w, pw = 640, ph = Math.max(80, Math.round(pw * asp)), c = h('canvas', { width: pw, height: ph, style: { width: '100%', borderRadius: '10px', display: 'block', background: '#111' } }), g = c.getContext('2d'), body = h('div'), foot = h('div.foot'), bar = h('i'), pg = h('div.capp', null, h('div.cpt', null, h('b', null, 'Working out the distances')), h('div.cpb', null, bar)), d = dialog('layd', h('h2', null, 'Cut into layers'), body, foot); d.onclose = () => { gone = true; cancelAnimationFrame(raf); };
  const depths = () => { const base = it.plate ? it.depth : it.depth, m = T.length; return L.map((_, k) => M.r3(Math.max(-0.7, base + (m ? ((m - k) / m) * 1.5 - 0.35 : 0) * deep))); };
  const draw = (now) => { raf = requestAnimationFrame(draw); if (!L.length) return; const Z = depths(), x = Math.sin(now / 1100) * 26 * 1, y = Math.cos(now / 1700) * 8; g.fillStyle = '#111'; g.fillRect(0, 0, pw, ph); L.forEach((q, k) => { const f = 1 / (1 + Z[k]), f0 = 1 / (1 + Z.at(-1)), s = 1.09; g.drawImage(q, -pw * (s - 1) * 0.5 - x * (f / f0), -ph * (s - 1) * 0.5 - y * (f / f0), pw * s, ph * s); }); };
  const work = () => { T = cuts(D, n); L = layersOf(a.el, D, T, pw, ph, soft); }, soon = () => { clearTimeout(soon.t); soon.t = setTimeout(work, 120); };
  const page = () => { fill(body, c, gap(12), num('Layers', { min: 2, max: 6, step: 1 }, () => n, (v) => { if (Math.round(v) !== n) { n = Math.round(v); soon(); } }), num('How deep', { min: 0.1, max: 3, step: 0.05, d: 1, u: '×' }, () => deep, (v) => (deep = v)), num('Soft edges', { min: 0, max: 1, step: 0.01, d: 0.3, pct: 1 }, () => soft, (v) => { soft = v; soon(); }), h('p.hint', null, 'What was hidden behind each layer is painted in. Small camera moves look best.')); fill(foot, btn('Cancel', () => d.close(), 'ghost'), btn('Cut it', make, 'key')); };
  async function make() {
    if (busy) return; busy = true; fill(foot, h('b', { style: { flex: 1 } }, 'Cutting')); await new Promise((r) => setTimeout(r, 40)); try {
      const k = Math.min(1, 2400 / Math.max(a.w, a.h)), w = Math.round(a.w * k), hh = Math.round(a.h * k), Q = layersOf(a.el, D, T, w, hh, soft), Z = depths(), base = String(it.media).replace(/\.\w+$/, ''), nm = nameOf(it), out = [], at = A.P.items.indexOf(it), names = (i) => (i === 0 ? 'far' : i === Q.length - 1 ? 'near' : Q.length === 3 ? 'middle' : 'layer ' + (i + 1));
      for (const [i, q] of Q.entries()) { const b = await blobOf(q), f = A.media.free(`${base} ${names(i)}.${b.type === 'image/webp' ? 'webp' : 'png'}`); await A.media.add(f, b); const o = structuredClone(it); Object.assign(o, { id: M.uid('i'), name: `${nm}, ${names(i)}`, media: f, depth: Z[i], space: 'world', was: undefined }); if (i) { o.look.shadow = 0; } o.look.card = false; delete o.rig; delete o.erase; delete o.hl; if (o.fr) o.crop = { ...o.fr }; if (o.look.key) o.look.key = null; out.push(o); }
      A.P.items.splice(at, 1, ...out); d.close(); select([out.at(-1).id]); commit('Cut into layers'); toast(`${out.length} layers. Move the camera, or drag them on the depth bar.`); } catch (e) { busy = false; page(); toast('This picture could not be cut: ' + (e.message || e)); }
  }
  fill(body, pg); fill(foot, btn('Cancel', () => d.close(), 'ghost'));
  try { D = await depthOf(a.el, a.w, a.h, (f) => (bar.style.width = Math.round(f * 100) + '%')); if (gone) return; work(); busy = false; page(); raf = requestAnimationFrame(draw); } catch (e) { if (gone) return; fill(body, h('p', null, 'The distances in this picture could not be worked out on this device. You can still cut it by hand: press Edit the photo, then Cut out.'), h('p.hint', null, String(e.message || e))); }
}
