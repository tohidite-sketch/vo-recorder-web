// Opens Depth Cut 1 projects (format 5 and earlier). Whatever this version cannot draw yet is kept, untouched, in item.v1 / scene.v1.
import { ease, clamp } from './ease.js';
import { FORMAT, KEYS, CAMK, PROPS, CAM, LOOK, TX, mkProject, mkScene, mkItem, cutOut, cleanPieces, r3 } from './model.js';

const GROUPS = { pos: ['x', 'y'], sc: ['sc'], rot: ['rot'], op: ['op'], blur: ['blur'], bri: ['bri'], tilt: ['rx', 'ry'], dz: ['dz'] };
const sv = (s, q) => (s == null || s[q] == null || isNaN(s[q]) ? PROPS[q].d : +s[q]);
export function groupsOf(g) {
  const p = Array.isArray(g.p) ? g.p.filter((x) => GROUPS[x]) : [];
  if (g._y) for (const n in GROUPS) if (!p.includes(n) && GROUPS[n].some((q) => g._y[q] != null && Math.abs(sv(g.s, q) - g._y[q]) > 1e-6)) p.push(n);
  return p;
}
function tracks(e) {
  const S = e.segs || [], k = {};
  for (const n in GROUPS) {
    const L = S.slice(1).filter((g) => groupsOf(g).includes(n)); if (!L.length) continue;
    for (const q of GROUPS[n]) {
      const tr = []; let cur = sv(S[0].s, q);
      L.forEach((g, i) => {
        const nb = L[i + 1] ? L[i + 1].t : e.end, d = Math.max(0.05, Math.min(+g.dur || 0.6, nb - g.t)), to = sv(g.s, q), last = tr[tr.length - 1];
        const flow = i > 0 && L[i - 1].glg && L[i - 1].glg[n]; if (!last || (g.t - last.t > 1e-6 && !flow)) tr.push({ t: g.t, v: cur });
        tr.push({ t: Math.max(g.t + d, (tr[tr.length - 1] || {}).t || 0), v: to, e: g.ease || 'inout', s: g.str ?? 0.5, ...(e.segs.some((x) => x.glg) && !(g.glg && g.glg[n]) ? { p: 1 } : {}) }); cur = to;
      });
      if (tr.some((x) => Math.abs(x.v - tr[0].v) > 1e-9)) k[q] = tr; else if (Math.abs(tr[0].v - sv(S[0].s, q)) > 1e-9) k[q] = tr;
    }
  }
  return k;
}
/** Depth Cut 1 started a scene's first camera move a little early and let its last one run on past the cut */
function flowKeys(d, i) { const s = d.shots[i], c = s.cam; if (s.flow === false || !c || !c.on || c.smooth || !c.keys || c.keys.length < 2) return c; const pv = i ? d.shots[i - 1].out : null, nx = i < d.shots.length - 1 ? s.out : null, on = (o) => (o && o.type && o.type !== 'cut' && o.type !== 'zoomarea' ? (+o.dur || 0.6) / 2 : 0), lead = s.flowLead == null ? 0.35 : +s.flowLead, L = on(pv) + lead, E = on(nx) + lead, K = c.keys.map((k) => ({ ...k })), f = K[1], l = K[K.length - 1]; if (!f.cut && f.t <= 0.5) { const e = f.t + (+f.dur || 0); f.t = Math.min(f.t, 0) - L; f.dur = e - f.t; } if (!l.cut && l.t + (+l.dur || 0) >= s.dur - 0.5) l.dur = Math.max(l.t + (+l.dur || 0), s.dur) + E - l.t; return { ...c, keys: K }; }
/** a camera with a choice at every gap: wait there (Hold), or flow on into the next move (Glide) */
function gliding(c, o) {
  const K = c.keys, n = K.length, v = (k, q) => (k[q] == null ? CAM[q].d : +k[q]), S = [0], T = [0]; let prev = 0; o.smooth = true;
  for (let j = 1; j < n; j++) { const k = K[j], s = Math.max(0, +k.t), t = k.cut ? s : Math.max(s + Math.max(0.05, +k.dur || 0), prev + 0.02); S.push(s); T.push(t); prev = t; }
  const after = (j) => !(K[j + 1] && K[j + 1].cut) && (K[j].gl != null ? !!K[j].gl : !!c.smooth); o.begin = n > 1 && !K[1].cut && (c.glStart != null ? !!c.glStart : !!c.smooth); o.end = n > 1 && after(n - 1) ? 2 : 0;
  for (const q of CAMK) { o.a[q] = v(K[0], q); if (!K.some((k) => v(k, q) !== o.a[q])) continue; const tr = [{ t: 0, v: o.a[q] }]; for (let j = 1; j < n; j++) { const stop = j === 1 ? !o.begin : !after(j - 1), was = v(K[j - 1], q); if (stop && !K[j].cut && S[j] > tr[tr.length - 1].t + 1e-3) tr.push({ t: S[j], v: was }); tr.push(K[j].cut ? { t: T[j], v: v(K[j], q), e: 'hold' } : { t: T[j], v: v(K[j], q) }); } o.k[q] = tr; }
  return o;
}
function camera(c) {
  const o = { on: false, dof: false, smooth: true, end: 1, begin: false, a: Object.fromEntries(CAMK.map((q) => [q, CAM[q].d])), k: {} };
  if (!c || !c.keys || !c.keys.length) return o;
  o.on = !!c.on; o.dof = !!c.dof; o.smooth = !!c.smooth;
  if (c.glStart != null || c.keys.some((k, j) => j && k.gl != null)) return gliding(c, o);
  for (const q of CAMK) {
    const v = (k) => (k[q] == null ? CAM[q].d : +k[q]); o.a[q] = v(c.keys[0]);
    if (!c.keys.some((k) => v(k) !== o.a[q])) continue;
    const tr = []; let prev = -1;
    c.keys.forEach((k, i) => {
      const d = k.cut || !i ? 0 : +k.dur || 0;
      if (c.smooth) { let T = i ? k.t + d : 0; if (T < prev + 0.05 && !k.cut) T = prev + 0.05; prev = T; tr.push(k.cut && i ? { t: T, v: v(k), e: 'hold' } : { t: T, v: v(k), e: k.ease }); return; }
      if (!i) { tr.push({ t: 0, v: v(k) }); return; }
      const was = v(c.keys[i - 1]), L = tr[tr.length - 1]; if (L.t > k.t) L.t = k.t; else if (k.t - L.t > 1e-6) tr.push({ t: k.t, v: was });
      tr.push({ t: k.t + d, v: v(k), e: d ? k.ease || 'inout' : 'hold' });
    });
    o.k[q] = tr;
  }
  return o;
}
const INS = { slideup: 'up', slideleft: 'left', slideright: 'right' }, OUTS = { popout: 'pop', slidedown: 'down' };
function look(l = {}, e) {
  const o = LOOK(); o.shadow = l.shadow ? 0.6 : 0; if (l.glow) { o.glow = clamp((+l.glowSize || 18) / 40, 0, 4); o.glowC = l.glowAuto ? e.color || '#f2b705' : l.glowColor; } o.glowAmt = l.glowAmt == null ? 1 : +l.glowAmt; if (l.cut > 0) { o.edge = +l.cut; o.edgeC = l.cutC || '#ffffff'; o.edgeDrop = true; }
  if (l.half > 0) o.half = +l.half; if (l.edge && l.edge.on) o.rough = l.edge; if (l.tex) Object.assign(o, { tex: l.tex, texBlend: l.texBlend || 'multiply', texAmt: l.texAmt ?? 0.8, texSc: l.texSc || 1, texBoil: +l.texBoil || 0 });
  o.card = !!e.border && e.type === 'image'; o.bw = !!l.bw; o.mblur = !!l.mblur; o.blend = l.blend || 'source-over'; if (l.key && l.key.on) o.key = { c: l.key.color, tol: +l.key.tol, soft: +l.key.soft, spill: +l.key.spill }; if (l.wig) o.wig = +l.wigAmt || 4; if (l.spill) Object.assign(o, { spill: l.spillI ?? 0.45, spillR: l.spillR ?? 2.2, spillC: l.glowAuto ? e.color || '#f2b705' : l.glowColor }); else if (l.glow && l.glowLight > 0) Object.assign(o, { spill: Math.min(1, l.glowLight * 0.7), spillR: (l.glowReach || 1) * 2, spillSh: true }); return o;
}
function item(e, P5, st) {
  const type = { image: 'image', layer: 'image', text: 'text', shape: 'shape', null: 'group', overlay: 'fx', markup: 'mark', callout: 'callout', char: 'char' }[e.type] || 'legacy';
  const s0 = (e.segs && e.segs[0] && e.segs[0].s) || {}, a = Object.fromEntries(KEYS.map((q) => [q, sv(s0, q)])), it = mkItem(type, +e.start || 0, +e.end || 1, { id: String(e.id), name: e.name || '', parent: e.parent || null, hidden: !!e.hidden, locked: !!e.locked, size: +e.size || 100, color: e.color || '#ffffff', a });
  it.k = tracks(e); it.look = look(e.look, e); it.a.blur += (e.look && +e.look.blur) || 0; it.depth = +e.z || 0; it.space = e.pin && !e.stay ? 'world' : 'screen';
  it.in = { k: INS[e.enterT] || e.enterT || 'none', d: +e.enterD || 0.35 }; if (e.fxDir) it.in.dir = e.fxDir; it.out = { k: OUTS[e.exitT] || e.exitT || 'none', d: +e.exitD || 0.3 }; if (e.type === 'text' && !e.cont && it.out.k === 'none') it.out = { k: 'fade', d: 0.2 };
  if (e.gls || (e.segs && e.segs.some((g) => g.glg))) { const z = e.segs[e.segs.length - 1]; it.glide = { begin: !!e.gls, end: !!(z && z.glg && Object.keys(z.glg).length) }; }
  if (e.toff) it.trim = +e.toff; if (e.fx && e.fx.length) it.hl = e.fx; if (e.fxs && e.fxs.length) it.layers = e.fxs; if (e.erase && e.erase.length) it.erase = e.erase; if (e.rig) it.rig = e.rig; if (e.slot) it.slot = { bg: 'Background', fg: 'Foreground', subj: 'Subject', text: 'Text' }[e.slot] || 'Picture'; if (e.slotAsp) it.asp = +e.slotAsp;
  if (e.segs && e.segs.some((g) => g.shp)) it.shp = e.segs.map((g) => ({ t: g.t, dur: g.dur, ease: g.ease, str: g.str, shp: g.shp }));
  if (type === 'image') { it.media = e.img || null; if (e.m3) it.m3 = e.m3; if (e.ap) it.ap = e.ap; if (e.aspd) it.apSp = +e.aspd; if (e.aloop) it.apLoop = true; if (e.ahist && e.ahist.length) it.was = e.ahist; if (e.mv && P5.mv) { it.main = true; it.scene = String(e.mvs || ''); it.space = e.pin && !e.stay ? 'world' : 'screen'; } else { const v = P5.vedits && (P5.vedits[e.vx] || P5.vedits[e.img]); if (v && v.pcs && v.pcs.length) it.pcs = cleanPieces(v.pcs); } if (e.type === 'layer') { it.plate = true; it.space = 'world'; it.drift = [+e.vx || 0, +e.vy || 0]; const i = P5.shots.findIndex((s) => s.id === e.shot); if (i >= 0) { it.start = r3(Math.max(it.start, st[i])); it.end = r3(Math.min(it.end, st[i] + P5.shots[i].dur)); if (it.end <= it.start) { it.start = r3(st[i]); it.end = r3(st[i] + P5.shots[i].dur); } } } }
  if (type === 'text') { it.text = String(e.text || ''); it.tx = Object.assign(TX(), e.tx || {}); if (e.style && e.style !== 'custom') { it.style = e.style; if (e.img) it.media = e.img; if (it.out.d === 0.2 && it.out.k === 'fade' && e.cont) it.out.k = 'none'; } }
  if (type === 'shape') { it.shape = e.shape || 'rect'; it.sh = e.sh || null; if (e.dr) it.dr = e.dr; }
  if (type === 'mark') it.mk = e.mk; if (type === 'callout') it.co = e.co; if (type === 'char') { it.cb = e.cb; it.rig = e.rig || null; }
  if (type === 'group') { it.pivot = [e.ax ?? 0.5, e.ay ?? 0.5]; it.stagger = +e.stagger || 0; }
  if (type === 'fx') { it.ov = e.ov || {}; it.a.op = sv(s0, 'op'); }
  if (type === 'legacy') it.v1 = e;
  return it;
}

