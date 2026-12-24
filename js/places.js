// The café corner, the card catalogue, the gift drawer and the reading nook on the screen.
// Each has its own picture and its own way of opening. Behind all four is the same list that can be added to, changed and undone.
import { cafe, light as cafeLight, CARDS, CUP, CAT_AT as CAFE_CAT } from '../art/cafe.js';
import { catalogue, light as cardsLight, drawerFace, openDrawer, INSIDE, CAT_AT as CARDS_CAT } from '../art/catalogue.js';
import { desk, light as giftsLight, drawer, giftBox, tassel, ringOfKey, BOX, CAT_AT as GIFTS_CAT } from '../art/gifts.js';
import { nook, light as nookLight, blanket, fire, NOTES, FIRE, CAT_AT as NOOK_CAT } from '../art/nook.js';
import { menuCard, cardBack, noteCard, sheet, CARD } from '../art/leaves.js';
import { catAlone, steam, glint } from '../art/places.js';
import { Canvas, noise } from '../art/pixel.js';
import { clamp, grid } from '../art/scene.js';
import { PLACES, kindsOf, listOf, cleanLink, siteOf, problemWith, drawerProblem, withoutDrawer, LONGEST_NAME } from './things.js';
import { sayDate, newId, isDate } from './library.js';
import { $, icon, toCanvas, calm, loop, play, skip, stepped, star, open, ask, toast, fitWorld } from './ui.js';

const W = 440, H = 956, SIZE = [1, 2, 3, 3, 2, 1, 1];
const box = $('place'), world = $('world'), view = $('place-view'), air = $('place-air'), front = $('place-front'), stars = $('place-stars'), list = $('list'), pick = $('pick');
const vc = view.getContext('2d'), ac = air.getContext('2d'), fc = front.getContext('2d'), sc = stars.getContext('2d');
// `foot` is where a list ends, so that the part of the scene that moves stays in sight.
const SCENES = {
  cafe: { draw: cafe, foot: 540, cat: CAFE_CAT, light: cafeLight, about: 'A café counter with an iced long black, a steaming cup and a sleeping cat, under a board with menu cards' },
  cards: { draw: catalogue, foot: 604, cat: CARDS_CAT, light: cardsLight, about: 'A cabinet of small wooden drawers, with a cat asleep on top' },
  gifts: { draw: desk, foot: 616, cat: GIFTS_CAT, light: giftsLight, about: 'A desk with wrapping paper, ribbon and a sleeping cat, and one drawer with a key' },
  nook: { draw: nook, foot: 598, cat: NOOK_CAT, light: nookLight, about: 'A deep green sofa under bookshelves, and a cat asleep by a small stove' },
};
let app, place = null, kind = null, visit = 0, stop = null, cats = [], bursts = [], drawn = null, size = 1, busy = false;
export const setup = (a) => { app = a; };
export const isOpen = () => box.open;

// ---- what always moves ----------------------------------------------------------------

