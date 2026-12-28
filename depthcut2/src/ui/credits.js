// Whose work is in this app: pictures, films, fonts, maps and the programs that run on the device.
import { h, dialog, btn } from './dom.js';
const BY = 'https://creativecommons.org/licenses/by/', L = [
  ['Blood and paint splashes', '“Splatter pack” by johndh', 'CC BY 3.0', BY + '3.0/', 'Cut out and recoloured'],
  ['Stains', '“Ink-stain-texture” 10, 11, 14 and 15 by designshard, via Wikimedia Commons', 'CC BY 2.0', BY + '2.0/', 'Cut out and recoloured'],
  ['Handprint', '“The Artist’s Left Hand” by Henri-Charles Guérard, National Gallery of Art', 'CC0'], ['Bullet hole', '“Bullet Decal” by musdasch', 'CC0'], ['Gun flash', '“Muzzle flash VFX” by ZunterPHOTO', 'CC0'],
  ['Smoke, fire, dust, ink and clouds', 'Rendered from the free VDB sets by JangaFX', 'CC0'], ['Film burns, light leaks, scratches and VHS', 'Clips from Pexels', 'Pexels licence'],
  ['English speech', 'Parakeet TDT-CTC 110M by NVIDIA NeMo and Suno, export by the k2-fsa project', 'CC BY 4.0', BY + '4.0/'], ['Hindi speech', 'Omnilingual ASR by Meta', 'Apache 2.0'], ['Depth', 'Depth Anything V2 Small by Lihe Yang and others', 'Apache 2.0'], ['Finding a person', 'MODNet by Zhanghan Ke and others', 'Apache 2.0'], ['Maps', 'Natural Earth', 'Public domain'], ['Live maps', 'MapLibre', 'BSD'], ['3D', 'three.js', 'MIT'], ['Fonts', 'Google Fonts and others, each with its own licence', 'OFL or Apache 2.0'],
];
export function creditsBox() { const d = dialog('cred', h('h2', null, 'Credits'), h('div.crl', null, L.map(([what, who, lic, url, note]) => h('div', null, h('b', null, what), h('span', null, who, note ? `. ${note}` : ''), url ? h('a', { href: url, target: '_blank', rel: 'noopener' }, lic) : h('i', null, lic)))), h('div.foot', null, btn('Close', () => d.close(), 'key'))); }
