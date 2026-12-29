// The ready text styles. Each one is a font, colours, spacing and an animation that were chosen together; some are a title with a second line, a bar or a label.
// rate: [easy to read, looks professional, how often this look is used in videos now, how many kinds of video it suits], 1 to 10. That gives the order.
import * as M from '../core/model.js';
import * as D from '../pack/draw.js';
import { layout } from '../render/text.js';
import { FONTMAP, ensureFont, nearW, isHindi, hasHindi } from '../pack/fonts.js';
export const SECTIONS = [['cap', 'Captions'], ['doc', 'Documentary'], ['news', 'News and explainer'], ['cine', 'Cinematic'], ['bold', 'Bold and social'], ['art', 'Stylish'], ['hin', 'Hindi'], ['plain', 'Simple']];
const T = (text, size, color, tx = {}, o = {}) => ({ text, size, color, tx, ...o }), L = (w, h, c, o = {}) => ({ line: [w, h], color: c, ...o }), S = (id, name, sec, rate, parts, o = {}) => ({ id, name, sec, rate, parts: Array.isArray(parts) ? parts : [parts], ...o });
const SH = { shadow: true, shC: '#000000', shB: 16, shX: 0, shY: 4 }, HARD = { shadow: true, shC: '#000000', shB: 0, shX: 0, shY: 7 }, Y = '#ffd21f', INK = '#141416', W = '#ffffff', CREAM = '#f4efe6', RED = '#e0322a', LOW = { y: 0.84 }, LL = { at: 'll' }, NO = { shadow: 0 };
export const STYLES = [
  /* ---- captions ---- */
  S('wordbox', 'Word in a box', 'cap', [10, 9, 10, 10], T('Every word lights up', 78, W, { font: 'Montserrat', weight: 800, hi: '#f2a900', ...SH, anim: 'hlword', adur: 0.34 }), LOW),
  S('creator', 'Creator captions', 'cap', [10, 8, 10, 9], T('This is how you grow', 96, W, { font: 'Montserrat', weight: 900, tcase: 'upper', stroke: 7, strokeC: '#000000', ...HARD, hi: '#3cff4f', anim: 'hilite', adur: 0.36 }, { look: NO }), LOW),
  S('sub', 'Clean subtitle', 'cap', [10, 10, 8, 10], T('A quiet, clear subtitle line', 56, W, { font: 'Inter', weight: 600, ...SH, shB: 10, shY: 2 }), { y: 0.88 }),
  S('pill', 'Dark pill', 'cap', [10, 9, 9, 10], T('A clean caption in a pill', 60, W, { font: 'Inter', weight: 700, box: true, boxC: '#0c0d0f', boxA: 0.82, boxPad: 0.42, boxR: 0.5, anim: 'fadeup', adur: 0.3 }, { look: NO }), LOW),
  S('karaoke', 'Karaoke', 'cap', [9, 8, 9, 9], T('The colour fills as you speak', 82, W, { font: 'Poppins', weight: 800, hi: Y, stroke: 5, strokeC: '#101010', anim: 'karaoke', adur: 0.34 }, { look: NO }), LOW),
  S('white', 'White label', 'cap', [10, 9, 9, 9], T('Black on white,\nline by line', 62, INK, { font: 'Poppins', weight: 600, lh: 1.32, box: true, boxL: true, boxC: '#ffffff', boxA: 1, boxPad: 0.3, boxR: 0.28, anim: 'fadeup', adur: 0.3 }, { look: NO }), LOW),
  S('words', 'Word by word', 'cap', [9, 8, 9, 9], T('One word at a time', 92, W, { font: 'Outfit', weight: 800, ...SH, anim: 'pop', adur: 0.32, stag: 0.09 }), LOW),
  S('film', 'Film subtitle', 'cap', [10, 9, 7, 8], T('I never saw the river again.', 56, '#ffe98a', { font: 'Open Sans', weight: 600, stroke: 2.5, strokeC: '#000000' }), { y: 0.88 }),
  S('purple', 'Purple box', 'cap', [9, 8, 9, 8], T('Every word lights up as it is said', 78, W, { font: 'Poppins', weight: 800, hi: '#7c3cff', ...SH, anim: 'hlword', adur: 0.38 }), LOW),
  S('speaker', 'Who is speaking', 'cap', [9, 8, 7, 7], T('*RAHUL:* Mumbai never stops.', 62, W, { font: 'Inter', weight: 700, hi: '#5cd0ff', ...SH }), LOW),
  S('softcap', 'Soft fade', 'cap', [8, 9, 7, 8], T('It fades in softly', 84, CREAM, { font: 'Cormorant', weight: 600, lh: 1.2, ...SH, anim: 'blur', adur: 1.1 }), LOW),
  S('punch', 'Bouncy words', 'cap', [8, 7, 8, 7], T('Punch it in', 118, Y, { font: 'Archivo Black', tcase: 'upper', stroke: 6, strokeC: '#000000', anim: 'pop', adur: 0.35, stag: 0.08 }, { look: NO }), LOW),
  S('typecap', 'Typed caption', 'cap', [8, 8, 7, 7], T('Typing this for you', 58, '#d8ffe4', { font: 'JetBrains Mono', weight: 500, box: true, boxC: '#0a0f0c', boxA: 0.85, boxPad: 0.45, boxR: 0.16, anim: 'type', stag: 0.045 }, { look: NO }), LOW),
  /* ---- documentary ---- */
  S('name', 'Name bar', 'doc', [10, 10, 9, 10], [T('Mahadev Haji Bachche', 62, W, { font: 'Montserrat', weight: 800, align: 'left', ...SH, anim: 'fadeup', adur: 0.45 }), T('Dabbawala for 40 years', 38, '#e9e4da', { font: 'Montserrat', weight: 500, align: 'left', ...SH, anim: 'fadeup', adur: 0.45 }, { dly: 0.15 })], { ...LL, bar: ['#f2b705', 9, 24], gap: 2 }),
  S('place', 'Date and place', 'doc', [10, 10, 9, 10], [T('New Delhi', 118, W, { font: 'Bebas Neue', track: 3, align: 'left', ...SH, anim: 'wipe', adur: 0.6 }), T('26 June 1975', 42, '#e9e4da', { font: 'Inter', weight: 500, track: 4, align: 'left', ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.35 })], { ...LL, al: 'l', gap: -14 }),
  S('mix', 'Two fonts in one line', 'doc', [9, 10, 10, 9], T('The *fall* of a government', 118, W, { font: 'Inter', weight: 700, track: -3, hiF: 'Instrument Serif', hiW: 400, hiI: true, hiZ: 1.18, hi: '#ffffff', ...SH, anim: 'word', adur: 0.5, stag: 0.05 })),
  S('chapter', 'Chapter', 'doc', [9, 10, 8, 9], [T('Chapter one', 36, '#d9d2c4', { font: 'Inter', weight: 600, tcase: 'upper', track: 32, ...SH, anim: 'fadeup', adur: 0.7 }), T('The Emergency', 150, CREAM, { font: 'Playfair Display', weight: 700, ...SH, anim: 'blur', adur: 0.9 }, { dly: 0.25, main: 1 }), L(150, 4, '#f2b705', { dly: 0.6 })], { gap: 20 }),
  S('sweep', 'Newspaper highlight', 'doc', [9, 9, 9, 9], T('It was *never made public*', 100, INK, { font: 'Playfair Display', weight: 700, hi: '#ffd84a', anim: 'sweep', adur: 0.7 }, { look: NO }), { bg: '#efe8d8', paper: 1 }),
  S('year', 'Big year', 'doc', [10, 9, 8, 9], [T('1975', 330, CREAM, { font: 'Playfair Display', weight: 900, track: -2, lh: 0.95, ...SH, anim: 'track', adur: 1.1 }), T('The year everything changed', 42, '#d9d2c4', { font: 'Inter', weight: 500, track: 6, ...SH, anim: 'fadeup', adur: 0.6 }, { dly: 0.6 })], { gap: 0 }),
  S('quote', 'Quote', 'doc', [9, 10, 8, 9], [T('“', 260, '#f2b705', { font: 'Playfair Display', weight: 900, lh: 0.62, align: 'left', anim: 'blur', adur: 0.5 }), T('Freedom is not given,\nit is taken.', 84, W, { font: 'Lora', weight: 600, italic: true, align: 'left', lh: 1.22, ...SH, anim: 'fadeup', adur: 0.6 }, { dly: 0.2, main: 1 }), T('Subhas Chandra Bose', 36, '#d9d2c4', { font: 'Inter', weight: 600, align: 'left', ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.7 })], { gap: 14, al: 'l' }),
  S('story', 'Story opener', 'doc', [9, 10, 8, 8], T('The man who\nstopped a *train*', 128, CREAM, { font: 'DM Serif Display', lh: 1.04, hi: '#f0b429', ...SH, anim: 'fadeup', adur: 0.8 })),
  S('type', 'Typewriter', 'doc', [9, 8, 8, 9], T('26 July 2005. Mumbai.', 72, '#efe9dc', { font: 'Special Elite', ...SH, anim: 'type', stag: 0.055 })),
  S('box2', 'Boxed name', 'doc', [10, 9, 8, 9], [T('Arun Kumar', 58, INK, { font: 'Archivo Narrow', weight: 700, tcase: 'upper', box: true, boxC: '#ffffff', boxA: 1, boxPad: 0.34, boxR: 0, anim: 'wipe', adur: 0.45 }, { look: NO }), T('Railway engineer, retired', 38, INK, { font: 'Archivo Narrow', weight: 500, box: true, boxC: '#f2b705', boxA: 1, boxPad: 0.4, boxR: 0, anim: 'wipe', adur: 0.45 }, { dly: 0.2, look: NO })], { ...LL, al: 'l', gap: 0 }),
  S('lower', 'White strip', 'doc', [10, 9, 8, 8], T('Mahadev Haji Bachche, *Dabbawala*', 54, INK, { font: 'Inter', weight: 700, align: 'left', box: true, boxC: '#ffffff', boxA: 1, boxPad: 0.5, boxR: 0, acc: true, accC: '#f2b705', hi: '#6b6b6b', anim: 'wipe', adur: 0.5 }, { look: NO }), LL),
  S('source', 'Source line', 'doc', [8, 9, 7, 9], T('Source: National Archives of India', 30, '#e4e1da', { font: 'Inter', weight: 500, ...SH, shB: 8, shY: 1, anim: 'blur', adur: 0.6 }), { at: 'lr' }),
  S('archive', 'Archive label', 'doc', [9, 8, 7, 7], T('FILE 12/75  CONFIDENTIAL', 48, '#2a2219', { font: 'Courier Prime', weight: 700, box: true, boxC: '#e9dcbc', boxA: 1, boxPad: 0.5, boxR: 0, anim: 'type', stag: 0.03 }, { rot: -2, look: { shadow: 0.35 } })),
  S('editor', 'Editorial serif', 'doc', [8, 9, 8, 7], T('The *Lost* City', 160, CREAM, { font: 'Playfair Display', weight: 700, italic: true, track: -1, hi: '#e8b04a', ...SH, anim: 'fadeup', adur: 0.8 })),
  /* ---- news and explainer ---- */
  S('number', 'Big number', 'news', [10, 9, 9, 10], [T('1,40,000', 250, Y, { font: 'Anton', lh: 1.02, ...SH, anim: 'count', adur: 0.75 }), T('people were put in jail', 54, W, { font: 'Montserrat', weight: 700, ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.5 })], { gap: 4 }),
  S('breaking', 'Breaking news', 'news', [10, 9, 9, 8], [T('Breaking', 50, W, { font: 'Barlow Condensed', weight: 800, tcase: 'upper', track: 4, box: true, boxC: '#d1121b', boxA: 1, boxPad: 0.34, boxR: 0, anim: 'wipe', adur: 0.35 }, { look: NO }), T('Parliament passes the bill', 72, INK, { font: 'Barlow Condensed', weight: 700, box: true, boxC: '#ffffff', boxA: 1, boxPad: 0.32, boxR: 0, anim: 'wipe', adur: 0.5 }, { dly: 0.2, main: 1, look: NO })], { ...LL, al: 'l', gap: 0 }),
  S('fact', 'Fact card', 'news', [9, 9, 9, 9], [T('Did you know?', 38, '#f2b705', { font: 'Plus Jakarta Sans', weight: 800, align: 'left', anim: 'fadeup', adur: 0.4 }, { dly: 0.15 }), T('India has 22 official\nlanguages', 72, W, { font: 'Plus Jakarta Sans', weight: 700, align: 'left', lh: 1.16, anim: 'fadeup', adur: 0.5 }, { dly: 0.25, main: 1 })], { al: 'l', gap: 14, card: ['#15171bf0', 54, 26] }),
  S('question', 'Question', 'news', [10, 8, 8, 9], T('Why did it *really* happen?', 104, W, { font: 'Poppins', weight: 800, hi: Y, lh: 1.12, ...SH, anim: 'word', adur: 0.4, stag: 0.06 })),
  S('key', 'Key point', 'news', [10, 9, 8, 9], T('The law had one exception', 66, W, { font: 'Inter', weight: 700, align: 'left', box: true, boxC: '#17191d', boxA: 0.94, boxPad: 0.55, boxR: 0, acc: true, accC: '#3ea6ff', anim: 'wipe', adur: 0.5 }, { look: NO })),
  S('percent', 'Percentage', 'news', [10, 9, 8, 9], [T('73%', 270, '#6ee7b0', { font: 'Space Grotesk', weight: 700, track: -4, lh: 1, ...SH, anim: 'count', adur: 0.7 }), T('of villages had no road', 50, W, { font: 'Space Grotesk', weight: 500, ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.45 })], { gap: 0 }),
  S('red', 'Red label', 'news', [10, 8, 8, 8], T('Banned in 1988', 72, W, { font: 'Oswald', weight: 600, tcase: 'upper', track: 2, box: true, boxC: RED, boxA: 1, boxPad: 0.34, boxR: 0.06, anim: 'wipe', adur: 0.4 }, { look: NO })),
  S('strip', 'Headline strip', 'news', [9, 8, 8, 8], T('Three states,\none water dispute', 92, W, { font: 'Barlow Condensed', weight: 800, tcase: 'upper', align: 'left', lh: 1.24, box: true, boxL: true, boxC: '#12325f', boxA: 1, boxPad: 0.26, boxR: 0, anim: 'wipe', adur: 0.6 }, { look: NO })),
  S('rupee', 'Money', 'news', [10, 8, 8, 8], [T('₹2,50,000 crore', 150, '#ffe38a', { font: 'Poppins', weight: 800, track: -2, ...SH, anim: 'count', adur: 0.75 }), T('the cost of the project', 48, W, { font: 'Poppins', weight: 500, ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.5 })], { gap: 0 }),
  S('step', 'Numbered step', 'news', [9, 9, 7, 8], [T('1', 210, '#f2b705', { font: 'Anton', fill: 'none', stroke: 4, lh: 0.95, anim: 'fadeup', adur: 0.4 }, { look: NO }), T('First, the map', 84, W, { font: 'Montserrat', weight: 800, ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.2, main: 1 })], { al: 'l', gap: 0 }),
  S('versus', 'Versus', 'news', [9, 8, 7, 7], T('India *vs* China', 150, W, { font: 'Oswald', weight: 700, tcase: 'upper', hiF: 'Instrument Serif', hiI: true, hiW: 400, hi: Y, ...SH, anim: 'slam', adur: 0.35 })),
  S('live', 'Live', 'news', [9, 8, 7, 6], T('● Live', 56, W, { font: 'Inter', weight: 800, tcase: 'upper', track: 3, box: true, boxC: '#e01020', boxA: 1, boxPad: 0.4, boxR: 0.18, anim: 'flicker', adur: 0.4 }, { look: NO }), { at: 'ul' }),
  /* ---- cinematic ---- */
  S('wide', 'Wide title', 'cine', [8, 10, 9, 9], T('The Last Train', 92, W, { font: 'Montserrat', weight: 300, tcase: 'upper', track: 42, ...SH, anim: 'track', adur: 1.8 })),
  S('trailer', 'Trailer title', 'cine', [8, 10, 8, 8], T('Kingdom of dust', 116, '#f1e9d8', { font: 'Cinzel', weight: 600, tcase: 'upper', track: 16, ...SH, anim: 'blur', adur: 1.5 })),
  S('serif', 'Soft serif', 'cine', [8, 10, 9, 8], T('a story of rain', 150, W, { font: 'Cormorant', weight: 500, italic: true, ...SH, anim: 'blur', adur: 1.3 })),
  S('poster', 'Film poster', 'cine', [9, 9, 8, 8], [T('Bombay', 300, W, { font: 'Bebas Neue', track: 4, lh: 0.92, ...SH, anim: 'fadeup', adur: 0.8 }), T('A city that never sleeps', 40, '#ddd6c8', { font: 'Montserrat', weight: 500, tcase: 'upper', track: 26, ...SH, anim: 'fadeup', adur: 0.8 }, { dly: 0.5 })], { gap: 0 }),
  S('gold', 'Gold', 'cine', [8, 9, 8, 7], T('The Peacock Throne', 128, '#fff0bd', { font: 'Cinzel', weight: 800, fill: 'grad', c2: '#b87914', ang: 90, ext: 3, extC: '#5a3706', extA: 90, ...SH, shB: 24, anim: 'blur', adur: 1.1 })),
  S('credit', 'Opening credit', 'cine', [8, 10, 7, 7], [T('directed by', 38, '#ddd6c8', { font: 'Cormorant', weight: 500, italic: true, ...SH, anim: 'blur', adur: 0.9 }), T('Shubham Raj Pandey', 60, W, { font: 'Montserrat', weight: 400, tcase: 'upper', track: 24, ...SH, anim: 'track', adur: 1.4 }, { dly: 0.35, main: 1 })], { gap: 10 }),
  S('thin', 'Thin and light', 'cine', [7, 9, 8, 8], T('somewhere north', 120, W, { font: 'Raleway', weight: 200, track: 8, ...SH, anim: 'fadeup', adur: 1.1 })),
  S('noir', 'Old cinema', 'cine', [8, 8, 7, 6], T('The Night Express', 132, '#f3ead6', { font: 'Abril Fatface', ...SH, anim: 'blur', adur: 1 })),
  S('season', 'Series title', 'cine', [8, 8, 8, 7], T('Season two', 230, W, { font: 'Big Shoulders Display', weight: 900, tcase: 'upper', track: -1, ...SH, anim: 'slam', adur: 0.45 })),
  /* ---- bold and social ---- */
  S('bold', 'Bold title', 'bold', [10, 8, 9, 10], T('Your title', 160, W, { font: 'Montserrat', weight: 900, tcase: 'upper', track: -1, ...SH, anim: 'bounce', adur: 0.5, stag: 0.035 })),
  S('reel', 'Reel title', 'bold', [10, 9, 10, 9], T('Nobody talks\nabout this', 98, INK, { font: 'Poppins', weight: 700, lh: 1.26, box: true, boxL: true, boxC: '#ffffff', boxA: 1, boxPad: 0.28, boxR: 0.24, anim: 'pop', adur: 0.35 }, { look: NO })),
  S('stack', 'Stacked words', 'bold', [10, 9, 9, 9], T('This\n*changes*\neverything', 170, W, { font: 'Anton', tcase: 'upper', lh: 1.04, hi: Y, ...SH, anim: 'word', adur: 0.35, stag: 0.09 })),
  S('hollow', 'Outline and solid', 'bold', [8, 9, 9, 8], T('No *one* knew', 200, W, { font: 'Anton', tcase: 'upper', track: 2, fill: 'none', stroke: 4, hi: W, anim: 'word', adur: 0.4, stag: 0.08 }, { look: NO })),
  S('yellow3d', 'Yellow 3D', 'bold', [9, 7, 9, 8], T('Big news', 210, Y, { font: 'Anton', tcase: 'upper', ext: 16, extC: '#8a3b00', extA: 60, ...SH, shB: 26, shY: 12, anim: 'slam', adur: 0.35 }, { look: NO })),
  S('grad', 'Two colours', 'bold', [9, 8, 8, 8], T('Level up', 190, '#ff7a3d', { font: 'Poppins', weight: 900, track: -3, fill: 'grad', c2: '#ff2f8e', ang: 15, ...SH, anim: 'bounce', adur: 0.45 })),
  S('marker', 'Marker highlight', 'bold', [10, 8, 9, 9], T('This is *important*', 118, W, { font: 'Poppins', weight: 800, hi: RED, anim: 'sweep', adur: 0.5 })),
  S('underl', 'Short underline', 'bold', [10, 9, 8, 9], T('Remember this', 128, W, { font: 'Montserrat', weight: 800, ul: 0.1, ulC: '#f2b705', ulS: true, ...SH, anim: 'fadeup', adur: 0.5 })),
  S('tilt', 'Tilted label', 'bold', [9, 8, 9, 8], T('Wait for it', 96, INK, { font: 'Archivo Black', box: true, boxC: Y, boxA: 1, boxPad: 0.34, boxR: 0.05, anim: 'pop', adur: 0.35 }, { rot: -4, look: { shadow: 0.35 } })),
  S('sticker', 'Sticker', 'bold', [9, 7, 9, 7], T('Wow!', 200, '#ff4d6d', { font: 'Lilita One', stroke: 14, strokeC: '#ffffff', shadow: true, shC: '#00000088', shB: 18, shY: 8, anim: 'bounce', adur: 0.5 }, { look: NO, rot: -3 })),
  S('impact', 'Impact', 'bold', [9, 8, 8, 8], T('Game over', 180, W, { font: 'Archivo Black', tcase: 'upper', track: -3, ...HARD, shC: '#d1121b', shX: 8, shY: 8, anim: 'slam', adur: 0.32 }, { look: NO })),
  S('kinetic', 'Falling letters', 'bold', [8, 8, 8, 7], T('Move *fast*', 200, W, { font: 'Anton', tcase: 'upper', hi: '#ff4d3a', ...SH, anim: 'drop', adur: 0.5, stag: 0.03 })),
  S('blocks', 'Wide and heavy', 'bold', [8, 9, 8, 7], T('Future', 170, W, { font: 'Unbounded', weight: 900, track: -3, ...SH, anim: 'track', adur: 0.8 })),
  S('meme', 'Meme', 'bold', [9, 5, 8, 7], T('When the train is late', 120, W, { font: 'Anton', tcase: 'upper', stroke: 7, strokeC: '#000000' }, { look: NO })),
  S('comic', 'Comic', 'bold', [8, 7, 7, 6], T('Bang! It broke', 170, Y, { font: 'Bangers', track: 3, stroke: 8, strokeC: '#111111', ext: 9, extC: '#d1121b', extA: 45, anim: 'bounce', adur: 0.45 }, { rot: -3, look: NO })),
  S('speech', 'Speech bubble', 'bold', [9, 7, 7, 7], T('Is that so?', 74, INK, { font: 'Fredoka', weight: 600, box: true, bubble: true, boxC: '#ffffff', boxA: 1, boxPad: 0.6, boxR: 0.5, anim: 'pop', adur: 0.3 }, { look: { shadow: 0.3 } })),
  S('manga', 'Comic bubble', 'bold', [8, 7, 6, 6], T('Wait, what?!', 78, '#111111', { font: 'Bangers', track: 2, box: true, bubble: true, boxC: '#ffffff', boxA: 1, boxPad: 0.6, boxR: 0.5, boxS: 5, boxSC: '#000000', anim: 'pop', adur: 0.3 }, { look: NO })),
  /* ---- stylish ---- */
  S('hand', 'Handwritten', 'art', [8, 8, 9, 9], T('look here', 150, W, { font: 'Caveat', weight: 700, ...SH, anim: 'wipe', adur: 0.9 }, { rot: -3 })),
  S('neon', 'Neon', 'art', [8, 8, 8, 8], T('Open all night', 150, '#fff2fd', { font: 'Pacifico', shadow: true, shC: '#ff3fd0', shB: 34, shX: 0, shY: 0, anim: 'flicker', adur: 0.9 }, { look: { shadow: 0, glow: 0.9, glowC: '#ff3fd0', glowAmt: 1 } })),
  S('glass', 'Glass card', 'art', [9, 9, 8, 7], T('A note on glass', 74, W, { font: 'Manrope', weight: 700, box: true, glass: true, boxC: '#ffffff', boxA: 0.16, boxPad: 0.6, boxR: 0.35, boxS: 1.5, boxSC: '#ffffff', anim: 'fadeup', adur: 0.5 }, { look: NO }), { bg: '#466a86' }),
  S('cut', 'Paper cut-out', 'art', [9, 8, 8, 7], T('Cut it out', 170, '#f6efdf', { font: 'Dela Gothic One', anim: 'pop', adur: 0.4 }, { rot: -2, look: { shadow: 0.55, tex: 'r:paper', fx: 'escis' } }), { bg: '#2f5d62' }),
  S('stamp', 'Rubber stamp', 'art', [8, 8, 7, 7], T('Top secret', 130, '#d3262b', { font: 'Staatliches', track: 6, box: true, boxA: 0, boxPad: 0.3, boxR: 0.12, boxS: 7, boxSC: '#d3262b', anim: 'slam', adur: 0.28 }, { rot: -8, look: { shadow: 0, fx: 'estamp' } }), { bg: '#e9dfc9' }),
  S('brush', 'Marker pen', 'art', [8, 7, 8, 8], T('No way out', 140, W, { font: 'Permanent Marker', ...SH, anim: 'wipe', adur: 0.7 }, { rot: -2 })),
  S('glitch', 'Glitch', 'art', [8, 8, 8, 7], T('Signal lost', 160, W, { font: 'Archivo Black', tcase: 'upper', rgb: 6, anim: 'glitch', adur: 0.6 }, { look: NO })),
  S('sign', 'Signature', 'art', [6, 9, 8, 7], T('Yours, always', 190, W, { font: 'Great Vibes', ...SH, anim: 'wipe', adur: 1.3 })),
  S('retro', 'Retro sunset', 'art', [8, 8, 8, 6], T('Summer 84', 180, '#ffd166', { font: 'Righteous', fill: 'grad', c2: '#ef476f', ang: 90, ext: 8, extC: '#5b2a86', extA: 70, anim: 'bounce', adur: 0.45 }, { look: NO })),
  S('hud', 'Tech screen', 'art', [7, 8, 7, 6], T('Target found', 82, '#3cf2ff', { font: 'Orbitron', weight: 700, tcase: 'upper', track: 10, hud: true, hi: '#ff2fd0', shadow: true, shC: '#3cf2ff', shB: 18, shX: 0, shY: 0, anim: 'type', stag: 0.04 }, { look: NO })),
  S('monoton', 'Neon sign', 'art', [6, 8, 7, 6], T('Jazz club', 170, '#8df5ff', { font: 'Monoton', shadow: true, shC: '#19c8ff', shB: 30, shX: 0, shY: 0, anim: 'flicker', adur: 0.9 }, { look: { shadow: 0, glow: 0.6, glowC: '#19c8ff' } })),
  S('groovy', 'Seventies', 'art', [8, 8, 7, 6], T('Good old days', 150, '#ffb347', { font: 'Shrikhand', ...HARD, shC: '#7a2f0c', shX: 6, shY: 6, anim: 'wave' }, { look: NO })),
  S('chalk', 'Chalk', 'art', [8, 7, 6, 7], T('Lesson one', 170, '#f3f3ec', { font: 'Covered By Your Grace', track: 2, anim: 'wipe', adur: 0.9 }, { look: { shadow: 0, fx: 'whand' } }), { bg: '#2b4a3c' }),
  S('curved', 'Curved', 'art', [8, 7, 6, 7], T('All around it', 110, W, { font: 'Righteous', curve: 52, ...SH, anim: 'fadeup', adur: 0.6 })),
  S('west', 'Old poster', 'art', [8, 7, 6, 5], T('Wanted', 230, '#4a2a12', { font: 'Rye', track: 2, anim: 'slam', adur: 0.35 }, { look: { shadow: 0, fx: 'wprint' } }), { bg: '#e6d2a6' }),
  S('pixel', 'Pixel game', 'art', [7, 6, 7, 5], T('Press start', 88, '#7dff8a', { font: 'Press Start 2P', ...HARD, shC: '#0b5a22', shX: 6, shY: 6, anim: 'type', stag: 0.07 }, { look: NO })),
  S('wave', 'Wave', 'art', [7, 6, 6, 6], T('Hello there', 150, '#9be8ff', { font: 'Fredoka', weight: 700, ...SH, anim: 'wave' })),
  /* ---- Hindi ---- */
  S('hbox', 'Hindi word in a box', 'hin', [10, 9, 10, 10], T('हर शब्द चमकता है', 86, W, { font: 'Mukta', weight: 800, hi: '#e58a00', ...SH, anim: 'hlword', adur: 0.36 }), LOW),
  S('hhead', 'Hindi headline', 'hin', [10, 9, 9, 10], T('आपातकाल की *रात*', 150, W, { font: 'Rozha One', hi: Y, lh: 1.3, ...SH, anim: 'word', adur: 0.45, stag: 0.08 })),
  S('hcreator', 'Hindi creator captions', 'hin', [10, 8, 10, 9], T('ये बात कोई नहीं बताता', 98, W, { font: 'Baloo 2', weight: 800, stroke: 7, strokeC: '#000000', ...HARD, hi: Y, anim: 'hilite', adur: 0.38 }, { look: NO }), LOW),
  S('hbreak', 'Hindi breaking news', 'hin', [10, 9, 9, 8], [T('बड़ी ख़बर', 50, W, { font: 'Mukta', weight: 800, box: true, boxC: '#d1121b', boxA: 1, boxPad: 0.3, boxR: 0, anim: 'wipe', adur: 0.35 }, { look: NO }), T('संसद में बिल पास हुआ', 72, INK, { font: 'Mukta', weight: 700, box: true, boxC: '#ffffff', boxA: 1, boxPad: 0.28, boxR: 0, anim: 'wipe', adur: 0.5 }, { dly: 0.2, main: 1, look: NO })], { ...LL, al: 'l', gap: 0 }),
  S('hname', 'Hindi name bar', 'hin', [10, 9, 8, 9], [T('राम करण बेनीवाल', 66, W, { font: 'Mukta', weight: 800, align: 'left', ...SH, anim: 'fadeup', adur: 0.45 }), T('किसान, राजस्थान', 42, '#e9e4da', { font: 'Mukta', weight: 500, align: 'left', ...SH, anim: 'fadeup', adur: 0.45 }, { dly: 0.15 })], { ...LL, bar: ['#f2b705', 9, 24], gap: -8 }),
  S('hplace', 'Hindi date and place', 'hin', [10, 9, 8, 9], [T('नई दिल्ली', 118, W, { font: 'Khand', weight: 700, align: 'left', ...SH, anim: 'wipe', adur: 0.6 }), T('26 जून 1975', 46, '#e9e4da', { font: 'Mukta', weight: 500, align: 'left', ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.35 })], { ...LL, al: 'l', gap: -20 }),
  S('hreel', 'Hindi reel title', 'hin', [10, 9, 9, 9], T('ये किसी ने\nनहीं बताया', 100, INK, { font: 'Mukta', weight: 800, lh: 1.42, box: true, boxL: true, boxC: '#ffffff', boxA: 1, boxPad: 0.26, boxR: 0.22, anim: 'fadeup', adur: 0.35 }, { look: NO })),
  S('hchap', 'Hindi chapter', 'hin', [9, 9, 7, 8], [T('पहला अध्याय', 42, '#d9d2c4', { font: 'Mukta', weight: 600, ...SH, anim: 'fadeup', adur: 0.6 }), T('केदारनाथ', 170, CREAM, { font: 'Tiro Devanagari Hindi', lh: 1.25, ...SH, anim: 'blur', adur: 0.9 }, { dly: 0.2, main: 1 }), L(150, 4, '#f2b705', { dly: 0.6 })], { gap: 0 }),
  S('h3d', 'Hindi yellow 3D', 'hin', [9, 7, 8, 8], T('महा मुकाबला', 160, Y, { font: 'Baloo 2', weight: 800, ext: 13, extC: '#8a3b00', extA: 60, ...SH, shB: 24, shY: 10, anim: 'slam', adur: 0.35 }, { look: NO })),
  S('hquote', 'Hindi quote', 'hin', [9, 9, 7, 7], [T('“', 240, '#f2b705', { font: 'Playfair Display', weight: 900, lh: 0.62, align: 'left', anim: 'blur', adur: 0.5 }), T('तुम मुझे ख़ून दो,\nमैं तुम्हें आज़ादी दूँगा।', 80, W, { font: 'Martel', weight: 600, align: 'left', lh: 1.4, ...SH, anim: 'fadeup', adur: 0.6 }, { dly: 0.2, main: 1 }), T('सुभाष चंद्र बोस', 40, '#d9d2c4', { font: 'Mukta', weight: 600, align: 'left', ...SH, anim: 'fadeup', adur: 0.5 }, { dly: 0.7 })], { gap: 6, al: 'l' }),
  S('hhand', 'Hindi handwritten', 'hin', [8, 8, 8, 8], T('मेरी डायरी से', 130, W, { font: 'Kalam', weight: 700, ...SH, anim: 'wipe', adur: 0.9 }, { rot: -2 })),
  S('hyatra', 'Hindi poster', 'hin', [8, 8, 7, 7], T('जय जवान', 180, '#ffcf5c', { font: 'Yatra One', ...HARD, shC: '#8a2b0c', shX: 6, shY: 6, anim: 'pop', adur: 0.4 }, { look: NO })),
  S('hmodak', 'Hindi sticker', 'hin', [8, 7, 7, 6], T('अरे वाह', 210, '#ff5d73', { font: 'Modak', stroke: 11, strokeC: '#ffffff', anim: 'bounce', adur: 0.5 }, { look: { shadow: 0.4 } })),
  /* ---- simple ---- */
  S('plain', 'Plain text', 'plain', [10, 8, 7, 10], T('Your text', 100, W, { font: 'Inter', weight: 500, lh: 1.2 })),
  S('soft', 'Soft title', 'plain', [10, 9, 8, 10], T('Your title', 130, W, { font: 'Montserrat', weight: 600, ...SH, anim: 'blur', adur: 0.7 })),
  S('serifp', 'Plain serif', 'plain', [9, 9, 7, 9], T('Your title', 130, W, { font: 'Lora', weight: 600, ...SH, anim: 'fadeup', adur: 0.5 })),
  S('namep', 'Name pill', 'plain', [10, 8, 7, 8], T('Arun Kumar', 60, INK, { font: 'Hanken Grotesk', weight: 700, box: true, boxC: '#ffffff', boxA: 1, boxPad: 0.45, boxR: 0.5, anim: 'fadeup', adur: 0.35 }, { look: { shadow: 0.25 } })),
  S('date', 'Date', 'plain', [10, 8, 7, 8], T('12 June 1975', 74, W, { font: 'Oswald', weight: 500, tcase: 'upper', track: 10, ...SH, anim: 'track', adur: 0.9 })),
  S('small', 'Small label', 'plain', [9, 8, 7, 8], T('Part one', 44, W, { font: 'Inter', weight: 600, tcase: 'upper', track: 22, ...SH, anim: 'fadeup', adur: 0.4 })),
];
export const styleById = (id) => STYLES.find((s) => s.id === id);