const BREATH = [...Array(9).fill(0), 1, 1, 1, ...Array(8).fill(2), 1, 1, 1], flames = new Canvas(FIRE[2] - FIRE[0], FIRE[3] - FIRE[1]), sways = []; let warmth = null, key = null;
function frame(n, t) {
  ac.clearRect(0, 0, W, H); sc.clearRect(0, 0, W, H); const put = (c, color, alpha) => (x, y, a = alpha) => { c.globalAlpha = a; c.fillStyle = color; c.fillRect(x, y, 1, 1); };
  if (cats.length) { const c = cats[BREATH[n % BREATH.length]]; ac.drawImage(c, c.ox, c.oy); }
  if (place === 'cafe') { const dot = put(ac, '#fff3df'); steam(CUP[0], CUP[1] - 3, t + 9, (x, y, a) => dot(x, y, a)); ac.globalAlpha = 1; }
  if (place === 'nook') { // the fire, and its light on the floor
    flames.data.fill(-1); fire(t + 5, (x, y, color) => { flames.data[(y - FIRE[1]) * flames.w + x - FIRE[0]] = color; }); ac.drawImage(toCanvas(flames), FIRE[0], FIRE[1]); warmth ??= glowing(); ac.globalAlpha = 0.5 + 0.4 * noise(n >> 1, 1, 501); ac.drawImage(warmth, 200, 560); ac.globalAlpha = 1;
  }
  if (place === 'gifts' && key) { const i = Math.round((Math.sin(t * 1.5) * 0.8 + Math.sin(t * 0.6) * 0.2 + 1) * 4), c = sways[i] ??= toCanvas(tassel(i / 4 - 1)); sc.drawImage(c, Math.round(key[0]) - 22, Math.round(key[1])); }
  if (place === 'cards') { const spots = brass(), g = spots.length ? glint(n, spots.length) : null; if (g) star(sc, ...spots[g[0]], g[1]); }
  bursts = bursts.filter((b) => (b.n0 ??= n) + b.long > n); for (const b of bursts) for (let i = 0; i < b.count; i++) { const beat = n - b.n0 + i * 3, turn = Math.floor(beat / 10), phase = beat % 10; if (phase < SIZE.length) star(sc, b.x + noise(i, turn, 502) * b.w, b.y + noise(i, turn, 503) * b.h, SIZE[phase]); }
}
function glowing() { const c = new Canvas(240, 230); for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const d = 1 - Math.hypot((x - 148) / 120, (y - 128) / 96); if (d > 0 && d * 3.2 + grid(x, y) * 1.1 > 0.9) c.data[y * c.w + x] = 0xff8a3c; } const el = toCanvas(c), pale = document.createElement('canvas'); pale.width = c.w; pale.height = c.h; const p = pale.getContext('2d'); p.globalAlpha = 0.13; p.drawImage(el, 0, 0); return pale; }
// Where brass can catch the light right now.
function brass() {
  if (!list.hidden) return [[126, 682], [314, 682], [214, 748]]; const at = world.getBoundingClientRect(), frameBox = pick.getBoundingClientRect(), out = [];
  for (const b of pick.children) { const r = b.getBoundingClientRect(); if (r.top < frameBox.top || r.bottom > frameBox.bottom - 60) continue; const x = (r.left - at.left) / size, y = (r.top - at.top) / size; out.push([x + 83, y + 58], [x + 18, y + 11]); } return out;
}
function twinkle(el) { if (calm()) return; const at = world.getBoundingClientRect(), r = el.getBoundingClientRect(); bursts.push({ x: (r.left - at.left) / size, y: (r.top - at.top) / size, w: r.width / size, h: r.height / size, count: 7, long: 22 }); el.classList.remove('warm'); requestAnimationFrame(() => el.classList.add('warm')); setTimeout(() => el.classList.remove('warm'), 1000); }

// ---- coming in and going out --------------------------------------------------------------

