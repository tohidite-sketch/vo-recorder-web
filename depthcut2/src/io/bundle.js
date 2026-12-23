// One file that holds a project and all its pictures, videos and sounds, to carry it to another device.
import { store } from './media.js';
const MAGIC = 'DCPACK01';
/** first 8 bytes say what it is, the next 4 how long the list is, then the list, then the files one after another */
export function pack(P, media, names) { const F = names.map((n) => media.get(n)).filter((a) => a && a.blob), head = new TextEncoder().encode(JSON.stringify({ project: P, files: F.map((a) => ({ name: a.name, type: a.blob.type || '', size: a.blob.size })) })), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, head.length, true); return new Blob([MAGIC, len, head, ...F.map((a) => a.blob)], { type: 'application/octet-stream' }); }
export const isPack = async (f) => (await f.slice(0, 8).text()) === MAGIC;
/** put its files in place for a new project, and give back the project */
export async function unpack(f, id) { const n = new DataView(await f.slice(8, 12).arrayBuffer()).getUint32(0, true); let j; try { j = JSON.parse(await f.slice(12, 12 + n).text()); } catch { throw new Error('This project file is damaged.'); } let at = 12 + n; for (const x of j.files) { if (at + x.size > f.size) throw new Error('This project file is not complete. Copy it to this device again.'); const ok = await store.put('files', id + '/' + x.name, new Blob([await f.slice(at, at + x.size).arrayBuffer()], { type: x.type })); if (!ok) throw new Error('There is not enough free space on this device for this project.'); at += x.size; } return j.project; }
