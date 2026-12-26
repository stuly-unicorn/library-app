// Brings the library together: what each button does, and when something is saved.
import { openStore } from './store.js';
import { makeBackup, readBackup, openFile } from './saved.js';
import { STAGES, stageOf, byDate, find, label, sayDate, newId, localDate } from './library.js';
import { clock, now, timeOfDay, PHASES } from './cycle.js';
import { invented, inventedPeriods, inventedThings, MOMENTS } from './samples.js';
import { kinds, kindColor } from './kinds.js';
import { $, icon, open, ask, toast } from './ui.js';
import * as hall from './hall.js';
import * as near from './near.js';
import * as tome from './tome.js';
import * as garden from './garden.js';
import * as places from './places.js';
import * as desk from './desk.js';
import { waiting } from './daily.js';
import { opens } from './lock.js';

const store = openStore(), root = document.documentElement, params = new URLSearchParams(location.search), here = ['localhost', '127.0.0.1'].includes(location.hostname);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, installed = standalone || (here && !params.has('safari')); // on the computer it can be tried without installing
if (standalone) root.classList.add('installed');

let stage = stageOf(store.most), light = null; // `light` is a time of day chosen in test mode
const today = () => localDate(), latest = () => { const there = clock(store.zone).date; return there > today() ? there : today(); }; // where the window looks, tomorrow may already have begun
const outside = () => { const { phase } = store.phases ? now(store.periods, today()) : {}; return { season: phase ? PHASES[phase].season : null, time: (store.testing && light) || timeOfDay(clock(store.zone).hour) }; };
const get = (id) => store.books.find((b) => b.id === id), order = () => byDate(store.books).map((b) => b.id);
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

for (const [id, name, dot] of [['add', 'plus', 4], ['open-find', 'find', 3], ['open-settings', 'gear', 3], ['go-back', 'back', 3], ['turn-back', 'left', 3], ['turn-on', 'right', 3]]) icon($(id), name, dot);

// ---- what is on the screen ---------------------------------------------------------------

function around() {
  const n = store.books.length, close = near.isOpen(); $('hint').hidden = n > 0 || !installed || close; $('go-back').hidden = !close; $('open-settings').hidden = close; $('open-find').hidden = !n; $('view').inert = close; $('to-shelf').hidden = !n; if (!n) $('to-upstairs').hidden = true;
  $('to-shelf').setAttribute('aria-label', `Look at the shelves, ${n} ${n === 1 ? 'book' : 'books'}`); $('test-bar').hidden = !store.testing; if (store.testing) showCount(n); expect(); notice();
}
function expect() { const on = waiting(store.books, today(), store.daily); hall.expect(on); $('to-desk').setAttribute('aria-label', on ? "Go to the librarian's desk. Today's book is waiting." : "Go to the librarian's desk"); }
function refresh() { hall.shelvesOnly(store.books); if (near.isOpen()) { if (!store.books.length) near.hide(); else near.build(store.books, stage, pick); } around(); desk.refresh(); }

