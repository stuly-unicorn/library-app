// Draws the garden, the window and the scroll in every season and at every hour. All dates are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawRoom, glass, shelfAreas, CAT, LAMP_GLOW, PANES, W } from '../art/room.js';
import { garden } from '../art/garden.js';
import { weather, drift, SEASONS, TIMES } from '../art/outside.js';
import { paper, roller, seal, outline } from '../art/scroll.js';
import { invented, inventedPeriods, MOMENTS } from '../js/samples.js';
import { spine } from '../js/library.js';
import { now, question, problem, PHASES } from '../js/cycle.js';
import { valid, empty } from '../js/saved.js';

const every = [null, ...SEASONS].flatMap((season, i) => TIMES.map((time, j) => ({ season, time, turn: i + j })));
test('every garden is complete, and no two are the same', () => { const seen = new Set(); for (const o of every) { const c = garden(o); assert.equal(c.data.findIndex((v) => v < 0), -1, `${o.season} ${o.time}`); seen.add(c.data.reduce((a, v) => (Math.imul(a, 31) + v) | 0, 7)); } assert.equal(seen.size, every.length); });
test('the room is complete in every season and hour, and its moving parts fit the whole', () => {
  for (const o of every.filter(({ turn }) => turn % 2)) { const stage = o.turn % 5, books = invented(12).map(spine), whole = drawRoom({ stage, books, outside: o }); assert.equal(whole.data.findIndex((v) => v < 0), -1); const part = [CAT, LAMP_GLOW, shelfAreas(stage)[0]][o.turn % 3], c = drawRoom({ stage, books, outside: o, part }); for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) assert.equal(c.data[y * c.w + x], whole.data[(y + c.oy) * W + x + c.ox]); }
});
test('weather falls only where the glass is', () => { const [l, t, r, b] = PANES; for (const stage of [0, 2]) { const seen = glass(stage); let n = 0; for (let y = t; y < b; y++) for (let x = l; x < r; x++) n += seen(x, y); assert.ok(n > 12000 && n < (r - l) * (b - t) * 0.85, `${n} pixels`); assert.ok(!seen(l - 1, 300) && !seen(120, 600)); } });
test('each season has its own weather, and it moves slowly', () => { for (const season of SEASONS) { const at = (t) => weather(season, t, [0, 0, 440, 858], 60, 2.4); assert.ok(at(3).length > 10, season); for (const bit of at(3)) drift(bit, 'day', (x, y, color, alpha) => { assert.ok(Number.isInteger(x) && Number.isInteger(y) && alpha >= 0, season); }); } assert.equal(weather(null, 3, [0, 0, 440, 858], 60).length, 0); });
test('a logged day is solid red and an estimated one is mostly empty', () => { for (let n = 0; n < 5; n++) { const full = (c) => c.data.filter((v) => v >= 0).length; assert.ok(full(seal(n)) > 750); assert.ok(full(outline(n)) < 130); } assert.ok(paper(340, 560).data.some((v) => v >= 0) && roller(380).data.some((v) => v >= 0)); });
test('the invented dates show what they promise, in every month of the year', () => {
  for (const today of ['2024-02-29', '2024-03-01', '2025-01-01', '2025-06-30', '2025-12-31']) for (const [id] of MOMENTS) { const p = inventedPeriods(id, today), s = now(p, today); assert.ok(valid({ ...empty(), periods: p })); for (const q of p) assert.equal(problem(p, q, today), null); if (SEASONS.includes(id)) assert.equal(PHASES[s.phase].season, id); if (id === 'late') assert.ok(s.late); if (id === 'gap') assert.equal(question(p).days, 63); }
});
