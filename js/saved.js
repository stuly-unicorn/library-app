// The shape of a saved library and of backup files: checking them, locking them, and bringing older ones up to date.
//
// Version 1: { books: [{ id, note, title, type, date, at, look }], most }
//            at is when it was written, look decides the cover, most is the largest number of books there has been.
// Version 2 adds { periods: [{ id, start, end, at, answer }], phases }: the cycle calendar, and whether it shows estimates.
// Version 3 adds { things, drawers }: the café corner, card catalogue, gift drawer and reading nook. See js/things.js.
import { TYPES, isDate } from './library.js';
import { DRAWERS, LONGEST, validThings } from './things.js';

export const VERSION = 3, FORMAT = 'library-app-backup', SHORTEST = 8;
const TURNS = 600000;

export const empty = () => ({ books: [], most: 0, periods: [], phases: true, things: [], drawers: DRAWERS });
export const parts = ({ books, most, periods, phases, things, drawers }) => ({ books, most, periods, phases, things, drawers }); // everything that is saved, and nothing else
export function upgrade(data, version) { let d = data; if (version < 2) d = { ...d, periods: [], phases: true }; if (version < 3) d = { ...d, things: [], drawers: DRAWERS }; return d; }

const text = (s, max) => typeof s === 'string' && s.length <= max;
export function valid(data) {
  const ids = new Set();
  return Boolean(data) && Array.isArray(data.books) && Number.isInteger(data.most) && data.most >= data.books.length && data.books.every((b) => b && text(b.id, 60) && b.id && !ids.has(b.id) && ids.add(b.id)
    && text(b.note, LONGEST) && b.note.trim() && text(b.title, 300) && TYPES.some((t) => t.id === b.type) && isDate(b.date) && Number.isFinite(b.at) && Number.isInteger(b.look) && b.look >= 0 && b.look < 100000) && Array.isArray(data.periods) && typeof data.phases === 'boolean' && validPeriods(data.periods) && validThings(data);
}
function validPeriods(periods) {
  const ids = new Set(), list = [...periods].sort((a, b) => (a?.start < b?.start ? -1 : 1));
  return list.every((p, i) => p && text(p.id, 60) && p.id && !ids.has(p.id) && ids.add(p.id) && isDate(p.start) && (p.end === null || (isDate(p.end) && p.end >= p.start)) && Number.isFinite(p.at)
    && (p.answer === null || (Number.isInteger(p.answer?.gap) && typeof p.answer.counts === 'boolean')) && (!i || (list[i - 1].end ?? list[i - 1].start) < p.start));
}

// ---- backup files, locked with a passphrase ------------------------------------------

const to64 = (bytes) => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); };
const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFrom(pass, salt, turns) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: turns }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const cover = (d) => new TextEncoder().encode(JSON.stringify([d.format, d.version, d.savedAt, d.turns])); // the readable part is sealed too, so it cannot be changed

export async function makeBackup(data, pass, now = new Date()) {
  if (pass.length < SHORTEST) throw new Error(`Use at least ${SHORTEST} characters.`);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), file = { format: FORMAT, version: VERSION, savedAt: now.toISOString(), turns: TURNS, salt: to64(salt), iv: to64(iv) };
  file.locked = to64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cover(file) }, await keyFrom(pass, salt, TURNS), new TextEncoder().encode(JSON.stringify(parts(data)))));
  return JSON.stringify(file, null, 1);
}

// Says whether a file looks like a backup, before asking for its passphrase. Throws with a message that can be shown on screen.
export function openFile(content) {
  let file; try { file = JSON.parse(content); } catch { /* said below */ }
  if (file?.format !== FORMAT || !['salt', 'iv', 'locked', 'savedAt'].every((k) => typeof file[k] === 'string')) throw new Error('That file is not a backup from this app.');
  if (!Number.isInteger(file.version) || file.version > VERSION) throw new Error('That backup was made by a newer version of the app.');
  if (!Number.isInteger(file.turns) || file.turns < 100000 || file.turns > 5000000) throw new Error('That backup is damaged, so nothing was changed.');
  return file;
}
// Returns everything that was saved, and savedAt, only when the whole file has been checked.
export async function readBackup(content, pass) {
  const file = openFile(content); let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(file.iv), additionalData: cover(file) }, await keyFrom(pass, from64(file.salt), file.turns), from64(file.locked)); }
  catch { throw new Error('That passphrase does not open this backup. If you are sure it is right, the file may be damaged. Nothing was changed.'); }
  let data; try { data = upgrade(JSON.parse(new TextDecoder().decode(plain)), file.version); } catch { /* said below */ }
  if (!valid(data)) throw new Error('That backup is damaged, so nothing was changed.');
  return { ...parts(data), savedAt: file.savedAt };
}