function notice() {
  const el = $('notice'), pair = el.querySelector('.pair'), say = (text, ...buttons) => { el.querySelector('p').textContent = text; pair.replaceChildren(...buttons.map(([name, main, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.className = main ? 'btn main' : 'btn'; b.textContent = name; b.onclick = fn; return b; })); el.hidden = false; };
  if (!installed || near.isOpen()) el.hidden = true;
  else if (store.damaged && !notice.read) { $('hint').hidden = true; say('What you saved could not be read, so the library is empty. The unreadable copy is kept on this phone. If you have a backup, restore it in Settings.', ['OK', true, () => { notice.read = true; around(); }]); }
  else if (store.backupDue()) say(store.lastBackup ? 'There is something new since your last backup.' : 'What you saved is only on this phone. A backup keeps it safe.', ['Later', false, () => { store.backupLater(); around(); }], ['Back up', true, () => { open('settings'); settings(); saveBackup(); }]);
  else el.hidden = true;
}

// ---- adding, changing, removing ------------------------------------------------------------

$('add').onclick = () => { const d = store.draft; tome.write({ others: store.books, draft: d && !d.id ? d : null }); };

function tried(save, kept) { try { save(); return true; } catch (e) { console.error(e); ask({ title: 'Not saved', text: `The phone did not have space to save this. ${kept} Free up some space, then try again.` }); return false; } }
const keepBooks = (books, most) => tried(() => store.save(books, most), 'Your words are still in the open book.');
tome.setup({
  keep: (draft) => store.keepDraft(draft),
  save(book, old) { // saved first. Everything that moves comes after.
    const next = old ? { ...book } : { ...book, id: newId(), at: Date.now() }; if (!keepBooks(old ? store.books.map((b) => (b.id === old.id ? next : b)) : [...store.books, next])) return null; if (old) refresh(); return next;
  },
  order: (ids) => (ids.length === store.books.length ? order() : ids),
  edit: (book, reading) => { const d = store.draft; tome.write({ old: book, others: store.books.filter((b) => b.id !== book.id), draft: d?.id === book.id ? d : null, reading }); },
  async added(book) {
    if (near.isOpen()) near.hide(); around(); $('add').focus({ preventScroll: true }); const next = stageOf(store.most); if (next > stage) { stage = next; await hall.grow(store.books.filter((b) => b.id !== book.id), stage); toast(STAGES[stage].news, null, 7); } await hall.flyIn(book, store.books); around();
  },
  remove(id) {
    const gone = get(id), before = store.books; if (!gone || !keepBooks(before.filter((b) => b.id !== id))) return; refresh(); (near.isOpen() ? $('go-back') : $('add')).focus({ preventScroll: true }); if ($('finder').open) search();
    toast('Book deleted.', () => { if (get(id) || !keepBooks([...store.books, gone])) return; refresh(); if ($('finder').open) search(); });
  },
  closed(id) { if (near.isOpen()) { near.reveal(id); near.slide(id, false); } desk.refresh(); },
});

// ---- the shelves ------------------------------------------------------------------------

async function pick(id) { if (tome.isOpen()) return; await near.slide(id, true); tome.read(get(id), order(), get); }
let leaning = false;
async function goNear(e) {
  if (leaning) return; leaning = true; const box = e.currentTarget.getBoundingClientRect(), at = e.detail ? { x: e.clientX, y: e.clientY } : { x: box.left + box.width / 2, y: box.top + 60 }, row = hall.rowAt(at.x, at.y);
  await hall.lean(true, at); near.build(store.books, stage, pick); near.show(row); around(); $('go-back').focus({ preventScroll: true }); leaning = false;
}
$('to-shelf').onclick = $('to-upstairs').onclick = goNear; $('to-dome').onclick = () => hall.look(!hall.isUp());
$('go-back').onclick = async () => { near.hide(); around(); await hall.lean(false); $('to-shelf').focus({ preventScroll: true }); };
$('to-cat').onclick = () => hall.wakeCat();

// ---- the garden window ----------------------------------------------------------------------

garden.setup({ store, outside, days: () => ({ today: today(), latest: latest() }), keep(periods) { const kept = tried(() => store.keep({ periods }), 'Nothing was changed.'); if (kept && !garden.isOpen()) hall.setOutside(outside()); return kept; }, closed: () => comeBack() });
let cameFrom = $('to-garden'); // goes closer to what was tapped, and comes back to it afterwards
async function goTo(e, enter) {
  if (leaning) return; leaning = true; cameFrom = e.currentTarget; const box = cameFrom.getBoundingClientRect(); if (hall.isUp()) await hall.look(false); await hall.lean(true, { x: box.left + box.width / 2, y: box.top + box.height / 2 }); hall.rest(true); enter(); leaning = false;
}
async function comeBack() { hall.rest(false); hall.setOutside(outside()); around(); await hall.lean(false); cameFrom.focus({ preventScroll: true }); }
$('to-garden').onclick = (e) => goTo(e, garden.show);

// ---- café corner, card catalogue, gift drawer, reading nook -----------------------------------

places.setup({ store, today, keep: (changes) => tried(() => store.keep(changes), 'Nothing was changed.'), closed: comeBack });
// The gift drawer asks for its password every time. The key turns only after the right one.
const unlock = () => ask({ title: 'The drawer is locked', text: 'Type the password to open it.', yes: 'Open', no: 'Cancel', pass: 'word', check: async (word) => { if (!word.trim()) throw new Error('Type the password first.'); if (!(await opens(word))) throw new Error('That is not the password.'); return true; } });
for (const b of document.querySelectorAll('.spot[data-place]')) b.onclick = async () => { if (leaning || (b.dataset.place === 'gifts' && !(await unlock()))) return; goTo({ currentTarget: b }, () => places.show(b.dataset.place)); };

// ---- the librarian ------------------------------------------------------------------------------

desk.setup({ store, today, read: (book) => tome.read(book, [book.id], get), closed: comeBack }); $('to-desk').onclick = (e) => goTo(e, desk.show);

// The light changes with the hour, also while the app stays open.
function timePasses() { if (document.hidden) return; expect(); if (garden.isOpen()) garden.refresh(); else if (desk.isOpen()) { if (!tome.isOpen()) desk.refresh(); } else if (!places.isOpen() && !leaning && !$('hall').classList.contains('growing')) hall.setOutside(outside()); }
setInterval(timePasses, 60000);

// ---- finding ------------------------------------------------------------------------------

let type = null; const typePick = kinds($('find-type'), 'find-type', { all: true, onPick: (t) => { type = t; search(); } });
function search() {
  const books = find(store.books, $('find-words').value, type).reverse(), ids = books.map((b) => b.id).reverse(); $('find-count').textContent = books.length === 1 ? '1 book' : books.length ? `${books.length} books` : 'No book has that in it';
  $('found').replaceChildren(...books.map((b) => {
    const li = document.createElement('li'), button = document.createElement('button'), mark = document.createElement('i'), name = document.createElement('span'), when = document.createElement('small'); button.type = 'button'; mark.style.setProperty('--c', kindColor(b.type)); name.textContent = label(b, 90); when.textContent = sayDate(b.date); button.append(mark, name, when); button.onclick = () => { document.activeElement?.blur(); tome.read(b, ids, get); }; li.append(button); return li;
  }));
}
$('open-find').onclick = () => { $('find-words').value = ''; type = null; typePick.set(null); search(); open('finder'); }; $('find-words').oninput = search; $('find-words').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };

