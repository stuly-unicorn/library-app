// The main hall on the screen: the still room is drawn once and kept, and only the small areas that move are redrawn.
// Heights are measured in the first room. Larger rooms reach further up, and part of that is seen by looking up.
import { drawRoom, dust, glass, shelfAreas, tall, CAT, LAMP_GLOW, PANES, W, H } from '../art/room.js';
import { QUIET, DAYLIGHT, weather, drift } from '../art/outside.js';
import { roomAt, arrange, LEFT, ROOM } from '../art/shelf.js';
import { plan } from '../art/books.js';
import { BRIGHT, ringAt } from '../art/dome.js';
import { CANDLES } from '../art/grand.js';
import { loneBook } from '../art/closeup.js';
import { noise } from '../art/pixel.js';
import { REVEALS, change } from './reveal.js';
import { byDate, spine } from './library.js';
import { glint } from '../art/places.js';
import { $, blit, toCanvas, calm, loop, play, skip, star, stepped } from './ui.js';

const DAY = 86400000, GLOWS = [0, -1, -0.5, 0.5, 1];
const view = $('view'), room = $('room'), life = $('life'), shine = $('shine'), rc = room.getContext('2d'), lc = life.getContext('2d');
let outside = QUIET, panes = null, resting = false, stage = 0, order = [], cats = null, catStage = -1, lamps = [], warming = 0, stop = null, bursts = [], awake = null, shown = { cat: -1, lamp: -1 }, spots = null;

const put = (c) => rc.drawImage(toCanvas(c), c.ox ?? 0, c.oy ?? 0);
const spines = () => order.map(spine), above = () => roomAt(stage).high - roomAt(stage).rest + drop; // how far we can look up
let drop = 0; // on short screens the picture sits lower, so the desk and its drawer stay in reach

// Where each book in the room stands. Worked out once after every change.
const shelves = () => arrange(spines(), roomAt(stage));
function places() { return spots ??= shelves().flatMap(({ y, k, first, items }) => items.map(({ b, foot, x, lean }, i) => ({ book: order[first + i], k, b, x: lean ? foot : x, y: y - b.h, w: b.w, h: b.h }))); }

// Makes the pictures as tall as the room, and puts the desk in the middle of the screen.
function fit() {
  const high = roomAt(stage).high, h = tall(stage); for (const el of [room, life]) if (el.height !== h || el.width !== W) { el.width = W; el.height = h; }
  for (const el of [room, life, shine]) { el.style.height = `${h}px`; el.style.top = `${roomAt(stage).rest - high}px`; } lc.setTransform(1, 0, 0, 1, 0, high); if (catStage !== stage) { cats = panes = null; catStage = stage; }
  centre();
}
export function show(books, newStage, drawn = false) {
  stage = newStage; order = byDate(books); spots = null; fit(); if (!drawn) put(drawRoom({ stage, outside, books: spines() })); shown.cat = -1; lampsLater(); placeButtons(); tilt(0);
  if (calm()) { still(); return; } stop ??= loop(frame, 8);
}
// The season and the hour outside. They change the view, and how the window lights the whole room.
const HOURS = { morning: 'in the morning', day: 'by day', evening: 'at sunset', night: 'at night' };
export function setOutside(next, draw = true) {
  if (next.season === outside.season && next.time === outside.time) return; outside = next; cats = null; room.setAttribute('aria-label', `A small library ${HOURS[next.time]}, with a bookcase, a lamp, and a cat asleep by the window`); if (!draw) return; put(drawRoom({ stage, outside, books: spines() })); shown.cat = -1; lampsLater(); if (calm()) still();
}
let expecting = false; export const expect = (on) => { expecting = on; };
export const rest = (on) => { resting = on; }; // nothing moves while something else covers the whole room

// After a book was added, changed or removed, only the bookcases are redrawn.
export function shelvesOnly(books) { order = byDate(books); spots = null; for (const part of shelfAreas(stage)) put(drawRoom({ stage, outside, books: spines(), part })); lampsLater(); if (calm()) still(); }

