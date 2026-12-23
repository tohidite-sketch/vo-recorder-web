// Opens Depth Cut 1 projects (format 5 and earlier). Whatever this version cannot draw yet is kept, untouched, in item.v1 / scene.v1.
import { ease, clamp } from './ease.js';
import { FORMAT, KEYS, CAMK, PROPS, CAM, LOOK, TX, mkProject, mkScene, mkItem, r3 } from './model.js';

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
        if (!last || g.t - last.t > 1e-6) tr.push({ t: g.t, v: cur });
        tr.push({ t: Math.max(g.t + d, (tr[tr.length - 1] || {}).t || 0), v: to, e: g.ease || 'inout', s: g.str ?? 0.5 }); cur = to;
      });
      if (tr.some((x) => Math.abs(x.v - tr[0].v) > 1e-9)) k[q] = tr; else if (Math.abs(tr[0].v - sv(S[0].s, q)) > 1e-9) k[q] = tr;
    }
  }
  return k;
}
/** Depth Cut 1 started a scene's first camera move a little early and let its last one run on past the cut */
function flowKeys(d, i) { const s = d.shots[i], c = s.cam; if (s.flow === false || !c || !c.on || c.smooth || !c.keys || c.keys.length < 2) return c; const pv = i ? d.shots[i - 1].out : null, nx = i < d.shots.length - 1 ? s.out : null, on = (o) => (o && o.type && o.type !== 'cut' && o.type !== 'zoomarea' ? (+o.dur || 0.6) / 2 : 0), lead = s.flowLead == null ? 0.35 : +s.flowLead, L = on(pv) + lead, E = on(nx) + lead, K = c.keys.map((k) => ({ ...k })), f = K[1], l = K[K.length - 1]; if (!f.cut && f.t <= 0.5) { const e = f.t + (+f.dur || 0); f.t = Math.min(f.t, 0) - L; f.dur = e - f.t; } if (!l.cut && l.t + (+l.dur || 0) >= s.dur - 0.5) l.dur = Math.max(l.t + (+l.dur || 0), s.dur) + E - l.t; return { ...c, keys: K }; }
function camera(c) {
  const o = { on: false, dof: false, smooth: true, a: Object.fromEntries(CAMK.map((q) => [q, CAM[q].d])), k: {} };
  if (!c || !c.keys || !c.keys.length) return o;
  o.on = !!c.on; o.dof = !!c.dof; o.smooth = !!c.smooth;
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
const TR = { cut: 'cut', dissolve: 'dissolve', object: 'object', matchzoom: 'zoom', zoomcut: 'zoom', zoomarea: 'zoom', zoom: 'zoom', crashzoom: 'zoom', crosszoom: 'zoom', punchzoom: 'zoom', edge: 'push', passby: 'push', whip: 'whip', wipe: 'wipe', fadeblack: 'black', fadewhite: 'flash', lumaflash: 'flash', strobe: 'flash', flicker: 'flash' };
const INS = { none: 'none', pop: 'pop', bounce: 'pop', fade: 'fade', blur: 'blur', slideup: 'up', slideleft: 'left', slideright: 'right', wipe: 'wipe', stretch: 'pop', wiggle: 'pop', drop: 'drop', slam: 'slam', whip: 'left', push: 'left' };
const OUTS = { none: 'none', fade: 'fade', popout: 'pop', slidedown: 'down', blur: 'blur' };
const FX = { rain: 'rain', grain: 'grain', vignette: 'vignette', leak: 'leak', light: 'leak', scan: 'scan', scanlines: 'scan', dust: 'dust', scratches: 'dust', flicker: 'flicker' };
const STY = {
  pop: { weight: 900, anim: 'bounce', tcase: 'upper', ext: 9, extC: '#7a5200' }, neon: { weight: 700, anim: 'flicker', tcase: 'upper' }, settle: { weight: 800, anim: 'track', tcase: 'upper' }, date: { weight: 800, anim: 'blur' },
  name: { weight: 700, anim: 'wipe', box: true, boxC: '#141416', boxPad: 0.5, boxR: 0.5 }, labels: { weight: 700, anim: 'word', box: true }, badge: { weight: 900, anim: 'none' },
};
function look(l = {}, e) {
  const o = LOOK(); o.shadow = l.shadow ? 0.6 : 0; if (l.glow) { o.glow = clamp((+l.glowSize || 18) / 40, 0, 1); o.glowC = l.glowAuto ? e.color || '#f2b705' : l.glowColor; } if (l.cut > 0) { o.edge = +l.cut; o.edgeC = l.cutC || '#ffffff'; }
  o.card = !!e.border && e.type === 'image'; o.bw = !!l.bw; o.mblur = !!l.mblur; o.blend = l.blend || 'source-over'; if (l.key && l.key.on) o.key = { c: l.key.color, tol: +l.key.tol, soft: +l.key.soft, spill: +l.key.spill }; if (l.wig) o.wig = +l.wigAmt || 4; return o;
}
const KNOWN = new Set(['image', 'layer', 'text', 'shape', 'null', 'overlay', 'markup']);

function item(e, P5, st) {
  const type = { image: 'image', layer: 'image', text: 'text', shape: 'shape', null: 'group', overlay: 'fx', markup: 'ink' }[e.type] || 'legacy';
  const s0 = (e.segs && e.segs[0] && e.segs[0].s) || {}, a = Object.fromEntries(KEYS.map((q) => [q, sv(s0, q)])), it = mkItem(type, +e.start || 0, +e.end || 1, { id: String(e.id), name: e.name || '', parent: e.parent || null, hidden: !!e.hidden, locked: !!e.locked, size: +e.size || 100, color: e.color || '#ffffff', a });
  it.k = tracks(e); it.look = look(e.look, e); it.a.blur += (e.look && +e.look.blur) || 0; it.depth = +e.z || 0; it.space = e.pin && !e.stay ? 'world' : 'screen';
  it.in = { k: INS[e.enterT] || (e.enterT && e.enterT !== 'none' ? 'fade' : 'none'), d: +e.enterD || 0.35 }; it.out = { k: OUTS[e.exitT] || (e.exitT && e.exitT !== 'none' ? 'fade' : 'none'), d: +e.exitD || 0.3 };
  if (e.toff) it.trim = +e.toff;
  if (type === 'image') { it.media = e.img || null; if (e.type === 'layer') { it.plate = true; it.space = 'world'; it.drift = [+e.vx || 0, +e.vy || 0]; const i = P5.shots.findIndex((s) => s.id === e.shot); if (i >= 0) { it.start = r3(Math.max(it.start, st[i])); it.end = r3(Math.min(it.end, st[i] + P5.shots[i].dur)); if (it.end <= it.start) { it.start = r3(st[i]); it.end = r3(st[i] + P5.shots[i].dur); } } } }
  if (type === 'text') { it.text = String(e.text || ''); it.tx = Object.assign(TX(), STY[e.style] || {}, e.tx || {}); if (e.style === 'labels') it.text = it.text.split('|').join('   '); if (e.style === 'neon') { it.look.glow = 0.6; it.look.glowC = e.color; it.color = '#fffdf2'; } }
  if (type === 'shape') { const S = e.sh || {}; it.shape = { circle: 'ellipse', ellipse: 'ellipse', rect: 'rect', square: 'rect', pillar: 'pillar', tree: 'pillar', triangle: 'triangle', arrow: 'arrow', star: 'star', line: 'line', polygon: 'polygon', pen: 'path' }[e.shape] || 'rect'; it.asp = +S.asp || (it.shape === 'ellipse' ? 1 : 0.64); it.stroke = +S.sw || 0; it.strokeC = S.sc || '#ffffff'; it.radius = +S.rad || 0; it.nodes = S.nodes || null; it.fill = S.fill !== 'none'; }
  if (type === 'ink') { const m = e.mk || {}; it.strokes = [{ pts: (m.pts || []).map((p) => [p[0], p[1], 0.5]), c: m.color || '#e0322a', w: +m.w || 8, hl: m.kind === 'hl', arrow: m.kind === 'arrow' }]; it.w = +m.w || 8; it.draw = +m.din || 0.6; }
  if (type === 'group') { it.pivot = [e.ax ?? 0.5, e.ay ?? 0.5]; it.stagger = +e.stagger || 0; }
  if (type === 'fx') { const o = e.ov || {}, k = FX[o.kind]; it.fx = { k: k || 'none', amt: +o.amt || 1 }; it.a.op = sv(s0, 'op'); if (!k) it.v1 = e; }
  const extra = !KNOWN.has(e.type) || e.rig || e.m3 || (e.fx && e.fx.length) || (e.fxs && e.fxs.length) || e.erase || e.type === 'markup' || (e.type === 'shape' && e.sh) || (e.type === 'text' && e.style !== 'custom');
  if (extra) it.v1 = e;
  return it;
}

export function convert(d) {
  if (!d || typeof d !== 'object') throw new Error('This file is not a Depth Cut project.');
  if (d.format === FORMAT && Array.isArray(d.scenes)) return d;
  if (!Array.isArray(d.shots) || !d.shots.length) throw new Error('This file is not a Depth Cut project.');
  const P = mkProject({ name: d.name || 'Untitled', size: Array.isArray(d.size) ? d.size.map(Number) : [1920, 1080], fps: +d.fps || 30, camBlur: d.cmb ? !!d.cmb.on : true, shutter: d.cmb ? +d.cmb.amt || 0.5 : 0.5 }), st = []; let t = 0;
  for (const s of d.shots) { st.push(t); t += +s.dur || 1; }
  P.scenes = d.shots.map((s, si) => { const o = s.out || {}, n = mkScene({ id: String(s.id), name: s.label || 'Scene', dur: +s.dur || 1, note: String(s.note || '').replace(/<[^>]+>/g, ''), dof: +s.dof || 0, drift: +s.drift || 0, grade: s.grade || 'none', choppy: +s.choppy || 0, blur: s.cmb || 'auto', moves: (s.moves || []).map((m) => ({ id: m.id, k: m.preset, at: +m.at || 0, dur: +m.dur || 1, amt: +m.amount || 0, fx: m.fx ?? 0.5, fy: m.fy ?? 0.5 })), flow: s.flow !== false, lead: s.flowLead == null ? 0.35 : +s.flowLead, cam: camera(flowKeys(d, si)), out: { type: TR[o.type] || (o.type ? 'dissolve' : 'cut'), dur: +o.dur || 0.6, dir: ['left', 'right', 'up', 'down'].includes(o.tdir) ? o.tdir : 'left', el: o.el || null } }); if (o.type && !TR[o.type]) n.v1 = { out: o }; if (s.lights) n.v1 = Object.assign(n.v1 || {}, { lights: s.lights }); if (s.bg) n.bgMedia = s.bg; return n; });
  P.items = (d.els || []).map((e) => item(e, d, st));
  d.shots.forEach((s, i) => { if (s.bg) P.items.unshift(mkItem('image', st[i], st[i] + s.dur, { name: 'Background', media: s.bg, plate: true, size: 1.08, depth: 0 })); });
  d.shots.forEach((s, i) => { const o = s.overlay || {}; for (const k of ['rain', 'grain', 'vignette']) if (o[k] && !(d.els || []).some((e) => e.type === 'overlay')) P.items.push(mkItem('fx', st[i], st[i] + s.dur, { name: { rain: 'Rain', grain: 'Film grain', vignette: 'Vignette' }[k], fx: { k, amt: 1 } })); });
  P.markers = (d.beats || []).map((x) => ({ t: +x })); P.comments = (d.comments || []).map((c) => ({ id: c.id, t: +c.t || 0, text: c.text || '', by: c.author || 'You', done: !!c.done }));
  if (d.vo) P.voice = { media: d.vo, at: 0, vol: 1 };
  P.links = (d.media && d.media.links) || d.media || null; P.v1 = { mv: d.mv || null, chars: d.chars || null, vedits: d.vedits || null, textStyles: d.textStyles || null };
  return P;
}
/** what a converted project still waits for, by plain name */
export function waiting(P) { const n = {}; const add = (k) => (n[k] = (n[k] || 0) + 1); for (const i of P.items) { if (!i.v1) continue; const e = i.v1; if (e.type === 'callout') add('callouts'); else if (e.type === 'char' || e.rig) add('characters'); else if (e.m3) add('3D models'); else if ((e.fx && e.fx.length) || (e.fxs && e.fxs.length)) add('highlights and effect layers'); else if (i.type === 'fx') add('atmosphere effects'); } if (P.v1 && P.v1.mv) add('parent video'); return n; }
