// The rules for the librarian's one old book a day. All books here are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choose, handedOver, waiting, validDaily } from '../js/daily.js';
import { addDays } from '../js/cycle.js';
import { openStore } from '../js/store.js';

const TODAY = '2026-03-01', at = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
const book = (id, ago, written = ago) => ({ id, note: `note ${id}`, title: '', type: 'cute', date: addDays(TODAY, -ago), at: at(addDays(TODAY, -written)), look: 1 });
const phone = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };

test('without books, or with only books from today, there is nothing to hand over', () => { for (const books of [[], [book('a', 0)], [book('a', 400, 0)]]) { assert.equal(choose(books, TODAY), null); assert.equal(waiting(books, TODAY, null), false); } });
test('a book from yesterday is enough, but one that rested for a week goes first', () => { assert.equal(choose([book('a', 1)], TODAY).book.id, 'a'); for (const r of [0, 0.5, 0.999]) assert.equal(choose([book('a', 1), book('b', 7), book('c', 6)], TODAY, null, () => r).book.id, 'b'); });
test('the same book stays for the whole day, also when others are added', () => { const books = [book('a', 20), book('b', 30)], { daily } = choose(books, TODAY); assert.equal(handedOver([...books, book('c', 9)], TODAY, daily).id, daily.id); assert.equal(waiting(books, TODAY, daily), false); });
test('the next day brings another one', () => { const books = [book('a', 20), book('b', 30)], { daily } = choose(books, TODAY), next = addDays(TODAY, 1); assert.equal(handedOver(books, next, daily), null); assert.equal(waiting(books, next, daily), true); assert.notEqual(choose(books, next, daily).book.id, daily.id); });
test('if the book of today was deleted, another one can be picked', () => { const books = [book('a', 20), book('b', 30)], { daily } = choose(books, TODAY), left = books.filter((b) => b.id !== daily.id); assert.equal(waiting(left, TODAY, daily), true); const again = choose(left, TODAY, daily); assert.equal(again.book.id, left[0].id); assert.deepEqual(again.daily.seen, [left[0].id]); });
test('every old book gets its turn before one comes back, and never twice in a row', () => {
  const books = Array.from({ length: 9 }, (_, i) => book(`b${i}`, 10 + i)); let daily = null, day = TODAY, before = null;
  for (let round = 0; round < 4; round++) { const had = new Set(); for (let i = 0; i < 9; i++) { const pick = choose(books, day, daily); assert.notEqual(pick.book.id, before); had.add(pick.book.id); before = pick.book.id; daily = pick.daily; day = addDays(day, 1); } assert.ok(had.size >= 8, `round ${round}: ${had.size}`); if (!round) assert.equal(had.size, 9); }
});
test('a single book comes back every day', () => { const only = [book('a', 40)]; let { daily } = choose(only, TODAY); for (let i = 1; i < 4; i++) { const pick = choose(only, addDays(TODAY, i), daily); assert.equal(pick.book.id, 'a'); daily = pick.daily; assert.deepEqual(daily.seen, ['a']); } });
test('it is really random', () => { const books = Array.from({ length: 5 }, (_, i) => book(`b${i}`, 10 + i)), got = new Set(); for (let i = 0; i < 5; i++) got.add(choose(books, TODAY, null, () => (i + 0.5) / 5).book.id); assert.equal(got.size, 5); });
test('the day is remembered on the phone, and test mode leaves it alone', () => {
  const p = phone(), daily = { date: TODAY, id: 'a', seen: ['a'] }; openStore(p).keepDaily(daily); const store = openStore(p); assert.deepEqual(store.daily, daily);
  store.startTest([book('t', 9)]); assert.equal(store.daily, null); store.keepDaily({ date: TODAY, id: 't', seen: ['t'] }); assert.equal(store.daily.id, 't'); store.stopTest(); assert.deepEqual(store.daily, daily); assert.deepEqual(openStore(p).daily, daily); assert.ok([...p.m.keys()].every((k) => k.startsWith('library-app')));
});
test('damaged memory of the day is ignored, and a full phone still works', () => {
  for (const bad of ['{', '3', 'null', '{"date":"x","id":"a","seen":[]}', '{"date":"2026-03-01","id":4,"seen":[]}', '{"date":"2026-03-01","id":"a"}']) assert.equal(openStore(phone({ 'library-app.daily': bad })).daily, null); assert.equal(validDaily(null), false);
  const full = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} }, store = openStore(full), daily = { date: TODAY, id: 'a', seen: ['a'] }; store.keepDaily(daily); assert.deepEqual(store.daily, daily);
});
