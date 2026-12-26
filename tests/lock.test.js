// The password of the gift drawer. The right word is on purpose not in here, because this code is public.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opens } from '../js/lock.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('nothing and wrong words do not open the drawer', async () => { for (const word of ['', '   ', 'password', 'gift', 'open', '1234', 'library']) assert.equal(await opens(word), false, word); });
test('only a scrambled form of the password is kept', () => { const [, salt, lock] = read('js/lock.js').match(/SALT = '([0-9a-f]+)', LOCK = '([0-9a-f]+)'/); assert.equal(salt.length, 32); assert.equal(lock.length, 64); });
test('there is only one way to the gifts, and it asks first', () => { const app = read('js/app.js'); assert.equal(app.split('places.show(').length, 2); assert.match(app, /b\.dataset\.place === 'gifts' && !\(await unlock\(\)\)\)\) return; goTo\(/); });
