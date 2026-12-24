// One book, seen from its spine. Everything about it comes from its number, so it always looks the same.
import { noise } from './pixel.js';
import { M, FAMILY } from './colors.js';
import { THING } from './scene.js';

export const LOOKS = ['bands', 'label', 'gilded', 'cloth', 'twin', 'plain'];

// Small gold stamps, one for each kind of note.
export const STAMP = {
  cute: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  funny: ['..#..', '.###.', '#####', '.###.', '..#..'],
  said: ['.....', '.#.#.', '.#.#.', '#.#..', '.....'],
  other: ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'],
};

// Works out the size and finish of a book. `size` is 0 to 1: how long the note is.
export function plan({ id, type, size }) {
  const r = (k) => noise(id * 7 + 3, k * 13 + 1, 5), family = FAMILY[type];
  return {
    type, id, w: Math.round(10 + size * 9), h: Math.round(52 + r(1) * 32), color: family[Math.floor(r(2) * family.length)], second: FAMILY[['cute', 'funny', 'said', 'other'][Math.floor(r(3) * 4)]][Math.floor(r(4) * 4)],
    look: LOOKS[Math.floor(r(5) * LOOKS.length)], bands: 2 + Math.floor(r(6) * 3), ribbon: r(7) > 0.55, worn: r(8), pale: r(9) > 0.8,
  };
}

// The spine as a texture. x and y are art pixels from its top left corner, w and h its size in art pixels.
function spine(b, x, y, w, h, s) {
  const u = (x + 0.5) / w, gold = (v = 2.4) => [M.brass, v - Math.abs(u - 0.4) * 2.2], px = (n) => Math.max(1, Math.round(n * s));
  // Rounded back: light near the left third, falling away to both edges.
  let v = 1.2 - Math.abs(u - 0.36) * 4.2; if (x === 0) v -= 0.5; if (x === w - 1) v -= 0.9;
  if (y === 0) v += 1; if (y === 1) v += 0.2; if (y >= h - 2) v -= 0.8; // cap and tail
  const wear = b.look !== 'cloth' && noise(x, y, b.id) > 0.978 - b.worn * 0.02 ? 0.8 : 0, gap = Math.round(3 * s), mid = Math.abs(x - (w - 1) / 2), inner = x > 0 && x < w - 1;
  const fat = s >= 2 ? 2 : 1, at = (f) => Math.round(h * f), row = (f, n = fat) => y >= at(f) && y < at(f) + n; // lines get thicker up close
  const stamp = (f) => { const p = STAMP[b.type], i = Math.floor((x - (w - 5 * fat) / 2) / fat), j = Math.floor((y - at(f)) / fat); return w >= 9 && j >= 0 && j < 5 && p[j][i] === '#'; };
  const ridge = (f) => { const j = Math.floor((y - at(f)) / fat); return j === 0 ? 1.4 : j === 1 ? 0.7 : j === 2 ? -1.7 : 0; };

  switch (b.look) {
    case 'bands': { // raised cords under leather, each with a gold line
      for (let k = 0; k <= b.bands; k++) { const f = 0.13 + (k * 0.72) / b.bands; if (inner && (row(f - 0.025) || Math.floor((y - at(f)) / fat) === 4)) return gold(1.7); v += ridge(f); }
      if (stamp(0.13 + (0.72 / b.bands) * 0.5 - 0.03)) return gold(); break;
    }
    case 'label': { // a leather title patch with tooled lines
      if (row(0.14, at(0.27))) {
        const j = y - at(0.14), n = at(0.27); if (inner && (j === 0 || j === n - 1)) return gold(2.2);
        if (inner && j > 2 && j < n - 3 && j % gap < fat && mid < w / 2 - 2 && noise(Math.floor(x / fat / 2), Math.floor(j / fat), b.id + 9) > 0.22) return gold(2.4);
        return [b.second, v - 0.7];
      }
      if (inner && (row(0.09) || row(0.88) || row(0.92))) return gold(1.6);
      if (stamp(0.66)) return gold(); break;
    }
    case 'gilded': { // gold frame running down the spine
      const a = at(0.08), z = at(0.91), e = w > 11 ? 2 : 1;
      if ((y === a || y === z) && x >= e && x < w - e) return gold(2.3);
      if ((x === e || x === w - 1 - e) && y > a && y < z) return gold(1.5);
      if (stamp(0.2) || stamp(0.74)) return gold();
      if (y > at(0.38) && y < at(0.64) && mid < 1 && (y & 3) !== 0) return gold(2.1); break;
    }
    case 'cloth': { // woven cloth with a pale paper label
      v = v * 0.85 + (y & 1 ? 0.14 : -0.14);
      if (row(0.12, at(0.2)) && inner) { const j = y - at(0.12); return j > 2 && j < at(0.2) - 2 && j % gap === 1 && mid < w / 2 - 2 && noise(x >> 1, j, b.id + 4) > 0.25 ? [M.cream, -1.4] : [M.cream, v + 0.1]; }
      if (row(0.84, 2)) return [b.second, v - 0.4]; break;
    }
    case 'twin': { // two colours of leather
      if (y > at(0.76) || y < at(0.16)) { if (y === at(0.76) + 1 || y === at(0.16) - 1) return gold(2); return [b.second, v - 0.6]; }
      if (stamp(0.42)) return gold(); if (inner && (row(0.36) || row(0.56))) return gold(1.7); break;
    }
    default: { // quiet, with a title running down
      if (inner && (row(0.07) || row(0.1) || row(0.92))) return gold(1.5);
      if (w >= 9 && y > at(0.2) && y < at(0.62) && mid < 1.6 && noise(x, y >> 1, b.id + 2) > 0.38) return gold(1.9);
    }
  }
  return [b.color, v + wear];
}

// Stands a book on a shelf. (x, base) is its bottom left corner in points. `lean` tips its top to the left.
export function drawBook(sc, book, x, base, lean = 0) {
  const b = book.w ? book : plan(book), s = sc.s, W = Math.round(b.w * s), H = Math.round(b.h * s), sin = Math.sin(lean), cos = Math.cos(lean);
  sc.thing(() => {
    if (!lean) {
      const x0 = Math.round(x * s), y0 = Math.round(base * s) - H;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!(j === 0 && (i === 0 || i === W - 1))) { const [m, v] = spine(b, i, j, W, H, s); sc.at(x0 + i, y0 + j, m, v, THING); }
    } else sc.box(x - b.h * sin - 2, base - b.h - b.w * sin - 2, x + b.w * cos + 2, base, (px, py, index, ix, iy) => {
      // Tips around the bottom left corner, which stays on the shelf.
      const dx = px - x, dy = py - base, i = Math.floor((dx * cos - dy * sin) * s), j = Math.floor((b.h + dx * sin + dy * cos) * s);
      if (i >= 0 && j >= 0 && i < W && j < H) { const [m, v] = spine(b, i, j, W, H, s); sc.at(ix, iy, m, v, THING); }
    });
  }, -2.4);
  return b;
}

// A ribbon bookmark hanging out of the bottom of a book, over the edge of the shelf.
export function ribbon(sc, x, y, length, mat) {
  const n = Math.round(length * sc.s), x0 = Math.floor(x * sc.s), y0 = Math.floor(y * sc.s);
  for (let j = 0; j < n; j++) { const sway = Math.round(Math.sin(j / (5 * sc.s)) * 0.7); sc.at(x0 + sway, y0 + j, mat, 1.8, THING); if (j < n - 1) sc.at(x0 + 1 + sway, y0 + j, mat, 0.4, THING); }
}