const onto = (c, picture, x = picture.ox, y = picture.oy) => c.drawImage(toCanvas(picture), Math.round(x), Math.round(y));
function centre() {
  const r = fitWorld(box, world); size = r.size; if (!place) return;
  const left = Math.max(0, (W - r.width / size) / 2), top = Math.max(0, (H - r.height / size) / 2), up = parseFloat(getComputedStyle(box).paddingTop) / size, wide = Math.min(W - left * 2 - 20, 392), y = Math.round(top + up + 8);
  Object.assign(list.style, { left: `${Math.round((W - wide) / 2)}px`, top: `${y}px`, width: `${Math.floor(wide)}px`, height: `${SCENES[place].foot - y}px` }); if (place === 'cards') Object.assign(pick.style, { left: `${INSIDE[0]}px`, top: `${INSIDE[1]}px`, width: `${INSIDE[2] - INSIDE[0]}px`, height: `${Math.round(H - top - INSIDE[1])}px` }); else Object.assign(pick.style, { left: 0, top: 0, width: '', height: '' });
}
export async function show(id) {
  const mine = ++visit; place = id; kind = null; key = null; bursts = []; busy = false; const s = SCENES[id]; if (drawn !== id) { onto(vc, s.draw(), 0, 0); drawn = id; cats = []; } fc.clearRect(0, 0, W, H); front.style.transform = ''; view.setAttribute('aria-label', s.about); $('place-name').textContent = PLACES[id].name; $('place-add').hidden = true; list.hidden = true; box.dataset.place = id;
  if (id === 'gifts') { onto(fc, drawer(0, 0)); key = ringOfKey(0, 0); } if (id === 'nook') onto(fc, blanket(0)); deal(); box.showModal(); centre(); $('place-name').focus({ preventScroll: true });
  if (!cats.length) { cats = (calm() ? [0] : [0, 0.5, 1]).map((breath) => toCanvas(catAlone(...s.cat, breath, s.light))); } if (calm()) frame(0, 0); else stop ??= loop(frame, 8);
  await ARRIVE[id]?.(() => mine === visit && box.open);
}
const part = (t, a, b) => clamp((t - a) / (b - a));
const ARRIVE = {
  // The menu cards flip over, one after another.
  async cafe() { const cards = [...pick.children]; await play(1.25, (t) => cards.forEach((el, i) => flip(el, part(t, 0.12 + i * 0.13, 0.44 + i * 0.13)))); },
  // The key turns, the drawer slides out, and a small box pops up and opens.
  async gifts(still) {
    let last = ''; await play(1.9, (t) => {
      const turn = Math.round(part(t, 0.1, 0.32) * 4) / 4, out = Math.round(stepped(part(t, 0.36, 0.62)) * 6) / 6, up = part(t, 0.6, 0.8), lid = Math.round(part(t, 0.84, 1) * 4) / 4 * 0.7, now = `${turn} ${out} ${up} ${lid}`; if (now === last || !still()) return; last = now; const hop = up < 1 ? Math.sin(Math.min(1, up * 1.25) * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1;
      fc.clearRect(0, 0, W, H); const d = toCanvas(drawer(out, turn)), wall = Math.round(690 - 72 * (1 - out)) - d.oy; if (up > 0) { fc.drawImage(d, 0, 0, d.width, wall, d.ox, d.oy, d.width, wall); fc.save(); fc.beginPath(); fc.rect(0, 0, W, 692); fc.clip(); onto(fc, giftBox(lid), 220 - BOX[0] / 2, 690 - 118 * hop); fc.restore(); fc.drawImage(d, 0, wall, d.width, d.height - wall, d.ox, d.oy + wall, d.width, d.height - wall); } else fc.drawImage(d, d.ox, d.oy); key = ringOfKey(out, turn);
    }); if (still()) await unfold('gifts');
  },
  // The blanket lifts and shows the notes under it.
  async nook(still) { let last = -1; pick.inert = true; await play(1.5, (t) => { const lift = Math.round(stepped(part(t, 0.12, 0.95)) * 14) / 14; if (lift === last || !still()) return; last = lift; fc.clearRect(0, 0, W, H); onto(fc, blanket(lift)); }); pick.inert = false; },
};
function flip(el, t) { const [back, face] = el.querySelectorAll('canvas'), over = t >= 0.5; back.hidden = over; face.hidden = !over; el.querySelector('span').style.visibility = over ? '' : 'hidden'; el.style.transform = t > 0 && t < 1 ? `scaleX(${Math.max(0.04, Math.abs(1 - t * 2))})` : ''; }

function leave() { box.close(); }
box.onclose = () => { visit++; stop?.(); stop = null; list.hidden = true; pick.inert = false; pick.replaceChildren(); place = kind = null; app.closed(); };
box.oncancel = (e) => { if (kind && place !== 'gifts') { e.preventDefault(); foldUp(); } };
$('place-back').onclick = () => { if (kind && place !== 'gifts') foldUp(); else leave(); };
addEventListener('resize', () => { if (!box.open) return; centre(); if (kind) paper(); });

// ---- choosing a list: menu cards, drawers or notes ------------------------------------------

const count = (k) => { const n = listOf(app.store.things, place, k).length; return n ? `${n} ${n === 1 ? 'entry' : 'entries'}` : 'empty'; };
function choice(k, pictures, name, at) {
  const b = document.createElement('button'), span = document.createElement('span'); b.type = 'button'; b.dataset.kind = k.id; for (const p of pictures) b.append(toCanvas(p)); span.textContent = name; b.append(span); b.setAttribute('aria-label', `${k.long ?? k.name}, ${count(k.id)}`); if (at) { b.style.left = `${at[0]}px`; b.style.top = `${at[1]}px`; } b.onclick = () => unfold(k.id, b); return b;
}
function deal() {
  const kinds = kindsOf(place, app.store.drawers); if (place === 'cafe') { const back = cardBack(); pick.replaceChildren(...kinds.map((k, i) => { const b = choice(k, [back, menuCard(k.id, i)], k.name, CARDS[i]); b.firstChild.hidden = true; return b; })); }
  else if (place === 'nook') pick.replaceChildren(...kinds.map((k, i) => choice(k, [noteCard(k.id, i)], k.name, NOTES[i])));
  else if (place === 'cards') {
    const w = (INSIDE[2] - INSIDE[0] - 6) / 2, face = (n, used) => drawerFace(w, 78, n, used), more = document.createElement('button'), words = document.createElement('span'); more.type = 'button'; more.className = 'more'; words.textContent = 'New drawer'; more.append(toCanvas(face(kinds.length, false)), words); more.onclick = () => nameDrawer(null);
    const spare = Array.from({ length: Math.max(14 - kinds.length - 1, (kinds.length + 1) % 2) }, (_, i) => { const d = document.createElement('div'); d.append(toCanvas(face(kinds.length + 1 + i, false))); return d; }); pick.replaceChildren(...kinds.map((k, i) => choice(k, [face(i, true)], k.name)), more, ...spare);
  } else pick.replaceChildren();
}

// ---- the list ----------------------------------------------------------------------------

function paper() { const w = Math.floor(list.clientWidth), h = Math.floor(list.clientHeight), el = $('list-paper'), c = toCanvas(sheet(place, w, h)); el.width = w; el.height = h; el.getContext('2d').drawImage(c, 0, 0); }
const current = () => kindsOf(place, app.store.drawers).find((k) => k.id === kind);
function fill() {
  const all = listOf(app.store.things, place, kind), k = current(), items = []; $('list-name').textContent = k.long ?? k.name; $('list-rename').hidden = place !== 'cards'; $('list-empty').hidden = all.length > 0; let given = false;
  for (const t of all) {
    if (t.given && !given) { given = true; const h = document.createElement('li'); h.className = 'part'; h.textContent = 'Given'; items.push(h); }
    const li = document.createElement('li'), b = document.createElement('button'), words = document.createElement('span'); li.dataset.id = t.id; b.type = 'button'; b.className = 'entry'; words.textContent = t.text; b.append(words); b.onclick = () => edit(t); li.append(b);
    if (place === 'gifts') {
      const when = document.createElement('small'); when.textContent = t.given ? `Given on ${sayDate(t.given)}` : `Mentioned on ${sayDate(t.date)}`; b.append(when); const row = document.createElement('div'), label = document.createElement('label'), tick = document.createElement('input'); row.className = 'extras'; tick.type = 'checkbox'; tick.checked = Boolean(t.given); tick.onchange = () => give(t, tick.checked); label.append(tick, 'Given'); row.append(label);
      if (t.link) { const a = document.createElement('a'); a.href = t.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = siteOf(t.link); a.setAttribute('aria-label', `Open ${siteOf(t.link)} in the browser`); row.append(a); } li.append(row);
    } items.push(li);
  } $('list-items').replaceChildren(...items);
}
const entryOf = (id) => list.querySelector(`li[data-id="${CSS.escape(id)}"]`);

// Opens one list, each place in its own way.
async function unfold(id, from = null) {
  if (busy) return; busy = true; const mine = visit; kind = id; list.hidden = false; list.style.visibility = 'hidden'; pick.inert = true; fill(); paper(); $('list-items').scrollTop = 0; const s = list.style, show = () => { s.visibility = ''; }, done = () => mine !== visit; let last = -1;
  if (place === 'cafe') await play(0.55, (t) => { if (done()) return; if (from) from.style.transform = t < 0.4 ? `scaleX(${Math.max(0.04, 1 - t / 0.4)})` : ''; if (t >= 0.4) show(); s.transform = t < 1 ? `scaleX(${Math.max(0.04, stepped(part(t, 0.4, 0.95)))})` : ''; });
  else if (place === 'cards') await play(1.5, (t) => { // the drawer comes out, cards flick past, and one of them is lifted
    if (done()) return; const flicked = Math.round(part(t, 0.3, 0.72) * 12) / 2; if (flicked !== last) { last = flicked; fc.clearRect(0, 0, W, H); onto(fc, openDrawer(flicked)); } front.style.transform = t < 1 ? `translateY(${Math.round((1 - stepped(part(t, 0, 0.28))) * 330)}px)` : ''; if (t > 0.68) show(); const up = stepped(part(t, 0.68, 0.98)); s.transform = t < 1 ? `translateY(${Math.round((1 - up) * 100)}%)` : ''; s.clipPath = t < 1 ? `inset(0 0 ${Math.round((1 - up) * 100)}% 0)` : '';
  });
  else if (place === 'gifts') await play(0.5, (t) => { if (done()) return; show(); const up = stepped(t); s.transformOrigin = '50% 100%'; s.transform = t < 1 ? `scale(${0.2 + 0.8 * up})` : ''; });
  else await play(0.5, (t) => { if (done()) return; show(); const p = t < 0.35 ? 0 : t < 0.7 ? 1 : 2; s.clipPath = t < 1 ? ['inset(34% 0 33% 0)', 'inset(0 0 33% 0)', ''][p] : ''; }); // a letter unfolds in thirds
  if (done()) return; show(); s.transform = s.clipPath = ''; busy = false; $('place-add').hidden = false; $('list-name').focus({ preventScroll: true }); app.ready?.();
}
async function foldUp() {
  if (busy) return; busy = true; const mine = visit, id = kind, s = list.style; $('place-add').hidden = true; await play(0.28, (t) => { if (mine !== visit) return; s.transform = place === 'cards' ? `translateY(${Math.round(t * 100)}%)` : place === 'cafe' ? `scaleX(${Math.max(0.04, 1 - t)})` : ''; s.clipPath = place === 'cards' ? `inset(0 0 ${Math.round(t * 100)}% 0)` : place === 'nook' ? `inset(0 0 ${Math.round(t * 3) * 33}% 0)` : ''; if (place === 'cards') front.style.transform = `translateY(${Math.round(t * 330)}px)`; });
  busy = false; if (mine !== visit) return; s.transform = s.clipPath = ''; list.hidden = true; kind = null; if (place === 'cards') { fc.clearRect(0, 0, W, H); front.style.transform = ''; } deal(); pick.inert = false; (pick.querySelector(`[data-kind="${CSS.escape(id)}"]`) ?? $('place-name')).focus({ preventScroll: true });
}

function change(things, then) { if (!app.keep({ things })) return false; fill(); then?.(); return true; }
function give(t, yes) { const next = { ...t, given: yes ? app.today() : null }; if (!change(app.store.things.map((x) => (x.id === t.id ? next : x)))) { fill(); return; } const li = entryOf(t.id); li.scrollIntoView({ block: 'nearest' }); li.querySelector('input').focus({ preventScroll: true }); if (yes) twinkle(li); }

// ---- writing an entry -------------------------------------------------------------------------

let old = null; const words = $('note-text'), date = $('note-date'), link = $('note-link'), where = $('note-kind');
const written = () => ({ text: words.value, date: place === 'gifts' ? date.value : null, link: place === 'gifts' ? cleanLink(link.value) : null, given: old?.given ?? null });
const touched = () => (old ? words.value !== old.text || where.value !== old.kind || (place === 'gifts' && (date.value !== old.date || link.value !== (old.link ?? ''))) : Boolean(words.value.trim() || link.value.trim()));
const draftNow = () => app.store.keepNoteDraft(touched() ? { id: old?.id ?? null, place, kind, text: words.value, date: date.value, link: link.value } : null);
function edit(t = null) {
  old = t; const gift = place === 'gifts', k = current(), draft = app.store.noteDraft, d = draft && draft.id === (t?.id ?? null) && (t || (draft.place === place && draft.kind === kind)) ? draft : null; $('note-title').textContent = t ? 'Change this' : gift ? 'A gift idea' : k.long ?? k.name; $('note-date-row').hidden = $('note-link-row').hidden = !gift; $('note-kind-row').hidden = gift || !t; $('note-delete').hidden = !t; $('note-problem').textContent = '';
  words.value = d?.text ?? t?.text ?? ''; date.max = app.today(); date.value = isDate(d?.date) ? d.date : t?.date ?? app.today(); link.value = d?.link ?? t?.link ?? ''; where.replaceChildren(...kindsOf(place, app.store.drawers).map((x) => new Option(x.long ?? x.name, x.id))); where.value = kind;
  open('note', words); words.setSelectionRange(words.value.length, words.value.length); // the keyboard has to come up inside the same tap
}
words.oninput = date.onchange = link.oninput = where.onchange = draftNow;
$('place-add').onclick = () => edit();
$('note-save').onclick = () => { // saved first. The glow comes after.
  const next = { ...written(), id: old?.id ?? newId(), place, kind: old ? where.value : kind, at: old?.at ?? Date.now() }, wrong = problemWith(next, app.today()); $('note-problem').textContent = wrong ?? ''; if (wrong) return;
  if (!app.keep({ things: old ? app.store.things.map((t) => (t.id === old.id ? next : t)) : [...app.store.things, next] })) return; app.store.keepNoteDraft(null); $('note').close(); fill(); const li = entryOf(next.id); if (!li) { toast(`Moved to ${kindsOf(place, app.store.drawers).find((k) => k.id === next.kind).name}.`, null, 4); return; } li.scrollIntoView({ block: 'nearest' }); li.querySelector('button').focus({ preventScroll: true }); twinkle(li);
};
async function cancel() { if (touched() && !(await ask({ title: old ? 'Leave it as it was?' : 'Throw this away?', text: old ? 'What you just changed will be lost.' : 'What you wrote will be lost.', yes: old ? 'Leave it' : 'Throw away', no: 'Keep writing' }))) { words.focus(); return; } app.store.keepNoteDraft(null); $('note').close(); }
$('note-cancel').onclick = cancel; $('note').oncancel = (e) => { e.preventDefault(); cancel(); };
$('note-delete').onclick = () => {
  const gone = old; if (!app.keep({ things: app.store.things.filter((t) => t.id !== gone.id) })) return; app.store.keepNoteDraft(null); $('note').close(); fill(); $('list-name').focus({ preventScroll: true });
  toast('Deleted.', () => { const { things, drawers } = app.store; if (things.some((t) => t.id === gone.id)) return; if (!kindsOf(gone.place, drawers).some((k) => k.id === gone.kind)) { ask({ title: 'Not put back', text: 'Its drawer is not there any more.' }); return; } if (!app.keep({ things: [...things, gone] })) return; again(); });
};
const again = () => { if (!box.open) return; if (kind) { if (current()) fill(); else foldUp(); } else deal(); }; // shows what an undo brought back, wherever we are by now

// ---- drawers of the catalogue -------------------------------------------------------------------

let naming = null; const nameField = $('drawer-name'); nameField.maxLength = LONGEST_NAME;
function nameDrawer(d) { naming = d; $('drawer-title').textContent = d ? 'Rename this drawer' : 'A new drawer'; nameField.value = d?.name ?? ''; $('drawer-problem').textContent = ''; $('drawer-delete').hidden = !d; open('drawer', nameField); nameField.select(); }
$('list-rename').onclick = () => nameDrawer(current());
$('drawer-cancel').onclick = () => $('drawer').close(); nameField.onkeydown = (e) => { if (e.key === 'Enter') $('drawer-save').click(); };
$('drawer-save').onclick = () => {
  const { drawers } = app.store, name = nameField.value.trim(), wrong = drawerProblem(name, drawers, naming?.id); $('drawer-problem').textContent = wrong ?? ''; if (wrong) return; const next = { id: naming?.id ?? newId(), name };
  if (!app.keep({ drawers: naming ? drawers.map((d) => (d.id === naming.id ? next : d)) : [...drawers, next] })) return; $('drawer').close(); if (naming) { fill(); return; } deal(); const el = pick.querySelector(`[data-kind="${CSS.escape(next.id)}"]`); el.scrollIntoView({ block: 'nearest' }); el.focus({ preventScroll: true }); twinkle(el);
};
$('drawer-delete').onclick = async () => {
  const gone = naming, { left, cards, putBack } = withoutDrawer(app.store, gone.id); if (!app.keep(left)) return; $('drawer').close(); skip(); await foldUp(); toast(cards ? `Drawer deleted, with ${cards} ${cards === 1 ? 'card' : 'cards'}.` : 'Drawer deleted.', () => { if (app.store.drawers.some((d) => d.id === gone.id) || !app.keep(putBack(app.store))) return; again(); });
};
icon($('place-back'), 'back', 3); icon($('place-add'), 'plus', 4);
