// An open book: for reading, and for writing a new one or changing an old one.
import { openPage, frontCover } from '../art/closeup.js';
import { plan, STAMP } from '../art/books.js';
import { spine, typeName, sayDate, localDate, isDate, pickLook } from './library.js';
import { kinds } from './kinds.js';
import { $, blit, play, icon, ask } from './ui.js';

const tome = $('tome'), box = $('book'), leaf = $('leaf'), DOT = 2;
let now = null; // { mode, book, ids, get, ... } while a book is open
let handlers = {};
export const setup = (h) => { handlers = h; };
export const isOpen = () => tome.open;

const size = () => [Math.floor(box.clientWidth / DOT), Math.floor(box.clientHeight / DOT)], colorOf = (book) => plan(spine(book)).color;
function drawPage() { if (!now || !box.clientHeight) return; const [w, h] = size(); blit($('page'), openPage(w, h, colorOf(now.book)), DOT); }
new ResizeObserver(drawPage).observe(box);

// The cover swings open or shut, in a few steps.
async function cover(opening) {
  const [w, h] = size(); if (w < 20 || h < 20) return; blit(leaf, frontCover(w, h, colorOf(now.book), now.book.type), DOT); leaf.hidden = false;
  await play(0.4, (t) => { leaf.style.transform = `scaleX(${Math.max(0.001, opening ? 1 - t : t)})`; }); if (opening) leaf.hidden = true;
}
async function shut() { if (!now) return; if (document.activeElement !== document.body) document.activeElement?.blur(); await cover(false); tome.close(); leaf.hidden = true; now = null; }

// ---- reading ------------------------------------------------------------------------

function fillReading() {
  const { book, ids } = now, i = ids.indexOf(book.id); $('read-date').textContent = sayDate(book.date); $('read-title').textContent = book.title; $('read-title').hidden = !book.title.trim(); $('read-note').textContent = book.note; $('read-note').scrollTop = 0;
  const type = $('read-type'); type.replaceChildren(typeName(book.type)); icon(type, STAMP[book.type], 3, '#a5702c'); $('tome-place').textContent = ids.length > 1 ? `${i + 1} of ${ids.length}` : ''; $('turn-back').disabled = i <= 0; $('turn-on').disabled = i >= ids.length - 1;
}
function mode(m) { now.mode = m; const w = m === 'write'; $('reading').hidden = $('read-foot').hidden = w; $('writing').hidden = $('write-foot').hidden = !w; $('tome-close').hidden = w; }

// ids are the books that can be reached by swiping, in order. get(id) finds one.
export async function read(book, ids, get) {
  now = { book, ids, get, start: book.id }; mode('read'); fillReading(); if (!tome.open) tome.showModal(); drawPage(); $('tome-close').focus(); await cover(true);
}
let turning = false;
async function turn(by) {
  const next = now?.mode === 'read' && !turning && now.get(now.ids[now.ids.indexOf(now.book.id) + by]); if (!next) return; turning = true;
  const [w, h] = size(), page = (book) => blit(leaf, openPage(w, h, colorOf(book)), DOT), swap = () => { now.book = next; fillReading(); drawPage(); };
  if (by > 0) { page(now.book); leaf.hidden = false; swap(); await play(0.32, (t) => { leaf.style.transform = `scaleX(${Math.max(0.001, 1 - t)})`; }); } else { page(next); leaf.style.transform = 'scaleX(0.001)'; leaf.hidden = false; await play(0.32, (t) => { leaf.style.transform = `scaleX(${Math.max(0.001, t)})`; }); swap(); }
  leaf.hidden = true; turning = false;
}
$('turn-back').onclick = () => turn(-1); $('turn-on').onclick = () => turn(1);
let from = null;
box.addEventListener('pointerdown', (e) => { from = now?.mode === 'read' ? { x: e.clientX, y: e.clientY } : null; }); box.addEventListener('pointercancel', () => { from = null; });
box.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4 && !String(getSelection())) turn(dx < 0 ? 1 : -1); });
addEventListener('keydown', (e) => { if (now?.mode === 'read' && tome.open) { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); } });
async function close() { const id = now.book.id; await shut(); handlers.closed?.(id); }
$('tome-close').onclick = close;
$('remove').onclick = async () => { const { book } = now; await shut(); handlers.remove(book.id); };

