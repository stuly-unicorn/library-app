// The library from close by: one shelf large enough to tap each book, a single book, and an open book to read and write in.
import { noise } from './pixel.js';
import { M } from './colors.js';
import { Scene, WALL, TOP, THING, clamp, ease, smooth } from './scene.js';
import { drawBook, ribbon, STAMP } from './books.js';
import { ornament } from './extras.js';

export const NEAR = 2.5, DOT = 2; // up close, a book is drawn 2.5 times finer and every art pixel is 2 points: 5 times larger in all
const PAD = 9;
const grainX = (x, y, seed, long = 26, thin = 1.7) => (smooth(x / long, y / thin, seed) - 0.5) * 1.5, grainY = (x, y, seed) => (smooth(x / 2.2, y / 34, seed) - 0.5) * 0.9;

// Where each book of one shelf stands up close. wide and tall are the size of the screen in points.
export function closeShelf(row, wide, tall) {
  const h = tall / (NEAR * DOT), base = Math.round(h - Math.max(44, h * 0.3)); let x = PAD;
  const used = row.reduce((n, b) => n + b.w, 0), w = Math.max(wide / (NEAR * DOT), used + PAD * 2 + 8), free = w - used - PAD * 2 - 4;
  const items = row.map((b, i) => { const lean = i && i === row.length - 1 && free > 13 ? 0.2 : 0, item = { b, x: x + b.h * Math.sin(lean) * 0.93, foot: x, lean }; x += b.w; return item; });
  // The box around each book, in points on the screen, for tapping.
  const boxes = items.map(({ b, foot, lean }) => ({ x: foot * NEAR * DOT, y: (base - b.h) * NEAR * DOT, w: (b.w + b.h * Math.sin(lean)) * NEAR * DOT, h: b.h * NEAR * DOT }));
  return { w, h, base, items, boxes, free };
}

export function drawCloseShelf({ w, h, base, items, free }, n) {
  const sc = new Scene(w, h, NEAR), foot = base + 11;
  sc.rect(0, 0, w, base, M.walnut, (x, y) => { const b = (x + 4) % 18.5; return (b < 0.6 ? -1.8 : b < 1.1 ? 0.5 : -0.3) + grainY(x, y, 36) - 1.4 * clamp(1 - x / 12) - 1.6 * clamp(1 - (y - 8) / 34); }, WALL);
  sc.rect(0, 0, w, 6, M.wood, (x, y) => (y > 4.6 ? -1.4 : y < 1 ? 1.3 : 0.2) + grainX(x, y, 37) * 0.6); // the shelf above
  sc.rect(0, 0, 4, base, M.wood, (x, y) => (x < 0.6 ? -1.4 : x < 1.4 ? 1.6 : x > 3.4 ? -1.2 : 0.3) + grainY(x * 2, y, 33) * 0.8, WALL); sc.shade(4, 6, 12, base, (x) => -1.1 * (1 - (x - 4) / 8), WALL);
  for (const { b, foot: x } of items) sc.shade(x - 3, base - b.h - 2, x + b.w, base, () => -0.7, WALL);
  if (free > 40) ornament(sc, n, w - 20, base, false);
  for (const { b, x, lean } of items) drawBook(sc, b, x, base, lean);
  sc.rect(0, base, w, 11, M.wood, (x, y) => { const j = y - base; return (j < 0.8 ? 3 : j < 2.4 ? 1.5 : j < 7 ? 0.8 : j < 8.4 ? -0.5 : -1.5) + grainX(x, y, 37) * 0.8; });
  for (const { b, x } of items) sc.shade(x, base, x + b.w, base + 1.6, () => -1.2);
  sc.rect(0, foot, w, h - foot, M.wood, (x, y) => -0.9 + grainX(x, y, 38, 30, 2) * 0.9, WALL); // plain dark wood below, where the buttons are
  sc.shade(0, foot, w, h, (x, y) => -1.8 * clamp(1 - (y - foot) / 9) - 1.5 * ease((y - foot - 6) / 26));
  for (const { b, x, lean } of items) if (b.ribbon && !lean) ribbon(sc, x + b.w * 0.5, base, 14 + (b.id % 5) * 2, b.type === 'cute' ? M.mustard : M.wine);
  return sc.develop((x, y) => 3 + 1.35 * clamp(1 - Math.hypot((((x + 30) % 118) - 59) / 100, (y - base + 34) / 74)));
}

