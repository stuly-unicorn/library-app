// Nothing that was written may get lost: a full phone, damaged data, older backups, wrong passphrases and the locked drawer. Everything here is invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openStore } from '../js/store.js';
import { makeBackup, readBackup, openFile, valid, parts, empty, FORMAT, VERSION } from '../js/saved.js';
import { DRAWERS, PLACES, cleanLink, problemWith, withoutDrawer } from '../js/things.js';
import { inventedThings, invented, inventedPeriods } from '../js/samples.js';
import { problem, addDays } from '../js/cycle.js';

const BOOKS = 'library-app.books', PHRASE = 'an invented phrase', read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const phone = (start = {}) => { const m = new Map(Object.entries(start)); return { m, full: false, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (this.full) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };
const book = (i, o = {}) => ({ id: `id-${i}`, note: `Invented note ${i}`, title: '', type: 'other', date: '2025-06-01', at: 1000 + i, look: i, ...o }), some = (n) => Array.from({ length: n }, (_, i) => book(i));
const copies = (p) => [...p.m].filter(([k]) => k.startsWith(`${BOOKS}.damaged-`)), BROKEN = '{"version":3,"books":[{"id":';

test('damaged data on a full phone: the app still opens, and nothing is written over it until there is room for a copy', () => {
  const p = phone({ [BOOKS]: BROKEN }); p.full = true; const s = openStore(p); assert.ok(s.damaged); assert.equal(p.getItem(BOOKS), BROKEN);
  assert.throws(() => s.save(some(1))); assert.equal(p.getItem(BOOKS), BROKEN); assert.equal(s.books.length, 0); assert.throws(() => s.replace({ ...empty(), books: some(2), most: 2 })); assert.equal(p.getItem(BOOKS), BROKEN);
  p.full = false; s.save(some(1)); assert.deepEqual(copies(p).map(([, v]) => v), [BROKEN]); assert.equal(openStore(p).books.length, 1);
});

test('the only copy of damaged data is never written over, even when just the copy does not fit', () => {
  const p = phone({ [BOOKS]: BROKEN }), set = p.setItem; p.setItem = function (k, v) { if (k.includes('.damaged-')) throw new Error('QuotaExceededError'); set.call(this, k, v); };
  const s = openStore(p); assert.throws(() => s.save(some(1))); assert.equal(p.getItem(BOOKS), BROKEN);
});

test('opening the app again and again keeps one copy of damaged data', (t) => {
  let ms = 1e12; t.mock.method(Date, 'now', () => ++ms); const p = phone({ [BOOKS]: BROKEN }); for (let i = 0; i < 5; i++) openStore(p); assert.equal(copies(p).length, 1);
});

test('a very long note is still there tomorrow, with everything else', async () => {
  const long = 'An invented line that goes on. '.repeat(4000), p = phone(), s = openStore(p); s.save([...some(3), book(9, { note: long })]); s.keep({ things: [...inventedThings('2025-06-01'), { id: 'long', place: 'nook', kind: 'sick', text: long, at: 5, date: null, link: null, given: null }] });
  const again = openStore(p); assert.ok(!again.damaged); assert.equal(again.books.length, 4); assert.equal(again.books[3].note, long); assert.deepEqual(again.things, s.things);
  assert.deepEqual(parts(await readBackup(await makeBackup(again.real, PHRASE), PHRASE)), parts(again.real));
});

test('something the next start could not read is refused now, and what was there stays', () => {
  const p = phone(), s = openStore(p); s.save(some(2)); const before = p.getItem(BOOKS);
  for (const bad of [{ books: [book(1), book(1)] }, { books: [book(1, { note: '  ' })] }, { things: [{ id: 'x' }] }, { periods: [{ id: 'x' }] }]) assert.throws(() => s.keep(bad)); assert.equal(p.getItem(BOOKS), before); assert.equal(s.books.length, 2);
});

test('older backups open, are saved, and come back the same in a new backup', async () => {
  for (const version of [1, 2]) {
    const back = await readBackup(read(`./backup-v${version}.json`), PHRASE), p = phone(), s = openStore(p); assert.ok(back.books.length); assert.ok(back.things.length === 0 && back.drawers.length === DRAWERS.length); s.replace(back);
    const again = openStore(p); assert.ok(!again.damaged); assert.deepEqual(parts(again.real), parts(back)); const next = await makeBackup(again.real, PHRASE); assert.equal(JSON.parse(next).version, VERSION); assert.deepEqual(parts(await readBackup(next, PHRASE)), parts(back));
  }
});

test('a wrong passphrase never opens a backup, and the message says nothing was changed', async () => {
  const file = await makeBackup({ ...empty(), books: some(2), most: 2 }, PHRASE); // close, but not the same
  for (const pass of ['', ' ', 'An invented phrase', 'an invented phrase ', 'an invented phras', 'an  invented phrase']) await assert.rejects(readBackup(file, pass), /Nothing was changed/, `"${pass}"`);
  const accent = await makeBackup(empty(), 'caf\u00e9 invented'); assert.ok(await readBackup(accent, 'cafe\u0301 invented'), 'the same letters, typed on another keyboard');
});

test('a backup that is cut off, changed anywhere or empty inside is refused before anything is replaced', async () => {
  const p = phone(), s = openStore(p); s.save(some(3)); const before = [...p.m], file = await makeBackup(s.real, PHRASE), data = JSON.parse(file), change = (o) => JSON.stringify({ ...data, ...o });
  for (const at of [0.2, 0.6, 0.99]) await assert.rejects(readBackup(file.slice(0, Math.floor(file.length * at)), PHRASE), /not a backup/);
  for (const k of ['salt', 'iv', 'locked']) { await assert.rejects(readBackup(change({ [k]: undefined }), PHRASE), /not a backup/, k); for (const bad of ['', '@@@', `A${data[k].slice(1)}` === data[k] ? `B${data[k].slice(1)}` : `A${data[k].slice(1)}`]) await assert.rejects(readBackup(change({ [k]: bad }), PHRASE), /Nothing was changed/, `${k}: ${bad.slice(0, 8)}`); }
  for (const turns of [1, 1.5, '600000', 1e9, null]) assert.throws(() => openFile(change({ turns })), /damaged/); for (const version of [null, '3', 2.5]) assert.throws(() => openFile(change({ version }))); assert.throws(() => openFile(change({ format: `${FORMAT}s` })), /not a backup/);
  for (const inside of [{}, { ...empty(), books: [{ id: 'x' }], most: 1 }, { ...empty(), books: some(3), most: 1 }, { ...empty(), things: [{ id: 'x' }] }]) await assert.rejects(makeBackup(inside, PHRASE).then((f) => readBackup(f, PHRASE)), /damaged, so nothing was changed/);
  assert.deepEqual([...p.m], before);
});

test('a restore that does not fit changes nothing, and what it replaces is kept', () => {
  const p = phone(), s = openStore(p); s.save(some(3)); const before = [...p.m]; p.full = true; assert.throws(() => s.replace({ ...empty(), books: some(9), most: 9 })); assert.deepEqual([...p.m], before); assert.equal(s.books.length, 3);
  p.full = false; const old = p.getItem(BOOKS); s.replace({ ...empty(), books: some(9), most: 9 }); assert.equal(p.getItem(`${BOOKS}.before-restore`), old); assert.equal(openStore(p).books.length, 9);
});

test('a year of random taps always gives a library that opens again', async () => {
  let seed = 7; const random = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; }, p = phone(); let s = openStore(p), id = 0; const pickOne = (list) => list[random(list.length)], TODAY = '2026-06-01';
  s.save(invented(20)); s.keep({ periods: inventedPeriods('spring'), things: inventedThings('2025-06-01') });
  for (let i = 0; i < 700; i++) {
    const what = random(9), { books, periods, things, drawers } = s;
    if (what < 2) s.save([...books, book(i, { id: `n${id++}`, note: pickOne(['x', '🙂', ' word \n', '“q”\u2028']), date: addDays('2025-01-01', random(500)), type: pickOne(['cute', 'funny', 'said', 'other']) })]);
    else if (what === 2 && books.length) s.save(books.filter((b) => b !== pickOne(books)));
    else if (what === 3) { const start = addDays('2024-01-01', random(850)), next = { id: `p${id++}`, start, end: random(2) ? addDays(start, random(20)) : null, at: i, answer: null }; if (!problem(periods, next, TODAY)) s.keep({ periods: [...periods, next] }); }
    else if (what === 4 && periods.length) s.keep({ periods: periods.filter((x) => x !== pickOne(periods)) });
    else if (what < 7) { const place = pickOne(Object.keys(PLACES)), gift = place === 'gifts', kinds = place === 'cards' ? drawers : PLACES[place].kinds; if (!kinds.length) continue; const next = { id: `t${id++}`, place, kind: pickOne(kinds).id, text: 'Invented', at: i, date: gift ? '2025-05-05' : null, link: gift ? cleanLink(pickOne(['', 'shop.example/ä b', 'HTTP://Shop.example:80/a?b#c', 'süß.example', 'shop.example:8080'])) : null, given: gift && random(2) ? '2025-05-06' : null }; assert.equal(problemWith(next, TODAY), null); s.keep({ things: [...things, next] }); }
    else if (what === 7) s.keep({ drawers: [...drawers, { id: `d${id++}`, name: `Drawer ${id}` }] });
    else if (drawers.length) { const { left, putBack } = withoutDrawer(s, pickOne(drawers).id); s.keep(left); if (random(2)) s.keep(putBack(s)); }
    const now = parts(s.real); assert.ok(valid(now), `step ${i}`); if (i % 20 === 0) { s = openStore(p); assert.ok(!s.damaged); assert.deepEqual(parts(s.real), now); }
  }
  assert.deepEqual(parts(await readBackup(await makeBackup(s.real, PHRASE), PHRASE)), parts(s.real));
});

