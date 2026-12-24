// Draws the librarian in every pose, and the desk they stand behind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { librarian, mood, nodBack, AREA, HELD } from '../art/librarian.js';
import { alcove, counter, lyingBook, BACK, LYING } from '../art/lending.js';
import { frontCover } from '../art/closeup.js';
import { FAMILY } from '../art/colors.js';

const drawn = (c) => c.data.reduce((n, v) => n + (v >= 0), 0), book = { color: FAMILY.said[1], type: 'said' };
test('the room behind is complete, and the desk is see-through only above its edge', () => { const a = alcove(), c = counter(); assert.deepEqual([a.w, a.h, a.data.findIndex((v) => v < 0)], [440, 956, -1]); assert.equal(c.data.slice(BACK * 440).findIndex((v) => v < 0), -1); assert.ok(drawn(c) < 440 * 956 * 0.5); });
test('the librarian stays behind the desk in every pose, and every pose is different', () => {
  const poses = [{}, { lids: 1 }, { lids: 2 }, { nod: 9 }, { tilt: 0.12 }, { tilt: -0.16 }, { gaze: 1 }, { breath: 1 }, { duck: 0.5 }, { book }].map((p) => librarian(p)), [l, t, r, b] = AREA;
  for (const c of poses) { assert.deepEqual([c.ox, c.oy, c.w, c.h], [l, t, r - l, b - t]); for (let y = 0; y < c.h; y++) assert.ok(c.get(0, y) < 0 && c.get(c.w - 1, y) < 0, 'cut off at the side'); for (let x = 0; x < c.w; x++) assert.ok(c.get(x, 0) < 0, 'cut off at the top'); } assert.equal(new Set(poses.map((c) => c.data.join())).size, poses.length);
});
test('they can disappear completely behind the desk', () => assert.equal(drawn(librarian({ duck: 1 })) < 12000, true));
test('the book in their wings is the one that opens', () => { const c = librarian({ book }), [x, y, w, h] = HELD, cover = frontCover(w, h, book.color, book.type); let same = 0; for (let j = 4; j < 50; j++) for (let i = 4; i < w - 4; i++) same += c.get(x + i - AREA[0], y + j - AREA[1]) === cover.get(i, j); assert.ok(same / ((w - 8) * 46) > 0.95); });
test('the book of the day lies on the desk, in its own colour', () => { const pictures = Object.entries(FAMILY).map(([type, [color]]) => lyingBook({ color, type })); assert.equal(new Set(pictures.map((c) => c.data.join())).size, 4); for (const c of pictures) { assert.ok(drawn(c) > 2500 && drawn(c) < c.data.length); assert.ok(c.oy > BACK && c.ox < LYING[0]); } });
test('they blink slowly and doze off, and never flicker', () => {
  let closed = 0, longest = 0, last = 0, since = 99, dozed = false; for (let n = 0; n < 264 * 3; n++) { const { lids, nod, tilt, gaze } = mood(n); assert.ok([0, 1, 2].includes(lids) && nod >= 0 && nod <= 9 && Math.abs(tilt) <= 0.16 && Math.abs(gaze) <= 1); assert.ok(Math.abs(lids - last) <= 1, 'eyes move one step at a time'); if (lids === 2) { closed++; if (last !== 2) { assert.ok(since > 8 * 3, 'at least three seconds between blinks'); } since = 0; longest = Math.max(longest, closed); } else { closed = 0; since++; } if (lids === 2 && nod === 9) dozed = true; last = lids; } assert.ok(dozed && longest > 8 * 8);
});
test('the friendly tilt of the head comes to an end', () => { for (let k = 0; k < 24; k++) assert.ok(nodBack(k)); assert.equal(nodBack(24), null); });
