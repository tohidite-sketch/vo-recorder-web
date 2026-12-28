// A mask with an outline of its own: it.cut = { cs: rows of points [x, y, x, y, …], b: the box around them, asp, of: the object it was made on, on: 1 when it lies in that object's own frame }.
// Points are counted in halves of the item's width and height from its middle. A row inside another one is a hole. An effect layer has the same in it.ar, with k: 'cut'.
import { shiftItem } from './model.js';
export const cutOf = (it) => (it ? it.cut || (it.ar && it.ar.k === 'cut' ? it.ar : null) : null);
/** the object a mask goes along with, when it is linked */
export const objOf = (P, it) => (it.fo && it.fo.id && cutOf(it) ? P.items.find((x) => x.id === it.fo.id) || null : null);
/** the masks that go along with an object */
export const cutsOn = (P, id) => P.items.filter((x) => x.fo && x.fo.id === id && cutOf(x));
export function boxOf(cs) { const b = [1e9, 1e9, -1e9, -1e9]; for (const c of cs) for (let i = 0; i < c.length; i += 2) { b[0] = Math.min(b[0], c[i]); b[1] = Math.min(b[1], c[i + 1]); b[2] = Math.max(b[2], c[i]); b[3] = Math.max(b[3], c[i + 1]); } return b[2] > b[0] ? b : [-1, -1, 1, 1]; }
export function outlineOf(g, C, hw, hh) { g.beginPath(); for (const c of C.cs) { for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i] * hw, c[i + 1] * hh) : g.moveTo(c[i] * hw, c[i + 1] * hh); g.closePath(); } }
export function within(C, u, v) { let r = false; for (const c of C.cs) for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) if (c[i + 1] > v !== c[j + 1] > v && u < ((c[j] - c[i]) * (v - c[i + 1])) / (c[j + 1] - c[i + 1]) + c[i]) r = !r; return r; }
/** a linked mask comes in, goes out and is on screen together with its object, and lies right above it */
export function keepUp(P) {
  for (const o of [...P.items]) { const L = cutsOn(P, o.id); if (!L.length) continue; for (const m of L) { const C = cutOf(m), s = C.sp, all = (f) => { f(m); for (const k of P.items) if (k.parent === m.id) f(k); }; if (s && (s[0] !== o.start || s[1] !== o.end)) { const a = o.start - s[0], b = o.end - s[1]; if (Math.abs(a - b) < 1e-3) all((x) => shiftItem(x, a)); else all((x) => { if (Math.abs(x.start - s[0]) < 0.02) x.start = o.start; if (Math.abs(x.end - s[1]) < 0.02) x.end = o.end; }); } C.sp = [o.start, o.end]; }
    /* an object that stands in the scene is sorted by its distance; at the same distance the order of the rows counts */ let at = P.items.indexOf(o); for (const m of L) { const own = P.items.filter((x) => x === m || x.parent === m.id), i = P.items.indexOf(m); if (m.type === 'callout') continue; if (i > at) { if (P.items.slice(at + 1, i).every((x) => own.includes(x) || L.includes(x) || L.some((q) => x.parent === q.id))) { continue; } } P.items = P.items.filter((x) => !own.includes(x)); at = P.items.indexOf(o); P.items.splice(at + 1, 0, ...own); } }
}
