// Invented books for test mode. None of these are real notes about anyone.
import { noise } from '../art/pixel.js';
import { addDays } from './cycle.js';
import { TYPES, localDate, pickLook } from './library.js';

const LINES = [
  'Hums while reading the menu.', 'Named the kettle.', 'Laughed so hard at a bad pun that the next table laughed too.', 'Always reads the last page first, then acts surprised.', 'Waves at every dog. Waits for the dog to wave back.',
  'Told the whole plot of a film, including all the voices, on a train that was completely silent. By the end two strangers wanted to know how it finished.', 'Keeps a list of clouds that look like food.', 'Said that socks are just hats for feet.',
  'Got lost on purpose to find a new bakery. It was closed. We found a better one around the corner, and now that street has a secret name.', 'Sorts sweets by colour, then eats the odd one out first.', 'Whispers to plants.', 'Cannot walk past a bookshop. Has never once tried.',
];
export function invented(count) {
  const books = []; for (let i = 0; i < count; i++) {
    const day = new Date(Date.now() - (count - 1 - i) * 3 * 86400000), book = { id: `test-${i}`, note: LINES[Math.floor(noise(i, 1, 70) * LINES.length)], title: noise(i, 2, 70) > 0.8 ? `Invented book ${i + 1}` : '', type: TYPES[Math.floor(noise(i, 3, 70) * 4)].id, date: localDate(day), at: day.getTime(), look: 0 };
    let turn = 0; book.look = pickLook(book, books.slice(-1), () => noise(i, ++turn, 71)); books.push(book);
  }
  return books;
}

// Invented dates for the calendar, chosen so that today falls in the part of a cycle one wants to see.
export const MOMENTS = [['winter', 'Winter', 2], ['spring', 'Spring', 8], ['summer', 'Summer', 14], ['autumn', 'Autumn', 21], ['late', 'Later', 34], ['gap', 'Long gap', 8], ['none', 'No dates', 0]];
export function inventedPeriods(which, today = localDate()) {
  if (which === 'none') return []; const lengths = which === 'gap' ? [29, 27, 30, 28, 63] : [29, 27, 30, 28, 29, 28], list = []; let start = addDays(today, -MOMENTS.find(([id]) => id === which)[2]);
  for (let i = lengths.length; i >= 0; i--) { list.unshift({ id: `test-period-${i}`, start, end: which === 'winter' && i === lengths.length ? null : addDays(start, 3 + (i % 3)), at: Date.parse(`${start}T12:00:00Z`), answer: null }); start = addDays(start, -(lengths[i - 1] ?? 0)); } return list;
}

// Invented entries for the other rooms. The gift links go nowhere: .example addresses do not exist.
const THINGS = {
  cafe: { foods: ['Dumplings, the crispy ones', 'Lemon tart', 'Toast with far too much butter'], drinks: ['Ginger tea with too much honey', 'Hot chocolate, but only when it rains'], orders: ['Bagel place: sesame, toasted, extra pickles', 'Noodle bar: number 14, medium spicy, no spring onion'], dislikes: ['Raisins hiding in anything'], places: ['The tiny bakery with the blue door', 'A picnic by the lighthouse', 'The noodle bar that only opens on Thursdays'] },
  cards: { colours: ['Moss green', 'The yellow of old taxis'], flowers: ['Sweet peas', 'Any flower that looks slightly untidy'], music: ['Slow piano on Sunday mornings', 'That one song from the roller rink'], scents: ['Fig candles', 'Rain on warm stone'], sizes: ['Ring: 14', 'Shoes: 38, half a size up for boots', 'Jumpers: one size too big, on purpose'], other: ['Window seat, always'] },
  gifts: { gifts: [['A tiny brass telescope', 6, 'https://telescopes.example/tiny', null], ['Pottery lessons for two', 19, null, null], ['The illustrated atlas of clouds', 40, 'https://bookshop.example/clouds', null], ['A yellow umbrella', 75, null, 52]] },
  nook: { stressed: ['A walk without phones', 'Tea first, questions later'], sick: ['Ginger soup and the soft blanket', 'Old detective films, volume low'], period: ['Hot-water bottle, already filled', 'Dark chocolate in the top drawer'] },
};
export function inventedThings(today = localDate()) {
  let n = 0; return Object.entries(THINGS).flatMap(([place, kinds]) => Object.entries(kinds).flatMap(([kind, list]) => list.map((entry) => { const [text, ago = null, link = null, given = null] = [entry].flat(); n++; return { id: `test-thing-${n}`, place, kind, text, at: n, date: ago === null ? null : addDays(today, -ago), link, given: given === null ? null : addDays(today, -given) }; }))); }
