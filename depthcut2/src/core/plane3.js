// A plane in the space of a 3D object: { c: a point on it, r, d, n: right, down and towards the reader, off: how far out along n }. x right, y up, z towards the front.
const R = Math.PI / 180, r5 = (v) => +(+v).toFixed(5) + 0;
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** the middle of the plane itself */
export const middle = (o) => add3(o.c, o.n, o.off || 0);
/** right, down and out for a plane that is turned (yaw), tilted (pitch) and rolled, in degrees. All 0: the front */
export function axesFrom(yaw, pitch, roll) { const [cy, sy, cp, sp, cr, sr] = [yaw, pitch, roll].flatMap((a) => [Math.cos(a * R), Math.sin(a * R)]), r0 = [cy, 0, -sy], u0 = [-sy * sp, cp, -cy * sp], n = [sy * cp, sp, cy * cp]; return { r: add3(r0.map((v) => v * cr), u0, sr).map(r5), d: add3(u0.map((v) => -v * cr), r0, sr).map(r5), n: n.map(r5) }; }
/** the same three angles, read from a plane */
export function anglesOf(o) { const n = o.n, flat = Math.hypot(n[0], n[2]) < 0.004, yaw = flat ? 0 : Math.atan2(n[0], n[2]) / R, pitch = Math.asin(Math.max(-1, Math.min(1, n[1]))) / R, q = axesFrom(yaw, pitch, 0); return [yaw, pitch, Math.atan2(-dot3(o.r, q.d), dot3(o.r, q.r)) / R].map((v) => Math.round(v * 100) / 100 + 0); }
/** a vector turned around one of the three directions (0, 1, 2) by a in radians */
export function spin3(v, i, a) { const j = (i + 1) % 3, k = (i + 2) % 3, o = [...v]; o[j] = v[j] * Math.cos(a) - v[k] * Math.sin(a); o[k] = v[j] * Math.sin(a) + v[k] * Math.cos(a); return o; }
/** a plane that no longer belongs to a side of the object */
export const loose = (o) => (o.f === 'moved' ? o : { ...o, f: 'moved', from: o.f, c: middle(o).map(r5), off: 0 });
export const shifted = (o, by) => { const q = loose(o); return { ...q, c: add3(q.c, by).map((v) => r5(Math.max(-12, Math.min(12, v)))) }; };
/** turned around the point p. Close to a right or a half right angle it settles there */
export function turnedBy(o, i, a, p, soft = true) { const q = loose(o), v = add3(q.c, p, -1); let b = { r: spin3(q.r, i, a), d: spin3(q.d, i, a), n: spin3(q.n, i, a) }; if (soft) { const A = anglesOf(b), S = A.map((x) => Math.round(x / 45) * 45); if (A.every((x, k) => Math.abs(x - S[k]) < 2.6)) b = axesFrom(...S); } return { ...q, c: add3(p, spin3(v, i, a)).map(r5), r: b.r.map(r5), d: b.d.map(r5), n: b.n.map(r5) }; }
/** the same plane, read from its other side */
export const otherSide = (o) => { const q = loose(o); return { ...q, r: q.r.map((v) => -v + 0), n: q.n.map((v) => -v + 0) }; };
export const samePlane = (a, b) => !!a && !!b && [...middle(a), ...a.n, ...a.r].every((v, i) => Math.abs(v - [...middle(b), ...b.n, ...b.r][i]) < 2e-3);