/* ---- the order: by its rating, and a little by how often this person uses it ---- */
const KEY = 'dc2-textstyles'; let mem = { star: [], use: {} }; try { const m = JSON.parse(localStorage.getItem(KEY) || '{}'); mem = { star: Array.isArray(m.star) ? m.star : [], use: m.use || {} }; } catch { /* private window */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* only for now */ } };
export const rating = (s) => 0.3 * s.rate[0] + 0.3 * s.rate[1] + 0.2 * s.rate[2] + 0.2 * s.rate[3];
const liked = (s) => rating(s) + Math.min(1.2, 0.35 * Math.log2(1 + (mem.use[s.id] || 0)));
export const ranked = (L) => L.map((s, i) => [liked(s), i, s]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]);
export const topPicks = (n = 12) => { const o = [], per = {}; for (const s of ranked(STYLES.filter((x) => x.sec !== 'plain'))) { per[s.sec] = (per[s.sec] || 0) + 1; if (per[s.sec] <= 3) o.push(s); if (o.length === n) break; } return o; };
export const isStar = (id) => mem.star.includes(id); export const starredOnes = () => mem.star; export function star(id) { mem.star = isStar(id) ? mem.star.filter((x) => x !== id) : [...mem.star, id]; save(); return isStar(id); }
export function moveStar(id, to) { mem.star = mem.star.filter((x) => x !== id); mem.star.splice(to, 0, id); save(); }
export function usedStyle(id) { mem.use[id] = (mem.use[id] || 0) + 1; save(); }

