import test from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../js/store.js';
import { readFileSync } from 'node:fs';
import { DRAWERS } from '../js/things.js';
import { inventedThings } from '../js/samples.js';
import { makeBackup, readBackup, valid as validAll, FORMAT, VERSION } from '../js/saved.js';

const none = { periods: [], phases: true, things: [], drawers: DRAWERS }, valid = (d) => validAll({ ...none, ...d }), period = (i, o = {}) => ({ id: `p-${i}`, start: `2025-0${i}-10`, end: null, at: 1000 + i, answer: null, ...o });

const phone = (start = {}) => { const m = new Map(Object.entries(start)); return { m, full: false, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (this.full) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };
const book = (i, o = {}) => ({ id: `id-${i}`, note: `Invented note ${i}`, title: '', type: 'other', date: '2025-06-01', at: 1000 + i, look: i, ...o });
const DAY = 86400000, some = (n, o) => Array.from({ length: n }, (_, i) => book(i, o));

test('notes are kept word for word', () => {
  const p = phone(), note = '  she said “ok”…\n\n\tteh  typo stays  🙂 \n'; openStore(p).save([book(1, { note, title: ' Two  spaces ' })]);
  const again = openStore(p).books[0]; assert.equal(again.note, note); assert.equal(again.title, ' Two  spaces ');
});

test('the library never shrinks when books are deleted', () => {
  const p = phone(), s = openStore(p); s.save(some(12)); s.save(some(3)); assert.equal(s.most, 12); assert.equal(openStore(p).most, 12);
});

test('damaged data is kept, not thrown away', () => {
  for (const bad of ['{"version":1,"books":[{"id":', '{"version":1,"books":[{"id":"x"}],"most":1}', '{"version":99,"books":[],"most":0}', '{"version":3,"books":[],"most":0,"periods":[],"phases":true}', 'null']) {
    const p = phone({ 'library-app.books': bad }), s = openStore(p); assert.ok(s.damaged, bad); assert.deepEqual(s.books, []);
    assert.ok([...p.m].some(([k, v]) => k.startsWith('library-app.books.damaged-') && v === bad));
  }
});

test('when the phone is full, saving says so and nothing changes', () => {
  const p = phone(), s = openStore(p); s.save(some(2)); p.full = true; assert.throws(() => s.save(some(3))); assert.equal(s.books.length, 2); s.keepDraft({ note: 'x' }); s.noteBackup();
});

test('test mode never touches real books', () => {
  const p = phone(), s = openStore(p); s.save(some(2)); const before = [...p.m];
  s.startTest(some(50)); s.save(some(51)); s.keepDraft({ note: 'x' }); assert.equal(s.books.length, 51); assert.deepEqual([...p.m], before); s.stopTest(); assert.equal(s.books.length, 2);
});

test('every key starts with library-app, because his apps share one address', () => {
  const p = phone(), s = openStore(p); s.save(some(1)); s.keepDraft({ note: 'x' }); s.noteBackup(); s.backupLater(); s.replace({ books: some(2), most: 2, ...none }); assert.ok([...p.m.keys()].every((k) => k.startsWith('library-app')));
});

test('a backup reminder comes after 10 new books or 30 days, and can wait a week', () => {
  const now = 100 * DAY, p = phone(), s = openStore(p); assert.ok(!s.backupDue(now));
  s.save(some(9, { at: now - DAY })); assert.ok(!s.backupDue(now)); s.save(some(10, { at: now - DAY })); assert.ok(s.backupDue(now));
  s.backupLater(now); assert.ok(!s.backupDue(now + 6 * DAY)); assert.ok(s.backupDue(now + 8 * DAY));
  s.noteBackup(now + 8 * DAY); assert.ok(!s.backupDue(now + 200 * DAY), 'nothing new since the last backup'); s.save([...s.books, book(99, { at: now + 9 * DAY })]); assert.ok(!s.backupDue(now + 37 * DAY)); assert.ok(s.backupDue(now + 38 * DAY));
});

test('a backup comes back exactly the same with the right passphrase', async () => {
  const data = { books: some(30, { note: 'Ünïcödé 🙂\nline' }), most: 41, periods: [period(1, { end: '2025-01-14' }), period(4, { answer: { gap: 90, counts: false } })], phases: false, things: inventedThings('2025-06-01'), drawers: [...DRAWERS, { id: 'mine', name: 'Clouds' }] }, file = await makeBackup(data, 'an invented phrase', new Date('2025-07-01T10:00:00Z')), back = await readBackup(file, 'an invented phrase');
  assert.deepEqual(back, { ...data, savedAt: '2025-07-01T10:00:00.000Z' });
});

test('a backup file shows nothing of what is inside', async () => {
  const file = await makeBackup({ books: [book(1, { note: 'Secret words', title: 'Secret title' })], most: 1 }, 'an invented phrase'); assert.ok(!/Secret|note|title/.test(file)); assert.ok(file.includes(FORMAT));
  assert.notEqual(JSON.parse(file).locked, JSON.parse(await makeBackup({ books: [book(1)], most: 1 }, 'an invented phrase')).locked);
});

test('a wrong passphrase, a changed file or another file changes nothing', async () => {
  const file = await makeBackup({ books: some(2), most: 2 }, 'an invented phrase'), change = (o) => JSON.stringify({ ...JSON.parse(file), ...o }), locked = JSON.parse(file).locked;
  await assert.rejects(readBackup(file, 'another phrase'), /passphrase/); await assert.rejects(readBackup(change({ savedAt: '2030-01-01T00:00:00.000Z' }), 'an invented phrase'), /passphrase/);
  await assert.rejects(readBackup(change({ locked: `${locked.slice(0, 20)}AAAA${locked.slice(24)}` }), 'an invented phrase'), /passphrase/); await assert.rejects(readBackup(change({ version: 99 }), 'an invented phrase'), /newer/);
  for (const other of ['', 'hello', '{}', '[]', '{"format":"another-app-backup"}']) await assert.rejects(readBackup(other, 'an invented phrase'), /not a backup/);
  await assert.rejects(makeBackup({ books: [], most: 0 }, 'short'), /at least 8/);
});

test('only complete, sensible books count as valid', () => {
  assert.ok(valid({ books: some(3), most: 3 })); assert.ok(!valid({ books: some(3), most: 2 }));
  for (const o of [{ note: '  ' }, { type: 'secret' }, { date: '2025-02-30' }, { id: '' }, { look: -1 }, { title: 5 }]) assert.ok(!valid({ books: [book(1, o)], most: 1 }), JSON.stringify(o)); assert.ok(!valid({ books: [book(1), book(1)], most: 2 }));
});

test('a library saved before there was a calendar opens with every book, and the original is kept', () => {
  const old = JSON.stringify({ version: 1, books: some(12), most: 30 }), p = phone({ 'library-app.books': old }), s = openStore(p); assert.ok(!s.damaged); assert.deepEqual(s.books, some(12)); assert.equal(s.most, 30); assert.deepEqual(s.periods, []); assert.equal(s.phases, true); assert.equal(p.getItem('library-app.books.v1'), old);
  s.keep({ periods: [period(1)] }); const again = openStore(p); assert.deepEqual(again.books, some(12)); assert.deepEqual(again.periods, [period(1)]); assert.equal(JSON.parse(p.getItem('library-app.books')).version, VERSION);
});

test('an older backup file still opens', async () => {
  const back = await readBackup(readFileSync(new URL('./backup-v1.json', import.meta.url), 'utf8'), 'an invented phrase'); assert.equal(back.books.length, 3); assert.equal(back.most, 12); assert.deepEqual(back.periods, []); assert.equal(back.phases, true);
  const p = phone(), s = openStore(p); s.replace(back); assert.equal(openStore(p).books.length, 3);
});

test('a full phone does not stop an older library from opening', () => { const p = phone({ 'library-app.books': JSON.stringify({ version: 1, books: some(2), most: 2 }) }); p.full = true; assert.equal(openStore(p).books.length, 2); });

test('books and periods are saved together, and changing one leaves the other alone', () => {
  const p = phone(), s = openStore(p); s.save(some(3)); s.keep({ periods: [period(1), period(2)] }); s.save(some(4)); s.keep({ phases: false }); const again = openStore(p); assert.equal(again.books.length, 4); assert.equal(again.periods.length, 2); assert.equal(again.phases, false);
  const before = [...p.m]; s.startTest(some(2), { periods: [period(3)], things: inventedThings() }); s.keep({ periods: [] }); assert.deepEqual([...p.m], before); s.stopTest(); assert.equal(s.periods.length, 2);
});

test('only sensible periods count as valid', () => {
  const ok = (...periods) => valid({ books: [], most: 0, periods }); assert.ok(ok(period(1), period(2, { end: '2025-02-14' }))); assert.ok(!ok(period(1), period(1))); assert.ok(!valid({ books: [], most: 0, phases: 'yes' }));
  for (const o of [{ start: '2025-02-30' }, { end: '2025-01-09' }, { end: '' }, { at: null }, { answer: {} }, { id: '' }]) assert.ok(!ok(period(1, o)), JSON.stringify(o)); assert.ok(!ok(period(1, { end: '2025-02-12' }), period(2)), 'overlapping');
});

test('logged dates are part of the backup reminder, and the time zone stays out of backups', async () => {
  const now = 100 * DAY, p = phone(), s = openStore(p); s.keep({ periods: [period(1, { at: now - DAY })] }); assert.ok(!s.backupDue(now)); assert.ok(s.backupDue(now + 30 * DAY));
  s.setZone('Pacific/Auckland'); assert.equal(openStore(p).zone, 'Pacific/Auckland'); const back = await readBackup(await makeBackup(s.real, 'an invented phrase'), 'an invented phrase'); assert.ok(!JSON.stringify(back).includes('Auckland')); s.setZone(null); assert.equal(s.zone, null);
});

test('a library with a calendar, but without the other rooms, opens with everything in it', async () => {
  const old = JSON.stringify({ version: 2, books: some(4), most: 9, periods: [period(1)], phases: false }), p = phone({ 'library-app.books': old }), s = openStore(p); assert.ok(!s.damaged); assert.deepEqual([s.books, s.most, s.periods, s.phases], [some(4), 9, [period(1)], false]); assert.deepEqual([s.things, s.drawers], [[], DRAWERS]); assert.equal(p.getItem('library-app.books.v2'), old);
  const back = await readBackup(readFileSync(new URL('./backup-v2.json', import.meta.url), 'utf8'), 'an invented phrase'); assert.deepEqual([back.books.length, back.most, back.periods.length, back.phases, back.things, back.drawers], [2, 12, 1, false, [], DRAWERS]);
});

test('the other rooms are saved, count for the backup reminder, and stay out of test mode', () => {
  const now = 100 * DAY, p = phone(), s = openStore(p), things = inventedThings('2025-06-01').map((t) => ({ ...t, at: now })); s.keep({ things }); s.keep({ drawers: [...DRAWERS, { id: 'mine', name: 'Clouds' }] }); const again = openStore(p); assert.deepEqual(again.things, things); assert.equal(again.drawers.length, 7); assert.ok(s.backupDue(now), 'more than 10 new entries');
  const before = [...p.m]; s.startTest(some(2)); assert.deepEqual([s.things, s.drawers], [[], DRAWERS]); s.keep({ things: inventedThings() }); s.keepNoteDraft({ text: 'x' }); assert.equal(s.noteDraft, null); s.startTest(some(20)); assert.ok(s.things.length, 'a larger room keeps the invented entries'); assert.deepEqual([...p.m], before); s.stopTest(); assert.deepEqual(s.things, things);
  s.keepNoteDraft({ text: 'half a thou' }); assert.equal(openStore(p).noteDraft.text, 'half a thou'); s.keepNoteDraft(null); assert.equal(s.noteDraft, null);
});
