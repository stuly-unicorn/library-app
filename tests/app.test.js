// Checks the app as a whole: it works offline, it talks to no other site, and every file it needs is there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { stamped } from '../tools/stamp.js';

const root = new URL('..', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8'), sw = read('sw.js'), html = read('index.html');
const offline = [...sw.slice(sw.indexOf('FILES = ['), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
const scripts = ['js', 'art'].flatMap((d) => readdirSync(new URL(`${d}/`, root)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`));

test('every file of the app is kept for offline use', () => { for (const f of scripts) assert.ok(offline.includes(f), `${f} is missing in sw.js`); for (const f of offline) if (f !== './') assert.ok(existsSync(new URL(f, root)), `${f} does not exist`); });
test('every file that a script asks for exists', () => { for (const f of scripts) for (const [, to] of read(f).matchAll(/from '(\.[^']+)'/g)) assert.ok(existsSync(new URL(to, new URL(f, root))), `${f} asks for ${to}`); });
test('the version is up to date', () => assert.equal(String(stamped()), sw, 'Run: npm run stamp'));
test('nothing in the app points at another site', () => { for (const f of [...scripts, 'index.html', 'style.css', 'sw.js', 'manifest.webmanifest']) assert.doesNotMatch(read(f), /(https?:)?\/\/(?![a-z0-9.-]+\.example\b)[a-z0-9-]+\.[a-z]{2,}/i, f); }); // .example is reserved for made-up addresses and never exists
test('the page forbids contact with other sites', () => { const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1]; assert.match(csp, /default-src 'none'/); assert.match(csp, /connect-src 'self'/); assert.doesNotMatch(csp, /unsafe|\*|https?:/); });
test('no scripts or styles are written inside the page, because the policy would block them', () => { assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>|\sstyle="|\son[a-z]+="/); });
test('everything saved on the phone starts with library-app', () => { for (const f of scripts) for (const [, key] of read(f).matchAll(/(?:setItem|getItem|removeItem)\('([^']+)'/g)) assert.match(key, /^library-app/, f); assert.match(sw, /CACHE = `library-app-/); });
test('every part of the page that a script uses is there', () => { for (const f of scripts) for (const [, id] of read(f).matchAll(/\$\('([^']+)'\)/g)) assert.ok(html.includes(`id="${id}"`), `${f} uses #${id}`); });