function placeButtons() {
  const r = roomAt(stage), place = (id, x, y, w, h) => { const s = $(id).style; s.left = `${x}px`; s.top = `${y + r.rest}px`; s.width = `${w}px`; s.height = `${h}px`; }, top = r.shelves[0] - 90;
  place('to-shelf', LEFT - 8, top, ROOM + 14, r.shelves.at(-1) + 12 - top); place('to-cat', 98, 470, 106, 60); place('to-garden', 34, r.window, 184, 468 - r.window);
  place('to-cards', LEFT - 8, r.shelves.at(-1) + 16, ROOM + 14, 602 - r.shelves.at(-1)); place('to-cafe', 140, 636, 58, 74); place('to-desk', 200, 660, 104, 58); place('to-gifts', 184, 722, 140, 60); place('to-nook', 12, 458, 86, 180); place('to-upstairs', 0, r.dome ? 46 : 14, W, r.dome ? 102 : 134); place('to-dome', 0, -r.high, W, r.high + 38);
  $('to-upstairs').hidden = !r.balcony; $('to-dome').hidden = !above();
}
// Which row of books is nearest to a tap.
export function rowAt(clientX, clientY) {
  const box = view.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top - roomAt(stage).rest; let best = 0, near = Infinity;
  for (const s of shelves()) if (s.row >= 0) { const d = Math.hypot(Math.max(s.left - x, 0, x - s.end), Math.max(s.y - 90 * s.k - y, 0, y - s.y)); if (d < near) { near = d; best = s.row; } }
  return best;
}

// ---- looking up ---------------------------------------------------------------------------

let tilted = 0; const tilt = (v) => { tilted = v; view.style.translate = `0 ${Math.round(v)}px`; const up = v > above() / 2; $('to-dome').setAttribute('aria-label', up ? 'Look down at the desk' : roomAt(stage).dome ? 'Look up at the stars' : 'Look up'); };
export const isUp = () => tilted > 0;
export async function look(up) { const from = tilted, to = up ? above() : 0; if (from !== to) await play(0.55, (t) => tilt(from + (to - from) * stepped(t))); }
let hold = null;
view.addEventListener('pointerdown', (e) => { hold = above() && e.isPrimary ? { y: e.clientY, from: tilted, moved: false } : null; });
view.addEventListener('pointermove', (e) => { if (!hold || !e.isPrimary) return; const by = e.clientY - hold.y; if (!hold.moved && Math.abs(by) < 9) return; if (!hold.moved) { hold.moved = true; view.setPointerCapture(e.pointerId); } tilt(Math.max(0, Math.min(above(), hold.from + by))); });
const swallow = (e) => { e.stopPropagation(); e.preventDefault(); }; // a drag must not also count as a tap on what is under the finger
function letGo(e) {
  const h = hold; hold = null; if (!h?.moved) return; const by = e.clientY - h.y; view.addEventListener('click', swallow, true);
  setTimeout(() => { view.removeEventListener('click', swallow, true); look(Math.abs(by) > 40 ? by > 0 : tilted > above() / 2); }, 30);
}
view.addEventListener('pointerup', letGo); view.addEventListener('pointercancel', letGo);

// ---- what always moves ----------------------------------------------------------------

// The lamp and the cat have a few pictures each. They are drawn one at a time while nothing else happens.
function lampsLater() {
  lamps = []; shown.lamp = -1; clearTimeout(warming); if (calm()) { panes ??= glass(stage); return; }
  const next = () => {
    if (!panes) panes = glass(stage);
    else if (!cats) cats = [0, 0.5, 1].map((breath) => toCanvas(drawRoom({ stage, outside, books: [], breath, part: CAT }))).concat([1, 2].map((eyes) => toCanvas(drawRoom({ stage, outside, books: [], eyes, part: CAT }))));
    else if (lamps.length < GLOWS.length) lamps.push(toCanvas(drawRoom({ stage, outside, books: spines(), flicker: GLOWS[lamps.length], part: LAMP_GLOW }))); else return;
    warming = setTimeout(next, 60);
  };
  warming = setTimeout(next, 300);
}
const BREATH = [...Array(9).fill(0), 1, 1, 1, ...Array(8).fill(2), 1, 1, 1];

function frame(n, t) {
  if (resting) return;
  if (cats) { const i = awake ? wakeFrame(n) : BREATH[n % BREATH.length]; if (i !== shown.cat) { shown.cat = i; rc.drawImage(cats[i], cats[i].ox, cats[i].oy); } }
  if (lamps.length === GLOWS.length) { const v = noise(n >> 1, 3, 90), i = v < 0.56 ? 0 : v < 0.72 ? 2 : v < 0.88 ? 3 : v < 0.94 ? 1 : 4; if (i !== shown.lamp) { shown.lamp = i; rc.drawImage(lamps[i], lamps[i].ox, lamps[i].oy); } }
  wipe(); falling(t); specks(t); sky(n); stars(n); shimmer(n);
}
const wipe = () => lc.clearRect(0, -roomAt(stage).high, W, life.height);
function specks(t) { const much = DAYLIGHT[outside.time].dust; for (const [x, y, k, big] of dust(t)) { const a = k * much; lc.fillStyle = `rgb(255 240 203 / ${a})`; lc.fillRect(Math.floor(x), Math.floor(y), 1, 1); if (big) { lc.fillStyle = `rgb(255 217 160 / ${a * 0.7})`; lc.fillRect(Math.floor(x) + 1, Math.floor(y), 1, 1); lc.fillRect(Math.floor(x), Math.floor(y) + 1, 1, 1); } } }
function still() { wipe(); falling(0); specks(0); }