// ---- writing ------------------------------------------------------------------------

const pickKind = kinds($('write-type'), 'write-type', { onPick: (type) => { now.book.type = type; dress(); keep(); } });
const today = () => localDate();
function dress() { now.book.look = now.old && now.old.type === now.book.type ? now.old.look : pickLook(now.book, now.others); drawPage(); }
const changed = () => (now.old ? ['note', 'title', 'type', 'date'].some((k) => now.book[k] !== now.old[k]) : Boolean(now.book.note.trim() || now.book.title.trim()));
function keep() { $('write-save').disabled = !now.book.note.trim(); handlers.keep(changed() ? { id: now.old?.id ?? null, note: now.book.note, title: now.book.title, type: now.book.type, date: now.book.date } : null); }

// Opens a blank book, or an existing one to change. `draft` is what was being written when the app was closed.
// The words get the keyboard straight away, inside the same tap, because iPhones only allow it then.
export function write({ old = null, others, draft = null, reading = null }) {
  const base = old ? { ...old } : { id: null, note: '', title: '', type: 'cute', date: today(), at: 0, look: 0 }; if (draft) Object.assign(base, { note: draft.note ?? '', title: draft.title ?? '', type: draft.type ?? base.type, date: isDate(draft.date) ? draft.date : base.date });
  now = { ...(reading ?? {}), book: base, old, others }; mode('write'); $('tome-place').textContent = old ? 'Change this book' : 'A new book'; $('write-save').textContent = old ? 'Save' : 'Put on shelf'; $('write-title').value = base.title; $('write-note').value = base.note; $('write-date').max = today(); $('write-date').value = base.date; pickKind.set(base.type);
  if (!tome.open) tome.showModal(); const field = $('write-note'); field.focus(); field.setSelectionRange(base.note.length, base.note.length); field.scrollTop = field.scrollHeight; dress(); $('write-save').disabled = !base.note.trim(); if (!reading) cover(true);
}
$('write-note').oninput = (e) => { now.book.note = e.target.value; keep(); }; $('write-title').oninput = (e) => { now.book.title = e.target.value; keep(); };
$('write-title').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('write-note').focus(); } };
$('write-date').onchange = (e) => { if (isDate(e.target.value) && e.target.value <= today()) now.book.date = e.target.value; else e.target.value = now.book.date; keep(); };
$('edit').onclick = () => { const { book, ids, get } = now; handlers.edit(book, { ids, get }); };
$('write-save').onclick = async () => {
  const { book, old, ids, get } = now; if (!book.note.trim()) return; const saved = await handlers.save(book, old); if (!saved) return; // still open, with every word in it
  handlers.keep(null); if (old) { document.activeElement?.blur(); await read(saved, handlers.order?.(ids) ?? ids, get); return; }
  now.book = saved; await shut(); handlers.added(saved);
};
async function cancel() {
  if (changed() && !(await ask({ title: now.old ? 'Leave it as it was?' : 'Throw this note away?', text: now.old ? 'What you just changed will be lost.' : 'What you wrote will be lost.', yes: now.old ? 'Leave it' : 'Throw away', no: 'Keep writing' }))) { $('write-note').focus(); return; }
  handlers.keep(null); const { old, ids, get } = now; if (old) { document.activeElement?.blur(); read(old, ids, get); } else await shut();
}
$('write-cancel').onclick = cancel;
tome.oncancel = (e) => { e.preventDefault(); if (now?.mode === 'write') cancel(); else if (now) close(); };
