// Draws the rooms and checks that no part of them is empty, and that a partly redrawn room matches the whole one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawRoom, shelfAreas, tall, CAT, LAMP_GLOW, W } from '../art/room.js';
import { invented } from '../js/samples.js';
import { spine, stageOf } from '../js/library.js';

for (const n of [0, 1, 9, 10, 24, 25, 49, 50, 99, 100, 400]) test(`the room with ${n} books is complete`, () => {
  const stage = stageOf(n), books = invented(n).map(spine), whole = drawRoom({ stage, books }); assert.equal(whole.h, tall(stage)); assert.equal(whole.data.findIndex((v) => v < 0), -1);
  for (const part of [CAT, LAMP_GLOW, ...shelfAreas(stage)]) { const c = drawRoom({ stage, books, part }); let off = 0; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (c.data[y * c.w + x] !== whole.data[(y + c.oy) * W + x + c.ox]) off++; assert.equal(off, 0, `part ${part}`); }
});
test('everything around the books stays as it was when a book is added', () => {
  for (const n of [9, 24, 49, 99, 140]) { const stage = stageOf(n - 1), [a, b] = [n - 1, n].map((k) => drawRoom({ stage, books: invented(140).slice(0, k).map(spine) })), areas = shelfAreas(stage), high = tall(stage) - 956; for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) { const x = i % W, y = Math.floor(i / W) - high; assert.ok(areas.some(([l, t, r, d]) => x >= l && x < r && y >= t && y < d), `${n} books: ${x}, ${y}`); } }
});
