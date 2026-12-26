// The rules for everything that is not a book: the café corner, the card catalogue, the gift drawer and the reading nook.
//
// Each entry is { id, place, kind, text, at, date, link, given }. Only gifts use the last three: when it was mentioned,
// an optional web address, and the day it was given. `drawers` are the categories of the card catalogue: [{ id, name }].
import { isDate } from './library.js';

export const PLACES = {
  cafe: { name: 'Café corner', kinds: [{ id: 'foods', name: 'Foods' }, { id: 'drinks', name: 'Drinks' }, { id: 'orders', name: 'Orders' }, { id: 'dislikes', name: 'Dislikes' }, { id: 'places', name: 'Places', long: 'Places to go' }] },
  cards: { name: 'Card catalogue' }, // its kinds are the drawers
  gifts: { name: 'Gift drawer', kinds: [{ id: 'gifts', name: 'Gifts', long: 'Things she would like' }] },
  nook: { name: 'Reading nook', kinds: [{ id: 'stressed', name: 'Stressed', long: 'When she is stressed' }, { id: 'sick', name: 'Sick', long: 'When she is sick' }, { id: 'period', name: 'Period', long: 'On her period' }] },
};
export const DRAWERS = [{ id: 'colours', name: 'Colours' }, { id: 'flowers', name: 'Flowers' }, { id: 'music', name: 'Music' }, { id: 'scents', name: 'Scents' }, { id: 'sizes', name: 'Sizes' }, { id: 'other', name: 'Other' }];
export const kindsOf = (place, drawers) => (place === 'cards' ? drawers : PLACES[place].kinds);
export const LONGEST_NAME = 24;
export const LONGEST = 5000000; // letters in one note: more than the phone has room for, so whatever could be saved can also be read again

// What one list shows: the newest first. Gifts that were already given come last.
export function listOf(things, place, kind) {
  const day = (t) => t.given ?? t.date ?? ''; return things.filter((t) => t.place === place && t.kind === kind).sort((a, b) => Boolean(a.given) - Boolean(b.given) || (day(a) < day(b) ? 1 : day(a) > day(b) ? -1 : 0) || b.at - a.at || (a.id < b.id ? -1 : 1));
}

// Turns what was typed into a web address that is safe to open, null when it is empty, or false when it is not one.
export function cleanLink(typed) {
  const s = typed.trim(); if (!s) return null; let url; try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^/]*\.[^/]*:\d/.test(s) ? s : `https://${s}`); } catch { return false; }
  return ['http:', 'https:'].includes(url.protocol) && /^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname) && !url.username && !url.password && url.href.length <= 2000 ? url.href : false;
}
export const siteOf = (link) => new URL(link).hostname.replace(/^www\./, '');

// Says what is wrong with an entry before it is saved, or null when it is fine.
export function problemWith({ text, date, link, given }, today) {
  if (!text.trim()) return 'Write something first.'; if (link === false) return 'That link does not look like a web address.';
  if (date !== null && (!isDate(date) || date > today)) return 'Pick a date that is not in the future.'; if (given && (!isDate(given) || given > today)) return 'Pick a date that is not in the future.'; return null;
}

// ---- drawers of the catalogue ---------------------------------------------------------

const flat = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
export function drawerProblem(name, drawers, id = null) {
  if (!name.trim()) return 'Give the drawer a name.'; if ([...name.trim()].length > LONGEST_NAME) return `Use ${LONGEST_NAME} letters at most.`;
  return drawers.some((d) => d.id !== id && flat(d.name) === flat(name)) ? 'There is already a drawer with that name.' : null;
}
// Taking a drawer out takes its cards along. Returns what is left, and a way to put exactly that back.
export function withoutDrawer({ things, drawers }, id) {
  const at = drawers.findIndex((d) => d.id === id), drawer = drawers[at], cards = things.filter((t) => t.place === 'cards' && t.kind === id);
  return { left: { drawers: drawers.filter((d) => d.id !== id), things: things.filter((t) => !cards.includes(t)) }, cards: cards.length, putBack: (now) => ({ drawers: [...now.drawers.slice(0, at), drawer, ...now.drawers.slice(at)], things: [...now.things, ...cards] }) };
}

// ---- checking what was saved -----------------------------------------------------------

const text = (s, max) => typeof s === 'string' && s.length <= max && s.trim().length > 0;
export function validThings({ things, drawers }) {
  const seen = () => { const ids = new Set(); return (x) => Boolean(x) && text(x.id, 60) && !ids.has(x.id) && Boolean(ids.add(x.id)); }, newDrawer = seen(), newThing = seen();
  return Array.isArray(drawers) && Array.isArray(things) && drawers.every((d) => newDrawer(d) && text(d.name, 100)) && things.every((t) => newThing(t) && Object.hasOwn(PLACES, t.place) && kindsOf(t.place, drawers).some((k) => k.id === t.kind) && text(t.text, LONGEST) && Number.isFinite(t.at)
    && (t.place === 'gifts' ? isDate(t.date) && (t.link === null || (typeof t.link === 'string' && cleanLink(t.link) === t.link)) && (t.given === null || isDate(t.given)) : t.date === null && t.link === null && t.given === null));
}