// One closed book on its own, see-through around it. `scale` is art pixels per point.
export function loneBook(b, scale = 1) {
  const sc = new Scene(b.w + 4, b.h + 4, scale); drawBook(sc, b, 2, b.h + 2); return sc.develop(() => 3.7, { bare: true });
}

const seeThrough = (c) => { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (Math.min(x + 0.5, c.w - x - 0.5) + Math.min(y + 0.5, c.h - y - 0.5) < 3) c.data[y * c.w + x] = -1; return c; }; // clipped corners

// The page of an open book, w x h art pixels, in a cover of its own colour. The fold is on the left.
export function openPage(w, h, color) {
  const sc = new Scene(w, h, 1), corner = (x, y, n) => Math.min(x, w - x) + Math.min(y, h - y) < n;
  sc.rect(0, 0, w, h, color, (x, y) => { if (corner(x, y, 3)) return null; const e = Math.min(x, y, w - x, h - y); return (e < 1 ? (x < 1 || y < 1 ? 1.4 : -1.6) : e < 2 ? 0.6 : 0) + (noise(Math.floor(x), Math.floor(y), 111) > 0.86 ? -0.5 : 0); });
  for (const [cx, cy, i, j] of [[w, 0, -1, 1], [w, h, -1, -1]]) sc.paint(w - 14, 0, w, h, M.brass, (x, y) => { const a = (x - cx) * i, b = (y - cy) * j; return a > 0 && b > 0 && a + b < 13 && a + b > 3 ? 1.6 - (a + b) * 0.09 + (a + b > 11.8 ? -1.6 : 0) : null; }); // metal corners
  sc.rect(3, 3, w - 7, h - 6, M.cream, (x, y, ix, iy) => { // many pages, one under the other
    const r = w - 4 - x, b = h - 3 - y; if (r < 4) return ix & 1 ? 0.6 : 1.9; if (b < 4) return iy & 1 ? 0.3 : 1.7;
    return 3.95 - 2.8 * clamp(1 - (x - 3) / 9) ** 1.4 - 1.2 * clamp(1 - r / 8) - 0.9 * clamp(1 - b / 10); // plain in the middle, so words are easy to read
  }, TOP);
  sc.rect(3, 3, 1, h - 6, M.cream, -1.6);
  return seeThrough(sc.develop(() => 4));
}

// The front cover, for the moment a book opens or closes.
export function frontCover(w, h, color, type) {
  const sc = new Scene(w, h, 1), art = STAMP[type], k = 5, x0 = Math.round(w / 2 - 2.5 * k), y0 = Math.round(h * 0.4 - 2.5 * k);
  sc.rect(0, 0, w, h, color, (x, y) => {
    if (Math.min(x, w - x) + Math.min(y, h - y) < 3) return null; const l = Math.min(x, w - x), t = Math.min(y, h - y), e = Math.min(l, t);
    if ((e >= 9 && e < 10) || (e >= 12 && e < 14)) return [M.brass, 2 - (x / w) * 1.2]; if (e > 9 && l < 24 && t < 24 && Math.abs(l + t - 36) < 1) return [M.brass, 1.5];
    const i = Math.floor((x - x0) / k), j = Math.floor((y - y0) / k); if (j >= 0 && j < 5 && art[j][i] === '#') return [M.brass, 2.6 - ((x - x0) % k < 1 || (y - y0) % k < 1 ? -0.6 : 0.2)];
    return 0.7 - (x / w) * 0.9 + (x < 7 ? -0.9 : x < 9 ? 0.8 : 0) + (smooth(x / 5, y / 5, 113) - 0.5) * 0.9 + (e < 1 ? 0.9 : 0);
  });
  return seeThrough(sc.develop(() => 3.8));
}
