// Draws the app icon from the library's own art: three books on a lit shelf, with clear space all around so the
// rounded corners of a phone icon never cut into them. Run: npm run icons
import { Scene, WALL, clamp, smooth } from '../art/scene.js';
import { M } from '../art/colors.js';
import { drawBook, plan } from '../art/books.js';
import { Canvas } from '../art/pixel.js';
import { savePng } from '../samples/png.js';

const S = 64, base = 47, sc = new Scene(S, S, 1);
sc.rect(0, 0, S, S, M.walnut, (x, y) => ((x + 5) % 13 < 1 ? -2 : -0.4) + (smooth(x / 2.2, y / 30, 36) - 0.5) * 0.9, WALL);
const books = [[{ id: 45, type: 'cute', size: 0.4 }, 38, 13], [{ id: 23, type: 'funny', size: 0.4 }, 32, 26.5], [{ id: 87, type: 'said', size: 0.35 }, 33, 0]].map(([b, h, x]) => ({ b: { ...plan(b), h, w: 13, look: b.type === 'said' ? 'gilded' : b.type === 'cute' ? 'bands' : 'label' }, x }));
for (const { b, x } of books.slice(0, 2)) { sc.shade(x - 2, base - b.h - 2, x + 14, base, () => -1, WALL); drawBook(sc, b, x, base); }
drawBook(sc, books[2].b, 26.5 + 13 + 33 * Math.sin(0.2) * 0.95, base, 0.2);
sc.rect(0, base, S, 7, M.wood, (x, y) => { const j = y - base; return (j < 1 ? 3.2 : j < 2 ? 1.6 : j < 5 ? 0.8 : -1.2) + (smooth(x / 26, y / 1.7, 37) - 0.5); }); sc.rect(0, base + 7, S, S, M.walnut, (x, y) => -1.6 - (y - base - 7) * 0.1);
const icon = sc.develop((x, y) => 2.6 + 3 * clamp(1 - Math.hypot((x - 34) / 36, (y - 34) / 34)) ** 0.9);
for (const [size, art, px] of [[180, 60, 3], [192, 64, 3], [512, 64, 8]]) {
  const c = new Canvas(art, art), cut = (S - art) / 2; for (let y = 0; y < art; y++) for (let x = 0; x < art; x++) c.data[y * art + x] = icon.get(cut + x, cut + y);
  savePng(new URL(`../icons/icon-${size}.png`, import.meta.url).pathname, c, px);
}
