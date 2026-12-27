// Keyframes for every slider and colour of an item. The panel does not say where a value is kept, so it is found out:
// the control sets another value for a moment, what changed in the item is looked up, and everything is put back.
import { A, commit } from './state.js';
import * as M from '../core/model.js';
let it = null; /** the item whose panel is being made */
export const bind = (x) => { it = x && x.k && !x.caps && !x.who ? x : null; }; export const bound = () => it;
const SKIP = new Set(['k', 'a', 'kn', 'id', 'type', 'name', 'start', 'end', 'trim', 'parent', 'space', 'in', 'out', 'caps', 'pcs', 'strokes', 'media', 'm3', 'map', 'rig', 'cb', 'who', 'clean', 'was', 'stick', 'on', 'fo', 'draw', 'shp', 'text', 'stagger', 'pivot', 'apSp', 'hiT', 'dr', 'crop', 'fr']), NOT = /(^|\.)(adur|odur|stag|sp|run|glowT|w|ps|spd|speed|dur|din|dout|at|outDur|seed|boil|n|weight|hiW|life|burst|stop|grav)$/, YES = /^(rep\.n|pt\.n|layers\.\d+\.(f|ar)\.(n|w))$/;
function leaves(o, p, out, deep) { for (const k in o) { if (!p && SKIP.has(k)) continue; const v = o[k], q = p ? p + '.' + k : k; if (typeof v === 'number' || (typeof v === 'string' && v.length < 40)) out.set(q, v); else if (v && typeof v === 'object' && deep < 5 && !(Array.isArray(v) && v.length > 12)) leaves(v, q, out, deep + 1); } return out; }
/** where a control keeps its value: 'look.glow', 'tx.track' … or null */
function find(get, put, other) {
  let was; const had = new Set(Object.keys(it)); try { was = leaves(it, '', new Map(), 0); const v = get(), n = other(v); if (n === v || n == null) return null; put(n); const now = leaves(it, '', new Map(), 0), d = []; for (const [q, x] of now) if (was.get(q) !== x) d.push(q); for (const q of was.keys()) if (!now.has(q)) d.push(q);
    for (const q of d) { if (was.has(q)) M.genPut(it, q, was.get(q)); else { const P = q.split('.'), o = P.slice(0, -1).reduce((x, k) => x && x[k], it); if (o) delete o[P.at(-1)]; if (P.length === 2 && !had.has(P[0]) && it[P[0]] && !Object.keys(it[P[0]]).length) delete it[P[0]]; } } if (get() !== v) put(v); /* it is kept outside of what was looked through: back as it was */ return d.length === 1 && now.get(d[0]) === n && (!NOT.test(d[0]) || YES.test(d[0])) ? d[0] : null; } catch { return null; }
}
const now = (o) => Math.max(o.start, Math.min(o.end, A.t)), near = (k) => Math.abs(k.t - A.t) < 1 / 120;
/** a value with its keyframe button: { get, put, key, toggle }, or null when it cannot have one */
export function track(name, get, put, other) {
  if (!it) return null; const o = it, path = find(get, put, other); if (!path) return null; const q = '~' + path, d = () => get();
  return { get: () => (o.k[q] ? M.trackAt(o, o.k[q], now(o), d()) : d()), put: (v) => { if (!o.k[q] && !(A.auto && A.t > o.start + 1 / 120)) return put(v); name_(o, q, name); M.setProp(o, q, M.frame(A.P, now(o)), v, { auto: A.auto, start: o.start }); if (!o.k[q]) put(v); }, key: () => (!o.k[q] ? 0 : o.k[q].some(near) ? 2 : 1), toggle: () => flip(o, q, name, d()) };
}
const name_ = (o, q, n) => { let x = o; for (const s of q.slice(1).split('.').slice(0, -1)) { if (x[s] == null) x[s] = {}; x = x[s]; if (typeof x !== 'object') break; } (o.kn = o.kn || {})[q] = n; };
/** adds the keyframe at the playhead, or takes it away */
export function flip(o, q, name, v0) { const tr = o.k[q] || (o.k[q] = []), k = tr.find(near); if (k) { tr.splice(tr.indexOf(k), 1); if (!tr.length) { M.genPut(o, q.slice(1), k.v); delete o.k[q]; if (o.kn) delete o.kn[q]; } return; } name_(o, q, name); tr.push({ t: M.frame(A.P, now(o)), v: tr.length ? M.trackAt(o, tr, now(o), v0) : v0, e: 'inout' }); tr.sort((a, b) => a.t - b.t); }
/** two keyframes at once: from one value to another */
export function sweep(o, path, name, a, b, t0, t1, e = 'inout') { const q = '~' + path; name_(o, q, name); o.k[q] = [{ t: M.r3(t0), v: a, e: 'inout' }, { t: M.r3(t1), v: b, e }]; }
export const saved = (l) => commit(l);
