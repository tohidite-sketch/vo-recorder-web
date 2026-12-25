// The icons of the tool bar: solid, and the part that the tool makes is in the colour of the app.
const f = (d, k) => `<path d="${d}" fill="${k ? 'var(--key)' : 'currentColor'}"/>`, s = (d, k, w) => `<path d="${d}" fill="none" stroke="${k ? 'var(--key)' : 'currentColor'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const T = {
  arrow: f('M5.2 3.2L20 10.4c.7.4.6 1.3-.1 1.500L13.700 13.700 11.100 19.600c-.3.7-1.300.7-1.500-.1L4 4.300c-.2-.8.5-1.400 1.200-1.100z'),
  text: f('M3 4h13v4.200h-2.300V6.500h-2.900v11H13V20H6v-2.500h2.200v-11H5.300v1.700H3z') + f('M18.600 4h2.200v16h-2.200z', 1),
  shape: f('M5.400 3h7.200A2.400 2.400 0 0115 5.400v3.520A6.600 6.600 0 008.920 15H5.400A2.400 2.400 0 013 12.600V5.400A2.400 2.400 0 015.400 3z') + '<circle cx="15.5" cy="15.5" r="5.2" fill="var(--key)"/>',
  pen: f('M14.600 3.200a1.600 1.600 0 012.300 0l1.900 1.900a1.600 1.600 0 010 2.300L8.700 17.500 4 18.500l1-4.700z') + s('M11.500 20.300c1.900-2.400 3.200 1 5 0s2.300-1.700 4-.7', 1, 2),
  path: s('M5 18C5 6.500 19 17.500 19 6', 0, 2.200) + f('M2.600 15.600h4.800v4.800H2.600zM16.600 3.600h4.800v4.800h-4.800z', 1),
  wand: f('M5 8.400c0-1 1.100-1.600 2-1.100l8.600 5.300c.8.500.8 1.700 0 2.200L7 20.100c-.9.500-2-.1-2-1.100z') + f('M17.300 1.400Q18.080 5.520 22.200 6.300 18.080 7.080 17.300 11.200 16.520 7.080 12.400 6.300 16.520 5.520 17.300 1.400z', 1),
  mark: f('M7.500 3h9c.6 0 1 .4 1 1v6.200L12 14.800 6.500 10.200V4c0-.6.4-1 1-1z', 1) + s('M12 14v6M3 20h18M6 20v-2.500M18 20v-2.500', 0, 1.900),
};
export function toolIcon(n) { const e = document.createElement('span'); e.className = 'tic'; e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`; return e; }
/* every shape shows itself, solid, in the colour of the app */
const pts = (n, r, k = 1, a0 = -90) => 'M' + Array.from({ length: k === 1 ? n : n * 2 }, (_, i) => { const q = k !== 1 && i % 2 ? r * k : r, a = ((a0 + (i * 360) / (k === 1 ? n : n * 2)) * Math.PI) / 180; return `${(12 + Math.cos(a) * q).toFixed(2)} ${(12 + Math.sin(a) * q).toFixed(2)}`; }).join('L') + 'z';
const SH = {
  rect: 'M3 6h18v12H3z', rrect: 'M7 6h10a4 4 0 014 4v4a4 4 0 01-4 4H7a4 4 0 01-4-4v-4a4 4 0 014-4z', ellipse: 'M12 3.500a8.500 8.500 0 010 17 8.500 8.500 0 010-17z', triangle: 'M12 4l9.500 16h-19z', rtri: 'M4 4v16h16z', diamond: 'M12 2.500L20 12l-8 9.500L4 12z', para: 'M8 6.500h14l-6 11H2z', trap: 'M7.500 6.500h9l5 11h-19z', poly: pts(6, 9.6), star: pts(5, 10, 0.45), burst: pts(12, 10, 0.74),
  ring: 'M12 3a9 9 0 010 18 9 9 0 010-18zm0 4.300a4.700 4.700 0 000 9.400 4.700 4.700 0 000-9.400z', heart: 'M12 20.500C6.500 16.200 3 13 3 9.200 3 6.300 5.200 4.300 7.800 4.300c1.700 0 3.300.9 4.200 2.400.9-1.500 2.500-2.400 4.200-2.400 2.600 0 4.800 2 4.800 4.900 0 3.800-3.500 7-9 11.300z', cloud: 'M7 18.500a4.500 4.500 0 01-.6-8.960 6 6 0 0111.500-1.200A4.900 4.900 0 0117 18.500z', moon: 'M15.500 3.300a9 9 0 100 17.400 10.500 10.500 0 010-17.400z', bubble: 'M6.500 4h11A3.500 3.500 0 0121 7.500v6a3.500 3.500 0 01-3.500 3.500H12l-5 4v-4h-.5A3.500 3.500 0 013 13.500v-6A3.500 3.500 0 016.500 4z',
  arrow: 'M2.500 9.300h11V5l8 7-8 7v-4.300h-11z', darrow: 'M2 12l6-5.500v3.300h8V6.500l6 5.500-6 5.500v-3.300H8v3.300z', chevron: 'M4 4.500h8l7.500 7.500-7.500 7.500H4l7.500-7.500z', cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', bolt: 'M14 2L5 13.500h5.500L9 22l10-12.500h-6z', pin: 'M12 2.500a7 7 0 017 7c0 4.800-5 9.500-7 12-2-2.500-7-7.200-7-12a7 7 0 017-7zm0 4.500a2.500 2.500 0 000 5 2.500 2.500 0 000-5z', shield: 'M12 2.500l8 2.800V11c0 5-3.300 8.500-8 10.500C7.300 19.500 4 16 4 11V5.300z', check: 'M3.500 12.500l2.800-2.800 4 4 7.700-8.200 2.800 2.700L10.400 19.300z', line: 'M2.500 10.600h19v2.800h-19z',
};
/** the picture of one shape for a menu */
export function shapeIcon(k) { const e = document.createElement('span'); e.className = 'shi'; e.innerHTML = SH[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SH[k]}" fill="var(--key)" fill-rule="evenodd"/></svg>` : ''; return e; }
