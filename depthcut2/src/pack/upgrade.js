// Fills in and checks everything the drawing library reads, whether a project comes from Depth Cut 1, from version 2.0 or from this one.
import * as D from './draw.js';
import { newModel, V0, P0 } from './model.js';
import { cutOut, syncMain, LOOK, TX } from '../core/model.js';
import { view_, setEnv } from './env.js';
const SH2 = { polygon: 'poly' }, OUT2 = { black: 'fadeblack', flash: 'fadewhite' };
const HL = { region: null, edge: 'glow', edgeC: '#ffd21f', edgeW: 8, ov: 'shine', ovC: '#ffffff', spot: 'none', at: 0, dur: 0, speed: 1, din: 0, dout: 0 };
export const mkHL = (o = {}) => ({ id: D.uid('h'), ...HL, ...o });
/** print dots from before are the same thing as the halftone effect, so they join the list of effects */
export function dotsToLayer(it) { const L = it.look; if (!L || !(L.half > 0) || (it.k && (it.k['~look.half'] || it.k['look.half']))) return; it.layers = [...(it.layers || []), { id: D.uid('f'), type: 'halftone', on: true, blend: 'source-over', amt: 1, f: { ...D.fxDefaults('halftone'), cell: L.half, mode: 'own' } }]; delete L.half; }
export function fixItem(it) {
  it.look = Object.assign(LOOK(), it.look);
  if (it.type === 'text') it.tx = Object.assign(TX(), it.tx);
  if (it.dr) it.dr = D.cleanDr(it.dr) || it.dr;
  if (it.type === 'shape' && !it.dr) { if (SH2[it.shape]) it.shape = SH2[it.shape]; if (it.shape !== 'pillar' && it.shape !== 'tree') { if (!it.sh) { it.sh = D.mkSh(it.shape === 'path' ? 'rect' : it.shape, { sw: +it.stroke || 0, sc: it.strokeC || '#ffffff', ...(it.asp ? { asp: it.asp } : {}), ...(it.radius ? { rad: Math.min(1, it.radius * 2) } : {}), ...(it.fill === false ? { fill: 'none' } : {}) }); for (const q of ['asp', 'stroke', 'strokeC', 'radius', 'fill', 'nodes']) delete it[q]; } else it.sh = D.cleanSh(it.sh, it.shape); } }
  if (it.type === 'fx') { if (!it.ov) it.ov = { kind: it.fx ? it.fx.k : 'grain', amt: it.fx ? it.fx.amt : 1, fin: 0, fout: 0 }; delete it.fx; it.ov = D.cleanOv(it.ov); }
  if (it.type === 'callout') it.co = D.cleanCo(it.co || {});
  if (it.type === 'mark') it.mk = D.cleanMk(it.mk || {});
  if (it.type === 'char') { it.cb = D.cleanCb(it.cb || {}); it.rig = D.cleanRig(it.rig || { kind: 'parts' }); }
  else if (it.rig) it.rig = D.cleanRig(it.rig);
  if (it.layers) it.layers = D.cleanFxs(it.layers);
  dotsToLayer(it);
  if (it.look.rough) it.look.rough = D.cleanEdge(it.look.rough);
  if (it.m3) { const m = newModel(it.m3); m.v = { ...V0, ...m.v }; for (const k in m.pt || {}) m.pt[k] = { keys: [], ...m.pt[k], v: { ...P0, ...m.pt[k].v } }; it.m3 = m; }
  if (it.hl) it.hl = it.hl.map((h) => mkHL(h));
  return it;
}
export function upgrade(P) {
  P.main = P.main || null; P.chars = P.chars || []; P.styles = P.styles || [];
  for (const s of P.scenes) { const o = s.out || {}; s.out = Object.assign(cutOut(), o, { type: OUT2[o.type] || o.type || 'cut' }); if (['left', 'right', 'up', 'down'].includes(o.dir) && !('edge' in o)) { s.out.tdir = o.dir; s.out.dir = 'auto'; } if (s.lights) s.lights = D.cleanLights(s.lights); }
  P.items.forEach(fixItem); syncMain(P); setEnv({ P }); for (const it of P.items) if (it.type === 'char') D.charSync(view_(it)); return P;
}
