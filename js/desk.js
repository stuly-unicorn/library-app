// The librarian's desk on the screen: once a day they hand over one old book.
import { alcove, counter, lyingBook, light, CAT_AT } from '../art/lending.js';
import { librarian, mood, nodBack, AREA, HELD, NAME } from '../art/librarian.js';
import { frontCover } from '../art/closeup.js';
import { catAlone } from '../art/places.js';
import { plan } from '../art/books.js';
import { noise } from '../art/pixel.js';
import { choose, handedOver, waiting } from './daily.js';
import { spine, sayDate } from './library.js';
import { $, icon, blit, toCanvas, calm, loop, play, stepped, star, fitWorld } from './ui.js';

const W = 440, H = 956, SIZE = [1, 2, 3, 3, 2, 1, 1], BREATH = [...Array(9).fill(0), 1, 1, 1, ...Array(8).fill(2), 1, 1, 1];
const GROWS = [[62, 1], [96, 2], [144, 2], [198, 2], [252, 2], [300, 2]]; // how the book grows while it comes closer: width in points, and the size of its pixels
const box = $('desk'), world = $('desk-world'), oc = $('desk-owl').getContext('2d'), fc = $('desk-front').getContext('2d'), ac = $('desk-air').getContext('2d'), sprite = $('desk-flying'), shine = $('desk-shine');
let app, stop = null, visit = 0, busy = false, drawn = false, top = null, cats = [], poses = new Map(), now = '', zero = null, tapped = null, burst = null;
export const setup = (a) => { app = a; };
export const isOpen = () => box.open;

// ---- the librarian and the sleeping cat ------------------------------------------------------

function pose(p) { // each pose is drawn once and kept until he leaves
  const key = JSON.stringify(p); if (key === now) return; now = key; if (!poses.has(key)) poses.set(key, toCanvas(librarian(p, light))); const c = poses.get(key), [l, t, r, b] = AREA; oc.clearRect(l - 2, t - 2, r - l + 4, b - t + 4); oc.drawImage(c, c.ox, c.oy);
}
function frame(n) {
  zero ??= n; if (!busy) { const back = tapped === null ? null : nodBack(n - (tapped.n0 ??= n)); if (tapped && !back) { tapped = null; zero = n; } pose(back ?? mood(n - zero)); }
  ac.clearRect(0, 0, W, H); if (cats.length) { const c = cats[BREATH[n % BREATH.length]]; ac.drawImage(c, c.ox, c.oy); }
  if (burst) { const [x, y, w, h] = HELD, long = n - (burst.n0 ??= n); if (long > 26) burst = null; else for (let i = 0; i < 6; i++) { const beat = long + i * 3, turn = Math.floor(beat / 10), k = beat % 10; if (k < SIZE.length) star(ac, x - 8 + noise(i, turn, 541) * (w + 16), y - 6 + noise(i, turn, 542) * (h + 6), SIZE[k]); } }
}
const awake = () => { zero = null; tapped = null; };

// ---- coming in and going out --------------------------------------------------------------------

export function show() {
  visit++; busy = false; now = ''; awake(); burst = null; sprite.hidden = true; shine.style.opacity = 0; if (!drawn) { const c = $('desk-back').getContext('2d'); c.drawImage(toCanvas(alcove()), 0, 0); top = toCanvas(counter()); drawn = true; }
  refresh(true); box.showModal(); fitWorld(box, world); $('desk-name').focus({ preventScroll: true });
  if (!cats.length) cats = (calm() ? [0] : [0, 0.5, 1]).map((breath) => toCanvas(catAlone(...CAT_AT, breath, light))); if (calm()) { pose({}); ac.clearRect(0, 0, W, H); } else stop ??= loop(frame, 8);
}
$('desk-back-out').onclick = () => box.close();
box.onclose = () => { visit++; stop?.(); stop = null; poses.clear(); now = ''; app.closed(); };
addEventListener('resize', () => { if (box.open) fitWorld(box, world); });

