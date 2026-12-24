// The librarian hands over one old book a day. These are the rules for which one. Nothing here touches the screen or the phone.
import { addDays } from './cycle.js';
import { localDate, isDate } from './library.js';

export const SETTLED = 7; // a book rests this many days before it is handed out, as long as there are such books
// Old means both: about an earlier day, and written on an earlier day.
const older = (book, today, days) => { const day = addDays(today, -days); return book.date <= day && localDate(new Date(book.at)) <= day; };

// What is remembered: the day, the book of that day, and the books that already had their turn.
export const validDaily = (d) => Boolean(d) && isDate(d.date) && typeof d.id === 'string' && Array.isArray(d.seen) && d.seen.every((id) => typeof id === 'string');

// The book that was already handed over today, as long as it still exists.
export const handedOver = (books, today, last) => (last?.date === today && books.find((b) => b.id === last.id)) || null;
// Is there a book waiting that he has not had yet today?
export const waiting = (books, today, last) => !handedOver(books, today, last) && books.some((b) => older(b, today, 1));

// Picks a book for today. Every book gets its turn before one comes back, and never the same one two days in a row if there is another.
export function choose(books, today, last = null, random = Math.random) {
  const old = books.filter((b) => older(b, today, 1)), rested = old.filter((b) => older(b, today, SETTLED)); if (!old.length) return null;
  const seen = last?.seen ?? [], fresh = (list) => list.filter((b) => !seen.includes(b.id)), others = (list) => list.filter((b) => b.id !== last?.id);
  const round = [fresh(rested), fresh(old)].find((list) => list.length), from = round ?? [others(rested), others(old), old].find((list) => list.length), book = from[Math.min(from.length - 1, Math.floor(random() * from.length))];
  return { book, daily: { date: today, id: book.id, seen: [...(round ? seen.filter((id) => books.some((b) => b.id === id)) : []), book.id] } };
}
