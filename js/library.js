// The rules of the library: kinds of book, sizes of room, dates and order. Nothing here touches the screen or the phone.
import { plan } from '../art/books.js';

export const TYPES = [{ id: 'cute', name: 'Cute' }, { id: 'funny', name: 'Funny' }, { id: 'said', name: 'She said' }, { id: 'other', name: 'Other' }];
export const typeName = (id) => TYPES.find((t) => t.id === id)?.name ?? 'Other';

// The library reaches a new size at each of these numbers of books, and never goes back.
export const STAGES = [
  { at: 0, name: 'One small room' }, { at: 10, name: 'A ladder, a rug and more shelves', news: 'Your library has more shelves, a ladder and a rug.' }, { at: 25, name: 'A second floor', news: 'Your library has a second floor.' },
  { at: 50, name: 'A glass dome', news: 'Your library has a glass dome. Drag down to look up at the stars.' }, { at: 100, name: 'A grand hall', news: 'Your library is a grand hall. From here on it never fills up.' },
];
export const stageOf = (most) => STAGES.findLastIndex((s) => most >= s.at);

// Dates are plain calendar dates, "2025-03-09", with no time zone.
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const sayDate = (s, options = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(`${s}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

export const byDate = (books) => [...books].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at || (a.id < b.id ? -1 : 1)));

// How thick a book is, 0 to 1. Short notes differ clearly from each other, very long ones no longer do.
export const noteSize = (note) => Math.min(1, Math.sqrt(note.length / 420));
export const spine = (book) => ({ id: book.look, type: book.type, size: noteSize(book.note) });

// What a book is called in lists: its title, or how its note begins.
export function label(book, length = 60) {
  const text = (book.title.trim() || book.note.trim()).replace(/\s+/g, ' '), letters = [...text];
  return letters.length > length ? `${letters.slice(0, length - 1).join('').trimEnd()}…` : text;
}

// Picks how a new book looks, so that it differs from the books on either side of it.
export function pickLook(book, books, random = Math.random) {
  const order = byDate([...books, book]), i = order.indexOf(book), beside = [order[i - 1], order[i + 1]].filter(Boolean).map((b) => plan(spine(b)));
  let look = 0; for (let k = 0; k < 40; k++) {
    look = Math.floor(random() * 100000); const p = plan(spine({ ...book, look }));
    if (beside.every((b) => (b.color !== p.color || b.look !== p.look) && Math.abs(b.h - p.h) > 3)) break;
  }
  return look;
}

export const newId = () => crypto.randomUUID();

// Search ignores capitals and accents. Every word has to appear somewhere in the title or the note.
const flat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function find(books, words = '', type = null) {
  const wanted = flat(words).split(/\s+/).filter(Boolean);
  return byDate(books).filter((b) => (!type || b.type === type) && wanted.every((w) => flat(`${b.title} ${b.note}`).includes(w)));
}