// ---- the gift drawer -----------------------------------------------------------------------

// The real word is on purpose not in this project. So the same code is tried here with an invented word in its place.
async function lockWith(word) {
  const code = read('../js/lock.js'), salt = '00112233445566778899aabbccddeeff', turns = Number(/TURNS = (\d+)/.exec(code)[1]), raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']);
  const lock = Buffer.from(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(salt, 'hex'), iterations: turns }, raw, 256)).toString('hex'), made = code.replace(/SALT = '[0-9a-f]+', LOCK = '[0-9a-f]+'/, `SALT = '${salt}', LOCK = '${lock}'`); assert.notEqual(made, code);
  return (await import(`data:text/javascript,${encodeURIComponent(made)}`)).opens;
}
test('the drawer opens with the right word only, whatever the capitals and spaces around it', async () => {
  const opens = await lockWith('café lantern'); for (const word of ['café lantern', 'Café Lantern', '  CAFÉ LANTERN ', 'cafe\u0301 lantern']) assert.equal(await opens(word), true, word);
  for (const word of ['', 'café', 'cafe lantern', 'café  lantern', 'lantern café', 'café lanterns']) assert.equal(await opens(word), false, word);
});
test('gifts can only be read behind the lock: search and the daily book use books alone', () => {
  const app = read('../js/app.js'); assert.match(app, /find\(store\.books,/); assert.match(app, /if \(!\(await opens\(word\)\)\) throw/); for (const f of ['library', 'daily', 'desk', 'near', 'hall']) assert.doesNotMatch(read(`../js/${f}.js`), /\.things\b/, f);
});
