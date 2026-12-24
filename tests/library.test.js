import test from 'node:test';
import assert from 'node:assert/strict';
import { stageOf, isDate, byDate, noteSize, label, find, pickLook, spine, STAGES, sayDate } from '../js/library.js';
import { ROOMS, ROOM, arrange, rowsOf, shown } from '../art/shelf.js';
import { plan } from '../art/books.js';

let n = 0; const book = (o = {}) => ({ id: `b${++n}`, note: 'An invented note', title: '', type: 'cute', date: '2025-01-01', at: n, look: (n * 7919) % 100000, ...o });

test('the library grows at 10, 25, 50 and 100 books', () => {
  assert.deepEqual([0, 9, 10, 24, 25, 49, 50, 99, 100, 5000].map(stageOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(STAGES.length, 5);
});

test('dates are real calendar dates, with month ends and leap years', () => {
  for (const d of ['2024-02-29', '2025-12-31', '2025-04-30']) assert.ok(isDate(d), d);
  for (const d of ['2025-02-29', '2025-04-31', '2025-13-01', '25-01-01', '', null, 20250101]) assert.ok(!isDate(d), String(d));
  assert.equal(sayDate('2025-03-01'), '1 March 2025');
});

test('books stand in date order, and by writing time within a day', () => {
  const a = book({ date: '2025-05-02' }), b = book({ date: '2025-05-01' }), c = book({ date: '2025-05-02' });
  assert.deepEqual(byDate([c, a, b]), [b, a, c]);
});

test('longer notes make thicker books', () => {
  const w = [5, 60, 200, 420, 4000].map((k) => plan(spine(book({ note: 'x'.repeat(k), look: 5 }))).w);
  assert.deepEqual([...w].sort((a, b) => a - b), w); assert.ok(w[3] - w[0] >= 7); assert.equal(w[3], w[4]); assert.equal(noteSize('x'.repeat(99999)), 1);
});

test('a book always looks the same, and new books differ from their neighbours', () => {
  const b = book(); assert.deepEqual(plan(spine(b)), plan(spine({ ...b })));
  let books = []; for (let i = 0; i < 60; i++) { const next = book({ type: 'cute', look: 0 }); next.look = pickLook(next, books); books = [...books, next]; }
  for (let i = 1; i < books.length; i++) { const [p, q] = [books[i - 1], books[i]].map((x) => plan(spine(x))); assert.ok(p.color !== q.color || p.look !== q.look || p.h !== q.h); }
});

const many = (count, size = 0.5) => Array.from({ length: count }, (_, i) => ({ id: i * 31 + 5, type: 'said', size }));
test('every room holds all its books without overlaps, even when every note is very long', () => {
  for (const [stage, room] of ROOMS.entries()) for (const size of [0, 0.4, 1]) for (let count = 0; count <= Math.min(room.holds, 110); count++) {
    const shelves = arrange(many(count, size), room), placed = shelves.flatMap((s) => s.items); assert.equal(placed.length, count, `stage ${stage}, ${count} books`);
    for (const { left, end, k, items } of shelves) { let x = left; for (const { b, foot } of items) { assert.ok(foot >= x - 0.01); assert.ok(b.w >= (k === 1 ? 6 : 3)); x = foot + b.w; } assert.ok(x <= end + 0.01, `stage ${stage}, ${count} books of size ${size} reach ${x}`); assert.ok(end <= left + ROOM); }
  }
});

test('each room is large enough until the next one is reached', () => { for (let i = 0; i + 1 < ROOMS.length; i++) assert.ok(ROOMS[i].holds >= STAGES[i + 1].at - 1, `stage ${i}`); assert.equal(ROOMS.length, STAGES.length); });

test('a larger room has books on every shelf, or on all but one, as soon as it is reached', () => { for (const i of [2, 3, 4]) assert.ok(arrange(many(STAGES[i].at), ROOMS[i]).filter((s) => !s.items.length).length <= 1, `stage ${i}`); });

test('the grand hall never fills up, no book is lost, and a new shelf only replaces the oldest one', () => {
  const room = ROOMS.at(-1); for (const count of [100, 101, 137, 1000]) {
    const rows = rowsOf(many(count), room); assert.equal(rows.flat().length, count); assert.deepEqual(rows.flat().map((b) => b.id), many(count).map((b) => b.id)); assert.ok(shown(rows, room).includes(rows.length - 1), 'the newest shelf is in the room');
  }
  for (let count = 120; count < 260; count++) { const [a, b] = [count, count + 1].map((c) => shown(rowsOf(many(c), room), room)); assert.ok(a.filter((r, i) => r !== b[i]).length <= 1, `from ${count} to ${count + 1}`); }
});

test('every book fits under the shelf above it', () => {
  for (const room of ROOMS) for (const s of room.slots) { const above = room.slots.filter((q) => q.x === s.x && q.k === s.k && q.y < s.y).map((q) => q.y); if (above.length) for (let id = 0; id < 400; id++) assert.ok(Math.round(plan({ id, type: 'cute', size: 1 }).h * s.k) < s.y - Math.max(...above) - (s.k === 1 ? 8 : 4)); }
});

test('search finds words in any order, ignoring capitals and accents', () => {
  const books = [book({ note: 'Laughed at the CAFÉ window' }), book({ note: 'Hummed a song', title: 'Window seat', type: 'funny' })];
  assert.equal(find(books, 'cafe laughed').length, 1); assert.equal(find(books, 'window').length, 2); assert.equal(find(books, 'window', 'funny').length, 1); assert.equal(find(books, 'nothing').length, 0); assert.equal(find(books).length, 2);
});

test('a book without a title is called by how its note begins', () => {
  assert.equal(label(book({ note: '  Two   spaces\nand a line ' })), 'Two spaces and a line'); assert.equal(label(book({ title: 'Named' })), 'Named'); assert.equal([...label(book({ note: '🙂'.repeat(200) }))].length, 60);
});