export function convert(d) {
  if (!d || typeof d !== 'object') throw new Error('This file is not a Depth Cut project.');
  if (d.format === FORMAT && Array.isArray(d.scenes)) return d;
  if (!Array.isArray(d.shots) || !d.shots.length) throw new Error('This file is not a Depth Cut project.');
  const P = mkProject({ name: d.name || 'Untitled', size: Array.isArray(d.size) ? d.size.map(Number) : [1920, 1080], fps: +d.fps || 30, camBlur: d.cmb ? !!d.cmb.on : true, shutter: d.cmb ? +d.cmb.amt || 0.5 : 0.5 }), st = []; let t = 0;
  for (const s of d.shots) { st.push(t); t += +s.dur || 1; }
  P.scenes = d.shots.map((s, si) => { const o = s.out || {}, n = mkScene({ id: String(s.id), name: s.label || 'Scene', dur: +s.dur || 1, note: String(s.note || '').replace(/<[^>]+>/g, ''), dof: +s.dof || 0, drift: +s.drift || 0, grade: s.grade || 'none', choppy: +s.choppy || 0, blur: s.cmb || 'auto', moves: (s.moves || []).map((m) => ({ id: m.id, k: m.preset, at: +m.at || 0, dur: +m.dur || 1, amt: +m.amount || 0, fx: m.fx ?? 0.5, fy: m.fy ?? 0.5 })), flow: s.flow !== false, lead: s.flowLead == null ? 0.35 : +s.flowLead, cam: camera(flowKeys(d, si)), out: Object.assign(cutOut(), o, { type: o.type || 'cut', dur: +o.dur || 0.6, orig: undefined }), lights: s.lights ? { ...s.lights, on: false } : null }); delete n.c3; delete n.cover; /* a scene from Depth Cut 1 keeps the camera it was made with */ if (s.bg) n.bgMedia = s.bg; return n; });
  P.items = (d.els || []).map((e) => item(e, d, st));
  d.shots.forEach((s, i) => { if (s.bg) P.items.unshift(mkItem('image', st[i], st[i] + s.dur, { name: 'Background', media: s.bg, plate: true, size: 1.08, depth: 0 })); });
  d.shots.forEach((s, i) => { const o = s.overlay || {}; for (const k of ['rain', 'grain', 'vignette']) if (o[k] && !(d.els || []).some((e) => e.type === 'overlay')) P.items.push(mkItem('fx', st[i], st[i] + s.dur, { name: { rain: 'Rain', grain: 'Film grain', vignette: 'Vignette' }[k], ov: { kind: k, amt: 1, fin: 0, fout: 0 } })); });
  P.markers = (d.beats || []).map((x) => ({ t: +x })); P.comments = (d.comments || []).map((c) => ({ id: c.id, t: +c.t || 0, text: c.text || '', by: c.author || 'You', done: !!c.done }));
  if (d.vo) P.voice = { media: d.vo, at: 0, vol: 1 };
  P.links = (d.media && d.media.links) || d.media || null; if (d.mv && d.mv.img) P.main = { media: d.mv.img, vol: d.mv.vol ?? 1, pcs: cleanPieces(d.mv.pcs), off: d.mv.off || {} }; P.chars = d.chars || []; P.styles = d.textStyles || [];
  return P;
}
/** items this version cannot draw, by count (kept untouched in the project) */
export const waiting = (P) => { const n = P.items.filter((i) => i.type === 'legacy').length; return n ? { 'items of an unknown kind': n } : {}; };
