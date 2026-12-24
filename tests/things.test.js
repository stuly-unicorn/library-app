import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, DRAWERS, kindsOf, listOf, cleanLink, siteOf, problemWith, drawerProblem, withoutDrawer, validThings } from '../js/things.js';
import { inventedThings } from '../js/samples.js';

// Invented entries only.
const thing = (o = {}) => ({ id: 'a', place: 'cafe', kind: 'foods', text: 'Toast', at: 1, date: null, link: null, given: null, ...o }), gift = (o = {}) => thing({ place: 'gifts', kind: 'gifts', date: '2025-04-01', ...o }), ok = (...things) => validThings({ things, drawers: DRAWERS });

test('every place has the lists the library promises', () => {
  assert.deepEqual(PLACES.cafe.kinds.map((k) => k.name), ['Foods', 'Drinks', 'Orders', 'Dislikes', 'Places']); assert.deepEqual(PLACES.nook.kinds.map((k) => k.id), ['stressed', 'sick', 'period']); assert.deepEqual(DRAWERS.map((d) => d.name), ['Colours', 'Flowers', 'Music', 'Scents', 'Sizes', 'Other']); assert.equal(kindsOf('cards', DRAWERS), DRAWERS);
});

test('a list shows the newest first, and only its own entries', () => {
  const all = [thing({ id: '1', at: 5 }), thing({ id: '2', at: 9 }), thing({ id: '3', kind: 'drinks', at: 20 }), thing({ id: '4', at: 7 })]; assert.deepEqual(listOf(all, 'cafe', 'foods').map((t) => t.id), ['2', '4', '1']); assert.deepEqual(listOf(all, 'nook', 'sick'), []);
});

test('gifts are sorted by the day they were mentioned, and given ones come last', () => {
  const all = [gift({ id: 'old', date: '2025-01-01', at: 9 }), gift({ id: 'given', date: '2025-06-01', given: '2025-06-20' }), gift({ id: 'new', date: '2025-05-01', at: 2 }), gift({ id: 'given-later', date: '2025-01-02', given: '2025-07-01' })]; assert.deepEqual(listOf(all, 'gifts', 'gifts').map((t) => t.id), ['new', 'old', 'given-later', 'given']);
});

test('links are only ever web addresses', () => {
  assert.equal(cleanLink('  '), null); assert.equal(cleanLink('shop.example/hat'), 'https://shop.example/hat'); assert.equal(cleanLink(' http://shop.example/a?b=c '), 'http://shop.example/a?b=c'); assert.equal(cleanLink('shop.example:8080/x'), 'https://shop.example:8080/x'); assert.equal(siteOf('https://www.shop.example/hat'), 'shop.example');
  for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', ' data:text/html,hi', 'file:///etc/x', 'tel:123', 'hat', 'a hat from the shop', 'https://', 'https://name:secret@shop.example/', 'mailto:a@shop.example', `https://shop.example/${'a'.repeat(2100)}`]) assert.equal(cleanLink(bad), false, bad);
});

test('an entry is checked before it is saved', () => {
  const at = (o) => problemWith({ ...gift(), ...o }, '2025-04-10'); assert.equal(at({}), null); assert.match(at({ text: ' \n ' }), /Write/); assert.match(at({ link: false }), /web address/); assert.match(at({ date: '2025-04-11' }), /future/); assert.match(at({ date: '' }), /date/); assert.match(at({ given: '2025-04-11' }), /future/); assert.equal(at({ given: '2025-04-10' }), null); assert.equal(problemWith(thing(), '2025-04-10'), null);
});

test('drawers need a name of their own', () => {
  const at = (name, id) => drawerProblem(name, DRAWERS, id); assert.equal(at('Clouds'), null); assert.match(at('  '), /name/); assert.match(at(' colours '), /already/); assert.equal(at('Colours!', 'colours'), null); assert.equal(at('COLOURS', 'colours'), null, 'a drawer may keep its own name'); assert.match(at('x'.repeat(25)), /24/);
});

test('a deleted drawer comes back in its old place, with its cards', () => {
  const all = { drawers: DRAWERS, things: inventedThings('2025-06-01') }, { left, cards, putBack } = withoutDrawer(all, 'music'); assert.equal(cards, 2); assert.equal(left.drawers.length, 5); assert.ok(validThings(left)); const back = putBack(left); assert.deepEqual(back.drawers, DRAWERS); assert.deepEqual(new Set(back.things), new Set(all.things)); assert.ok(validThings(back));
});

test('only sensible entries count as valid', () => {
  assert.ok(ok(...inventedThings('2025-06-01'))); assert.ok(ok(thing(), gift({ id: 'b', link: 'https://shop.example/', given: '2025-05-01' }))); assert.ok(!ok(thing(), thing()), 'the same id twice');
  for (const o of [{ place: 'attic' }, { place: 'constructor' }, { kind: 'colours' }, { place: 'cards', kind: 'gone' }, { text: ' ' }, { text: 5 }, { at: null }, { id: '' }, { date: '2025-01-01' }, { link: 'https://shop.example/' }]) assert.ok(!ok(thing(o)), JSON.stringify(o));
  for (const o of [{ date: null }, { date: '2025-02-30' }, { link: 'javascript:alert(1)' }, { link: 'shop.example' }, { link: '' }, { given: true }]) assert.ok(!ok(gift(o)), JSON.stringify(o));
  for (const drawers of [null, {}, [{ id: 'a', name: '' }], [{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }], [null]]) assert.ok(!validThings({ things: [], drawers }), JSON.stringify(drawers)); assert.ok(validThings({ things: [], drawers: [] }));
});