// Snow, blossoms, fireflies or leaves, only where the glass shows.
const MANY = { winter: 96, spring: 64, summer: 24, autumn: 42 };
function falling(t) {
  if (!panes || !outside.season) return; const put = (x, y, color, alpha) => { if (panes(x, y)) { lc.globalAlpha = Math.min(1, alpha); lc.fillStyle = color; lc.fillRect(x, y, 1, 1); } }, [l, , r, b] = PANES;
  for (const bit of weather(outside.season, t + 20, [l, roomAt(stage).window, r, b], MANY[outside.season])) drift(bit, outside.time, put); lc.globalAlpha = 1;
}

const SIZE = [1, 2, 3, 3, 2, 1, 1], SILVER = ['#ffffff', '#dfe0f7', '#8f90c0'];
// Now and then the brass that can be opened catches the light: the knobs of the small drawers, and the key in the desk.
function shimmer(n) {
  const y = roomAt(stage).shelves.at(-1) + 43, spots = [[275, y], [323, y], [371, y], [275, y + 32], [275, y + 64], [299, 750], [237, 741]], g = glint(n, spots.length, 44); if (g) star(lc, ...spots[g[0]], Math.min(3, g[1]));
  if (!expecting) return; for (const i of [0, 1]) { const beat = n + i * 21, turn = Math.floor(beat / 42), k = beat % 42; if (k < SIZE.length) star(lc, 212 + noise(i, turn, 96) * 74, 670 + noise(i, turn, 97) * 26, SIZE[k]); } // over the open book, while the librarian has one waiting
}

// Above the dome a few bright stars slowly grow and shrink, and the candles of the chandelier waver.
function sky(n) {
  const r = roomAt(stage); if (!r.dome) return;
  BRIGHT.forEach(([x, y], i) => { const beat = (n + i * 41) % 130; if (beat < 14 && y < ringAt(x) - 3) star(lc, x, y, SIZE[beat >> 1], SILVER); });
  if (r.grand) CANDLES.forEach(([x, y], i) => { const v = noise(i, n >> 1, 95); if (v > 0.55) { lc.fillStyle = v > 0.8 ? '#ffbd6e' : '#ffe0a8'; lc.fillRect(Math.round(x) - (v > 0.7 ? 1 : 0), Math.round(y) - 5, 1, 1); } });
}
// The newest books twinkle for a day. A burst is a short shower of stars after something good happened.
function stars(n) {
  const now = Date.now(), fresh = places().filter(({ book }) => now - book.at < DAY && now >= book.at).slice(-6);
  fresh.forEach((p, i) => { const beat = n + i * 11, turn = Math.floor(beat / 30), phase = beat % 30; if (phase < SIZE.length) star(lc, p.x + 2 + noise(i, turn, 91) * (p.w - 4), p.y + 4 + noise(i, turn, 92) * (p.h * 0.7), Math.min(SIZE[phase], p.k < 1 ? 2 : 3)); });
  bursts = bursts.filter((b) => (b.n0 ??= n) + b.long > n);
  for (const b of bursts) for (let i = 0; i < b.count; i++) { const beat = n - b.n0 + i * 3, turn = Math.floor(beat / 10), phase = beat % 10; if (phase < SIZE.length) star(lc, b.x + noise(i, turn, 93) * b.w, b.y + noise(i, turn, 94) * b.h, SIZE[phase]); }
}

// The cat opens its eyes, looks for a moment, and goes back to sleep.
export function wakeCat() {
  if (awake) return; const look = (eyes) => put(drawRoom({ stage, outside, books: [], eyes, part: CAT }));
  if (calm()) { awake = {}; look(2); setTimeout(() => { look(0); awake = null; }, 2500); } else if (cats) awake = { n0: null }; // with Reduce Motion it only opens and closes its eyes
}
function wakeFrame(n) { awake.n0 ??= n; const k = n - awake.n0; if (k > 26) { awake = null; return 0; } return k < 2 || k > 23 ? 3 : k === 14 ? 0 : k === 13 || k === 15 ? 3 : 4; }

// ---- moments -------------------------------------------------------------------------

