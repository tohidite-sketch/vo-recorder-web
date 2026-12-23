// Keeps the heavy thinking away from the picture: runs ai-core.js in the background.
import { JOBS } from './ai-core.js';
let line = Promise.resolve(); self.onmessage = (e) => { const { id, f, a } = e.data; line = line.then(async () => { try { self.postMessage({ id, r: await JOBS[f](...a) }); } catch (x) { self.postMessage({ id, e: String((x && x.message) || x) }); } }); };