// ---- what they say, and what lies on the desk ------------------------------------------------------

const look = (book) => { const { color, type } = plan(spine(book)); return { color, type }; };
function say(text, label = null, fn = null) { const p = $('desk-says'), b = $('desk-yes'); if (p.textContent !== text) p.textContent = text; b.hidden = !label; b.textContent = label ?? ''; b.onclick = fn; $('bubble').hidden = false; }
// Shows where things stand: a book is waiting, he had it already, or there is no old book yet.
export function refresh(opening = false) {
  if (busy || (!opening && !box.open)) return; const { books, daily } = app.store, had = handedOver(books, app.today(), daily), ready = waiting(books, app.today(), daily); fc.clearRect(0, 0, W, H); fc.drawImage(top, 0, 0); if (had) { const c = toCanvas(lyingBook(look(had))); fc.drawImage(c, c.ox, c.oy); }
  $('desk-book').hidden = !had; $('desk-librarian').setAttribute('aria-label', ready ? "Ask the librarian for today's book" : `The librarian, ${NAME}`);
  if (had) say(`This one is from ${sayDate(had.date)}.\nSee you tomorrow.`, 'Read it again', again); else if (ready) say('I kept an old book for you today.', 'Take the book', hand); else say(books.length ? 'Your books are still new. Tomorrow I can hand you one.' : 'No books yet. Write your first one, and ask me tomorrow.');
}
function again() { const { books, daily } = app.store, had = handedOver(books, app.today(), daily); if (had && !busy) { awake(); app.read(had); } else refresh(); }
$('desk-book').onclick = again;
$('desk-librarian').onclick = () => { if (busy) return; if (waiting(app.store.books, app.today(), app.store.daily)) hand(); else if (!tapped && !calm()) tapped = {}; };

// ---- handing over the book ---------------------------------------------------------------------------

// They look up, duck behind the desk, come back with a book in both wings, and hold it out until it opens.
const part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
async function hand() {
  if (busy) return; const pick = choose(app.store.books, app.today(), app.store.daily); if (!pick) { refresh(); return; } app.store.keepDaily(pick.daily); // remembered first, so nothing is lost if the app closes now
  busy = true; const mine = visit, book = look(pick.book), [x, y, w, h] = HELD; $('bubble').hidden = true; let glowed = false, shown = -1; const covers = calm() ? [] : GROWS.map(([cw, dot]) => [frontCover(Math.round(cw / dot), Math.round((cw * h) / w / dot), book.color, book.type), dot]);
  await play(2.5, (t) => {
    if (mine !== visit) return; const down = part(t, 0.08, 0.26), up = part(t, 0.4, 0.58), fly = part(t, 0.8, 1), duck = Math.round((up > 0 ? 1 - stepped(up) : stepped(down)) * 10) / 10; pose({ duck, book: t >= 0.38 && fly === 0 ? book : null, breath: 0 });
    if (t >= 0.58 && !glowed && t < 0.9) { glowed = true; burst = {}; } shine.style.opacity = t < 0.58 || t > 0.8 ? 0 : 0.5 * (1 - part(t, 0.58, 0.8)) ** 1.5;
    sprite.hidden = fly === 0 || t >= 1; if (fly > 0 && covers.length) { const i = Math.min(covers.length - 1, Math.floor(stepped(fly) * covers.length)), [c, dot] = covers[i], q = i / (covers.length - 1); if (i !== shown) { shown = i; blit(sprite, c, dot); } sprite.style.transform = `translate(${Math.round(220 - (c.w * dot) / 2)}px, ${Math.round(y + h / 2 + (474 - y - h / 2) * q - (c.h * dot) / 2)}px)`; } // drawn again at every size, so its pixels never get larger than those of an open book
  });
  busy = false; if (mine !== visit || !box.open) return; awake(); if (calm()) pose({}); app.read(pick.book); refresh();
}
icon($('desk-back-out'), 'back', 3);