// Shows the closed book in front of the room, then lets it fly to its place, slide in and glow. The book is already saved.
export async function flyIn(book, books) {
  if (tilted) await look(false); const before = order; order = byDate(books); spots = null; const p = places().find((q) => q.book.id === book.id); if (!p) { shelvesOnly(books); return; } order = before; spots = null;
  const el = $('sprite'), box = view.getBoundingClientRect(), hall = $('hall').getBoundingClientRect(), large = loneBook({ ...plan(spine(book)) }), small = p.k < 1 ? loneBook(p.b) : large; let pic = large; blit(el, pic); el.hidden = calm();
  const from = { x: hall.left + hall.width / 2, y: hall.top + hall.height * 0.46 }, to = { x: box.left + p.x + p.w / 2, y: box.top + roomAt(stage).rest + p.y + p.h / 2 };
  await play(0.95, (t) => { // it gets smaller in whole steps, so its pixels stay square
    const q = stepped(Math.min(1, t / 0.86)), size = Math.max(1, Math.round(4 - q * 3.3)), x = from.x + (to.x - from.x) * q, y = from.y + (to.y - from.y) * q - Math.sin(q * Math.PI) * 46 - (t > 0.86 && t < 0.94 ? 3 : 0); if (q > 0.9 && pic !== small) { pic = small; blit(el, pic); }
    el.style.transform = `translate(${Math.round(x - (pic.w * size) / 2)}px, ${Math.round(y - (pic.h * size) / 2)}px) scale(${size})`;
  });
  el.hidden = true; shelvesOnly(books); glow(p);
}
// One soft light that fades, then twinkles.
function glow(p) {
  if (calm()) return; bursts.push({ x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h, count: 4, long: 24 }); const y = p.y + roomAt(stage).high, h = tall(stage);
  play(0.8, (t) => { const s = shine.style; if (t >= 1) { s.opacity = 0; s.clipPath = 'none'; return; } s.clipPath = `inset(${y}px ${W - p.x - p.w}px ${h - y - p.h}px ${p.x}px)`; s.opacity = 0.62 * (1 - t) ** 1.5; });
}

// The room grows into its next size: a short hold, the change, one soft glow that fades, then twinkles. A tap skips all of it.
let last = Promise.resolve();
export function grow(books, newStage) { skip(); return (last = last.then(() => growNow(books, newStage))); } // one at a time: a new one first finishes the one before
async function growNow(books, newStage) {
  if (tilted) tilt(0); const old = roomAt(stage), oldDrop = drop, was = rc.getImageData(0, 0, W, room.height), how = REVEALS[newStage]; stop?.(); stop = null; clearTimeout(warming);
  if (calm() || !how || newStage <= stage) { show(books, newStage); return; }
  stage = newStage; order = byDate(books); spots = null; const now = roomAt(stage), h = tall(stage), next = toCanvas(drawRoom({ stage, outside, books: spines() })).getContext('2d').getImageData(0, 0, W, h); fit(); placeButtons();
  rc.fillStyle = '#0d0a07'; rc.fillRect(0, 0, W, h); rc.putImageData(was, 0, now.high - old.high); const mixed = rc.getImageData(0, 0, W, h), step = change(mixed, next, W, now.high, how.when), start = old.rest - now.rest - oldDrop + drop, top = above();
  $('hall').classList.add('growing');
  await play(how.seconds, (p) => {
    step(p); rc.putImageData(mixed, 0, 0); tilt(p >= 1 ? 0 : start * (1 - stepped(Math.min(1, Math.max(0, (p - 0.08) / 0.42)))) + top * how.look(p));
    const n = Math.floor(p * how.seconds * 8), g = p - how.glow; wipe(); if (p > how.glow - 0.1 && p < 1) sky(n); shine.style.clipPath = 'none'; shine.style.opacity = p < 1 && g > 0 ? 0.28 * Math.min(1, g / 0.035) * Math.max(0, 1 - g / 0.2) ** 1.5 : 0;
  });
  $('hall').classList.remove('growing'); show(books, newStage, true);
  bursts.push({ x: 30, y: -now.rest + 40, w: 380, h: newStage === 1 ? 760 : 420, count: 14, long: 28 });
}

// Moves the eye toward the shelves, in a few steps, before the close view appears.
export async function lean(inward, at = null) { if (at) { const box = view.getBoundingClientRect(); view.style.transformOrigin = `${at.x - box.left}px ${at.y - box.top}px`; } await play(0.3, (t) => { const k = Math.ceil(t * 4); view.style.transform = `scale(${1 + (inward ? k : 4 - k) * 0.4})`; }); if (!inward) view.style.transform = ''; }

// Puts the picture in the middle of the screen, on whole screen pixels.
export function centre() {
  const hall = $('hall').getBoundingClientRect(), dpr = window.devicePixelRatio || 1, snap = (v) => Math.round(v * dpr) / dpr; const top = (hall.height - H) / 2; drop = Math.max(0, Math.round(792 + roomAt(stage).rest + top - hall.height));
  view.style.left = `${snap((hall.width - W) / 2)}px`; view.style.top = `${snap(top - drop)}px`;
}
