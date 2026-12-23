// Easing. A key's easing shapes the move that arrives at it.
// Named easings take a strength (0..1, default .5). "bz(x1,y1,x2,y2)" is a cubic Bézier like CSS.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const EASES = {
  inout: 'Smooth in-out',
  out: 'Ease out',
  in: 'Ease in',
  linear: 'Linear',
  back: 'Overshoot',
  spring: 'Spring',
  hold: 'Hold (jump)',
};

const cache = new Map();

export function bezier(name) {
  let f = cache.get(name);
  if (f) return f;
  const m = /^bz\(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\)$/.exec(name);
  if (!m) return null;
  const x1 = clamp(+m[1], 0, 1), y1 = +m[2], x2 = clamp(+m[3], 0, 1), y2 = +m[4];
  const B = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  const dB = (a, b, t) => 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  f = (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let t = u;
    for (let i = 0; i < 8; i++) {
      const x = B(x1, x2, t) - u, d = dB(x1, x2, t);
      if (Math.abs(x) < 1e-6 || Math.abs(d) < 1e-6) break;
      t = clamp(t - x / d, 0, 1);
    }
    if (Math.abs(B(x1, x2, t) - u) > 1e-4) {
      let lo = 0, hi = 1;
      t = u;
      for (let i = 0; i < 40; i++) { if (B(x1, x2, t) < u) lo = t; else hi = t; t = (lo + hi) / 2; }
    }
    return B(y1, y2, t);
  };
  f.points = [x1, y1, x2, y2];
  if (cache.size > 500) cache.clear();
  cache.set(name, f);
  return f;
}

export const bezierName = (p) => 'bz(' + p.map((v) => Math.round(v * 1000) / 1000).join(',') + ')';

export function isEase(name) {
  return typeof name === 'string' && (name in EASES || !!bezier(name));
}

/** ease(name, u, strength) → eased progress. Matches Depth Cut 1 exactly for the named easings. */
export function ease(name, u, str = 0.5) {
  u = clamp(u, 0, 1);
  if (typeof name === 'string' && name.charCodeAt(0) === 98 && name.startsWith('bz(')) {
    const f = bezier(name);
    if (f) return f(u);
  }
  str = clamp(+str || 0, 0, 1);
  const p = 1 + str * 5;
  switch (name) {
    case 'hold': return u >= 1 ? 1 : 0;
    case 'linear': return u;
    case 'in': return Math.pow(u, p);
    case 'out': return 1 - Math.pow(1 - u, p);
    case 'back': { const c = 0.4 + str * 3; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
    case 'spring': if (u >= 1) return 1; return 1 - Math.exp(-(3 + 6 * str) * u) * Math.cos((7 + 10 * str) * u) * (1 - u);
    default: return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 - 2 * u, p);
  }
}
