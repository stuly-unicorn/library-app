// The rooms of the library, and where every book stands in them.
// Heights are measured in the first room: 0 is the top of its picture, and everything built above it is below zero.
import { plan } from './books.js';

const CASE = { x: 236, w: 176, foot: 652 };
export const LEFT = 256, ROOM = 138; // where the first book of the bookcase stands, and how much space a shelf has
export const BAY = 78, UPSTAIRS = 0.53; // upstairs is far away: its shelves hold as much, but are drawn about half as large
export const bays = Array.from({ length: 5 }, (_, i) => 28 + i * BAY); // left edge of each bay

const shelf = (y) => ({ x: LEFT, y, k: 1 }), upper = (y) => bays.map((x) => ({ x, y, k: UPSTAIRS }));
// `slots` are the shelves, in the order they fill. `high` is how far the picture reaches up, `rest` how much of that is seen
// from the desk; the rest is seen by looking up.
export const ROOMS = [
  { ...CASE, top: 204, bay: [250, 218, 148], shelves: [392], rows: 6, window: 150, ceil: 108, high: 0, rest: 0, slots: [shelf(392)], holds: 9 },
  { ...CASE, top: 126, bay: [250, 140, 148], shelves: [294, 392, 490], rows: 3, window: 150, ceil: 108, high: 0, rest: 0, slots: [294, 392, 490].map(shelf), holds: 24, rug: true, ladder: 226 },
  { ...CASE, top: 190, bay: [250, 203, 148], flat: true, shelves: [294, 392, 490], rows: 3, window: 218, ceil: 4, high: 84, rest: 84, slots: [...[294, 392, 490].map(shelf), ...upper(95)], few: 4, holds: 49, rug: true, ladder: 104, balcony: 'wood' },
  { ...CASE, top: 190, bay: [250, 203, 148], flat: true, shelves: [294, 392, 490], rows: 3, window: 218, high: 400, rest: 84, slots: [...[294, 392, 490].map(shelf), ...upper(95), ...upper(146)], few: 4, holds: 99, rug: true, ladder: 104, balcony: 'iron', dome: true },
  { ...CASE, top: 190, bay: [250, 203, 148], hall: true, shelves: [490], rows: 3, window: 218, high: 400, rest: 84, slots: [shelf(490), ...upper(146), ...upper(95)], few: 6, many: 10, holds: Infinity, rug: true, balcony: 'iron', dome: true, grand: true },
];
export const roomAt = (stage) => ROOMS[Math.min(stage, ROOMS.length - 1)];

// Splits books over shelves, in order. Each shelf is filled before the next one starts.
// If they would not fit, every shelf takes the same number and the thickest books are pressed a little thinner.
export function fill(plans, shelves) {
  const rows = []; let row = [], used = 0;
  for (const b of plans) { if (row.length && used + b.w > ROOM) { rows.push(row); row = []; used = 0; } row.push(b); used += b.w; }
  if (row.length) rows.push(row);
  return rows.length <= shelves ? rows : groups(plans, Math.ceil(plans.length / shelves));
}
const groups = (plans, each) => { const out = []; for (let i = 0; i < plans.length; i += each) out.push(press(plans.slice(i, i + each))); return out; };
function press(row, room = ROOM, least = 6) {
  const out = row.map((b) => ({ ...b })); let over = out.reduce((n, b) => n + b.w, 0) - room;
  while (over > 0) { const b = out.reduce((a, c) => (c.w > a.w ? c : a)); if (b.w <= least) break; b.w--; over--; }
  return out;
}

// All the books, split into shelves, oldest first. Larger rooms spread them, so that no shelf stands empty: every shelf
// takes the same number, and that number goes up only a few times while the room fills.
export function rowsOf(books, room) {
  const plans = books.map(plan), n = room.slots.length; if (!plans.length) return [];
  return room.few ? groups(plans, Math.min(room.many ?? Infinity, Math.max(room.few, Math.ceil(plans.length / n)))) : fill(plans, n);
}

// Which shelf of books stands in each place. The grand hall never fills up: there, a new shelf takes the place of the
// oldest one, which moves to the aisles further back. All the others stay where they are.
export function shown(rows, room) {
  const n = room.slots.length, out = Array(n).fill(-1); for (let r = Math.max(0, rows.length - n); r < rows.length; r++) out[r % n] = r; return out;
}

// Places the books: for each shelf its height, the books with their left edge and lean, and the space left over.
// `row` says which shelf of books it is, and `first` the number of its first book.
export function arrange(books, room) {
  const rows = rowsOf(books, room), start = []; rows.reduce((n, r, i) => { start[i] = n; return n + r.length; }, 0);
  return shown(rows, room).map((r, i) => {
    const { x: left, y, k } = room.slots[i], wide = Math.floor(ROOM * k), row = k === 1 ? rows[r] ?? [] : press((rows[r] ?? []).map((b) => ({ ...b, w: Math.max(4, Math.round(b.w * k)), h: Math.round(b.h * k) })), wide, 3);
    const free = wide - row.reduce((n, b) => n + b.w, 0); let x = left;
    const items = row.map((b, j) => {
      const lean = j === row.length - 1 && j > 0 && free > 5 * k ? (free > 12 * k ? 0.2 : Math.asin(free / b.h)) : 0, item = { b, x: x + b.h * Math.sin(lean) * 0.93, foot: x, lean };
      x += b.w; return item;
    });
    return { left, y, k, row: r, first: start[r] ?? 0, items, free: free - (items.length > 1 ? 12 * k : 0), end: left + wide };
  });
}