// ---- settings and backups --------------------------------------------------------------------

function settings() {
  const last = store.lastBackup; $('last-backup').textContent = last ? `Last backup: ${sayDate(localDate(new Date(last)))}` : 'No backup yet.'; $('backup-save').disabled = store.testing || !(store.books.length || store.periods.length || store.things.length); $('backup-load').disabled = store.testing; $('test-start').hidden = store.testing; $('phases').checked = store.phases; zones();
  $('about').textContent = `${standalone ? 'Home Screen' : 'Browser'}, screen ${screen.width} x ${screen.height}, window ${innerWidth} x ${innerHeight}.`;
}
// Every place this phone knows, sorted by region. The list is long, so it is made when Settings opens for the first time.
function zones() {
  const el = $('zone'); if (!el.options.length) {
    const groups = new Map(); el.append(new Option('This phone', '')); for (const z of Intl.supportedValuesOf?.('timeZone') ?? []) { const [region, ...city] = z.split('/'); if (!city.length) continue; if (!groups.has(region)) groups.set(region, Object.assign(document.createElement('optgroup'), { label: region })); groups.get(region).append(new Option(city.join(', ').replaceAll('_', ' '), z)); } el.append(...groups.values());
  }
  if (store.zone && ![...el.options].some((o) => o.value === store.zone)) el.append(new Option(store.zone, store.zone)); el.value = store.zone ?? '';
}
$('zone').onchange = (e) => { store.setZone(e.target.value || null); hall.setOutside(outside()); };
$('phases').onchange = (e) => { if (!tried(() => store.keep({ phases: e.target.checked }), 'Nothing was changed.')) e.target.checked = store.phases; hall.setOutside(outside()); };
$('open-settings').onclick = () => { settings(); open('settings'); };

