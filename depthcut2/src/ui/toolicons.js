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
