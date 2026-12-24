// Draws the café corner, the card catalogue, the gift drawer and the reading nook, and everything that moves in them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cafe, CARDS, CUP } from '../art/cafe.js';
import { catalogue, drawerFace, openDrawer } from '../art/catalogue.js';
import { desk, drawer, giftBox, tassel, ringOfKey } from '../art/gifts.js';
import { nook, blanket, fire, inFire, FIRE, NOTES } from '../art/nook.js';
import { menuCard, noteCard, cardBack, sheet } from '../art/leaves.js';
import { steam, glint } from '../art/places.js';
import { PLACES } from '../js/things.js';

const drawn = (c) => c.data.reduce((n, v) => n + (v >= 0), 0), share = (c) => drawn(c) / c.data.length;
test('every picture is complete', () => { for (const scene of [cafe, catalogue, desk, nook]) { const c = scene(); assert.deepEqual([c.w, c.h, c.data.findIndex((v) => v < 0)], [440, 956, -1], scene.name); } });
test('every list has a card of its own, and a place to hang it', () => { const { cafe: a, nook: b } = PLACES; assert.equal(CARDS.length, a.kinds.length); assert.equal(NOTES.length, b.kinds.length); const seen = new Set([...a.kinds.map((k, i) => menuCard(k.id, i)), ...b.kinds.map((k, i) => noteCard(k.id, i)), cardBack()].map((c) => { assert.ok(share(c) > 0.85); return c.data.join(); })); assert.equal(seen.size, 9); });
test('the sheets for the lists fill their space at every size of phone', () => { for (const place of Object.keys(PLACES)) for (const [w, h] of [[352, 388], [373, 480], [392, 540]]) { const c = sheet(place, w, h); assert.deepEqual([c.w, c.h], [w, h]); assert.ok(share(c) > 0.98, place); } });
test('the drawers, the box and the blanket are see-through around the edges, and change while they move', () => { for (const steps of [[0, 1].map((o) => drawer(o, o)), [0, 3].map(openDrawer), [0, 0.7].map(giftBox), [0, 1].map(blanket), [-1, 1].map(tassel)]) { for (const c of steps) assert.ok(share(c) > 0.1 && share(c) < 0.99); assert.notDeepEqual(steps[0].data, steps[1].data); } assert.equal(share(drawerFace(173, 78, 1)), 1); assert.ok(drawn(blanket(1)) < drawn(blanket(0)) / 2, 'a lifted blanket shows the notes'); });
test('the key turns without leaving its lock', () => { const [a, b] = [ringOfKey(0, 0), ringOfKey(0, 1)]; assert.ok(a[1] > b[1] && b[0] < a[0]); });
test('fire stays behind its glass, and steam rises from the cup', () => { for (const t of [0, 1.3, 7]) { let n = 0; fire(t, (x, y, color) => { n++; assert.ok(inFire(x + 0.5, y + 0.5) && Number.isInteger(color)); }); assert.ok(n > 1200 && n < (FIRE[2] - FIRE[0]) * (FIRE[3] - FIRE[1])); let wisps = 0; steam(...CUP, t, (x, y, a) => { wisps++; assert.ok(y <= CUP[1] && Math.abs(x - CUP[0]) < 40 && a > 0 && a < 0.7); }); assert.ok(wisps > 60); } });
test('brass glints one piece at a time, and never quickly', () => { let last = null, starts = 0; for (let n = 0; n < 8 * 60; n++) { const g = glint(n, 6); if (g && !last) starts++; if (g) assert.ok(g[0] >= 0 && g[0] < 6 && g[1] <= 4); last = g; } assert.ok(starts <= 20, `${starts} glints in a minute`); });