async function saveBackup() {
  const content = await ask({ title: 'Choose a passphrase', text: 'It locks the backup file. If you forget it, the file can never be opened again, by anyone. Keep it somewhere safe.', yes: 'Lock it', no: 'Cancel', pass: 'new', check: (pass) => makeBackup(store.real, pass) }); if (!content) return;
  const file = new File([content], `library-backup-${localDate()}.json`, { type: 'application/json' });
  const send = async () => { // the share sheet needs its own tap, which is why this is a second question
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { throw new Error(e.name === 'AbortError' ? 'Not saved yet.' : 'The phone could not share the file. Try again.'); } return true; }
    const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); return true;
  };
  if (await ask({ title: 'Your backup is ready', text: 'Save it to Files, or send it somewhere safe.', yes: 'Save the file', no: 'Cancel', check: send })) { store.noteBackup(); settings(); around(); toast('Backup saved.', null, 4); }
}
$('backup-save').onclick = saveBackup; $('backup-load').onclick = () => $('backup-file').click();
$('backup-file').onchange = async (e) => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; const content = await file.text(); try { openFile(content); } catch (err) { ask({ title: 'Could not restore', text: err.message }); return; }
  const data = await ask({ title: 'Open the backup', text: 'Type the passphrase you chose for it.', yes: 'Open', no: 'Cancel', pass: 'old', check: (pass) => readBackup(content, pass) }); if (!data) return;
  const count = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`, some = ({ books, periods, things }) => { const all = [count(books.length, 'book'), periods.length && count(periods.length, 'logged period'), things.length && `${things.length} other ${things.length === 1 ? 'note' : 'notes'}`].filter(Boolean); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]; }; if (!(await ask({ title: 'Replace your library?', text: `This backup from ${sayDate(localDate(new Date(data.savedAt)))} has ${some(data)}. It replaces the ${some(store)} on this phone.`, yes: 'Replace', no: 'Cancel' }))) return;
  try { store.replace(data); } catch { ask({ title: 'Could not restore', text: 'The phone did not have enough space. Nothing was changed.' }); return; } $('settings').close(); all(); toast(`${some(data)} restored.`, null, 4);
};

// ---- test mode ------------------------------------------------------------------------------

const own = new Option('', ''); // shows the number after a book was added or deleted while testing
function showCount(n) { const pickOne = $('test-count'); own.remove(); if (![...pickOne.options].some((o) => o.value === String(n))) { own.value = n; own.text = `${n} books`; pickOne.append(own); } pickOne.value = n; }
for (const n of [0, 1, 5, 9, 10, 18, 24, 25, 50, 100]) $('test-count').append(new Option(`${n} ${n === 1 ? 'book' : 'books'}`, n));
$('test-count').onchange = async (e) => { // going up to a larger room shows how it grows
  const before = stage; store.startTest(invented(Number(e.target.value))); const next = stageOf(store.most); if (next <= before) { all(); return; }
  if (near.isOpen()) near.hide(); $('view').style.transform = ''; stage = next; around(); e.target.blur(); await hall.grow(store.books, stage); around(); toast(STAGES[stage].news, null, 7);
};
for (const [id, name] of MOMENTS) $('test-garden').append(new Option(name, id)); for (const [id, name] of [['', 'Light now'], ['morning', 'Morning'], ['day', 'Day'], ['evening', 'Evening'], ['night', 'Night']]) $('test-light').append(new Option(name, id));
$('test-garden').onchange = (e) => { store.keep({ periods: inventedPeriods(e.target.value) }); hall.setOutside(outside()); }; $('test-light').onchange = (e) => { light = e.target.value || null; hall.setOutside(outside()); };
$('test-start').onclick = () => { $('settings').close(); $('test-garden').value = 'spring'; $('test-light').value = ''; light = null; store.startTest(invented(9), { periods: inventedPeriods('spring'), things: inventedThings() }); all(); };
$('test-stop').onclick = () => { store.stopTest(); all(); };
function all() { near.hide(); $('view').style.transform = ''; $('toast').hidden = true; stage = stageOf(store.most); hall.setOutside(outside(), false); hall.show(store.books, stage); around(); }

// ---- start -----------------------------------------------------------------------------------

hall.centre(); all();
if (!installed) { $('bar').hidden = true; $('view').inert = true; $('install').hidden = false; }
let width = innerWidth, height = innerHeight;
addEventListener('resize', () => { hall.centre(); if (document.querySelector('dialog[open]') || (innerWidth === width && innerHeight === height)) return; width = innerWidth; height = innerHeight; if (near.isOpen()) near.build(store.books, stage, pick); });
addEventListener('pageshow', hall.centre); document.addEventListener('visibilitychange', () => { if (!document.hidden) { hall.centre(); around(); timePasses(); } });

navigator.storage?.persist?.();
if ('serviceWorker' in navigator && (!here || params.has('offline'))) {
  // A new version is downloaded completely in the background. Then the app restarts itself once, when nothing is open.
  const running = navigator.serviceWorker.controller, restart = async () => { while (document.querySelector('dialog[open]') || store.testing || near.isOpen()) await wait(1500); location.reload(); };
  if (running) navigator.serviceWorker.addEventListener('controllerchange', restart, { once: true });
  navigator.serviceWorker.register('sw.js').then((reg) => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); })).catch((e) => console.error('Offline use is not available', e));
}