/* ---- making it ---- */
export const mainOf = (s) => s.parts.find((p) => p.main) || s.parts.find((p) => p.text);
const lookOf = (o = {}) => { const k = { shadow: 0, ...o }; delete k.fx; if (k.tex) Object.assign(k, { texBlend: 'multiply', texAmt: 0.8, texSc: 1, texBoil: 0 }); return k; };
/** the effect that belongs to a style; it goes again when another style is put on */
const layOf = (o = {}) => (o.fx ? [{ id: D.uid('f'), type: o.fx, on: true, blend: 'source-over', amt: 1, st: 1, f: { ...D.fxDefaults(o.fx), sd: 7, ...(o.fx === 'estamp' ? { own: 'o' } : {}) } }] : []);
/** the text settings of a part. Words in Hindi keep a typeface that has Hindi letters */
export function txOf(p, words) { const x = { ...M.TX(), weight: 400, ...structuredClone(p.tx) }; if (isHindi(words)) { if (!hasHindi(x.font)) { x.font = 'Mukta'; x.weight = Math.max(600, x.weight); x.lh = Math.max(1.3, x.lh); x.track = 0; } if (x.hiF && !hasHindi(x.hiF)) x.hiF = ''; } return x; }
/** the fonts have to be there before anything can be measured */
export const fontsOf = (s, words) => Promise.all(s.parts.filter((p) => p.text).flatMap((p) => { const w = (p === mainOf(s) && words) || p.text, x = txOf(p, w); return [ensureFont(x.font, nearW(x.font, x.weight), x.italic, w), x.hiF && ensureFont(x.hiF, nearW(x.hiF, x.hiW), x.hiI, w)]; }).filter(Boolean));
/**
 * the items of a style. o: { size: [w, h] of the picture, a, b: from and to, words for its main line, fill: how much of the picture it takes (small previews), scale }
 * Returns { items, main }: more than one item stands in a group
 */
export function buildStyle(s, o) {
  const [W0, H0] = o.size, tall = H0 > W0 * 1.1, mk = (k) => { const P = s.parts.map((p) => { if (p.line) return { p, w: p.line[0] * k, h: p.line[1] * k }; const words = (p === mainOf(s) && o.words) || p.text, it = M.mkItem('text', o.a, o.b, { text: words, size: Math.max(6, Math.round(p.size * k)), color: p.color, tx: txOf(p, words), look: lookOf(p.look), ...(p.look && p.look.fx ? { layers: layOf(p.look) } : {}) }), l = layout(it), pad = it.tx.box ? it.tx.boxPad * it.size : 0; return { p, it, w: l.bw + 2 * pad, h: l.bh + (it.tx.box ? 1.6 * pad : 0) }; }), gap = (s.gap || 0) * k, bar = s.bar ? (s.bar[1] + s.bar[2]) * k : 0, cp = s.card ? s.card[1] * k : 0; return { P, gap, bar, cp, w: Math.max(...P.map((x) => x.w)) + bar + 2 * cp, h: P.reduce((n, x) => n + x.h, 0) + gap * (P.length - 1) + 2 * cp }; };
  let k = (Math.min(W0, H0) / 1080) * (o.scale || 1), B = mk(k); const maxW = W0 * (o.fill ? o.fill[0] : tall ? 0.88 : 0.9), maxH = H0 * (o.fill ? o.fill[1] : 0.8), f = Math.min(maxW / B.w, maxH / B.h); if (f < 1 || o.fill) B = mk((k *= Math.min(f, o.fill ? 3 : 1)));
  const mx = W0 * 0.065, my = H0 * (tall ? 0.2 : 0.11), at = o.fill ? 'c' : s.at || 'c', cx = at === 'll' || at === 'ul' ? mx + B.w / 2 : at === 'lr' ? W0 - mx + 0 - B.w / 2 : W0 / 2, cy = at === 'll' || at === 'lr' ? H0 - my - B.h / 2 : at === 'ul' ? my + B.h / 2 : o.fill ? H0 / 2 : Math.min(H0 * (s.y ? (tall && s.y > 0.8 ? 0.74 : s.y) : 0.5), H0 * 0.97 - B.h / 2), left = s.al === 'l' || s.bar, x0 = cx - B.w / 2 + B.cp + B.bar, items = [], put = (it, x, y, dly = 0) => { it.a.x = M.r3(x / W0); it.a.y = M.r3(y / H0); it.start = M.t3(Math.min(o.b - 0.2, o.a + dly)); items.push(it); return it; };
  const bare = (w, h, c, name, r) => { const al = c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1; return M.mkItem('shape', o.a, o.b, { shape: r ? 'rrect' : 'rect', name, size: Math.round(w), color: c.slice(0, 7), space: 'screen', sh: D.mkSh(r ? 'rrect' : 'rect', { asp: h / w, ...(r ? { rad: r } : {}) }), a: { op: al } }); };
  if (s.card) { const c = bare(B.w, B.h, s.card[0], 'Card', Math.min(0.5, s.card[2] / 200)); c.in = { k: 'fade', d: 0.35 }; put(c, cx, cy); }
  if (s.bar) { const h = B.h * 0.86, c = bare(s.bar[1] * k, h, s.bar[0], 'Bar'); c.in = { k: 'stretch', d: 0.35 }; put(c, cx - B.w / 2 + (s.bar[1] * k) / 2, cy); }
  let y = cy - B.h / 2 + B.cp, main = null; for (const { p, it, w, h } of B.P) { const x = left ? x0 + w / 2 : cx; if (p.line) { const c = bare(w, Math.max(1, h), p.color, 'Line'); c.in = { k: 'wipe', d: 0.6 }; put(c, x, y + h / 2, p.dly); } else { if (p.rot) it.a.rot = p.rot; put(it, x, y + h / 2, p.dly); if (p === mainOf(s)) main = it; } y += h + B.gap; }
  return { items, main, k, at: [cx, cy] };
}
/** what a text says; captions say many lines */
export const wordsOf = (it) => (it.caps ? it.caps.list.slice(0, 200).flatMap((l) => l.w.map((w) => w[0])).join(' ') : it.text || '');
/** puts a style on a text that is there already: its words, place and moments stay */
export function wear(it, s) { const p = mainOf(s); it.style = 'custom'; it.tx = txOf(p, wordsOf(it)); it.color = p.color; const L = lookOf(p.look), was = (it.layers || []).filter((x) => !x.st), now = layOf(p.look); if (was.length + now.length) it.layers = [...now, ...was]; else delete it.layers; for (const q of ['shadow', 'glow', 'glowC', 'glowAmt', 'edge', 'rough', 'tex']) { if (L[q] !== undefined) it.look[q] = structuredClone(L[q]); else if (q === 'glow' || q === 'edge') it.look[q] = 0; else if (q === 'rough' || q === 'tex') delete it.look[q]; } for (const q of ['texBlend', 'texAmt', 'texSc', 'texBoil']) if (L[q] !== undefined) it.look[q] = L[q]; }
export { FONTMAP };
