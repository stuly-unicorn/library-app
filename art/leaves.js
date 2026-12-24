// The papers of the four places: menu cards, folded notes, and the larger sheets that hold a list.
import { noise } from './pixel.js';
import { M } from './colors.js';
import { Scene, TOP, clamp, smooth } from './scene.js';
import { croissant, hotCup } from './cafe.js';

const alone = (w, h) => { const sc = new Scene(w, h, 1); sc.id = sc.last = 1; return sc; }, lit = () => 4;
export const CARD = [104, 148];
const plain = (x, y, seed) => 3.3 + (smooth(x / 24, y / 20, seed) - 0.5) * 0.7;

// ---- small pictures on the cards, all about 56 points large, with (x, y) at the middle of the ground they stand on
const PICTURE = {
  foods: (sc, x, y) => croissant(sc, x, y - 6, 1.35),
  drinks: (sc, x, y) => { hotCup(sc, x - 6, y - 2, true); },
  orders: (sc, x, y) => { // a brass bell on a counter
    sc.thing(() => { sc.rect(x - 27, y - 7, 54, 7, M.walnut, (px, py) => (py < y - 5.4 ? 2 : 0.4)); sc.paint(x - 24, y - 32, x + 24, y - 7, M.brass, (px, py) => { const d = Math.hypot((px - x) / 23, (py - y + 7) / 24); return d > 1 ? null : 2 - (px - x + 6) * 0.075 - (py - y + 20) * 0.05 - (py > y - 10 ? 1.2 : 0); }); sc.rect(x - 1.6, y - 37, 3.4, 6, M.brass, 1); sc.ball(x, y - 38, 5, 3.6, M.brass, { v: 1.8, amp: 2.4 }); }); sc.stroke([[x - 14, y - 13], [x - 11, y - 22], [x - 5, y - 27]], 1.4, M.brass, 5);
  },
  dislikes: (sc, x, y) => { // a plate with one lonely olive pushed to the side
    sc.thing(() => sc.paint(x - 29, y - 40, x + 29, y + 1, M.ice, (px, py) => { const d = Math.hypot((px - x) / 28, (py - y + 20) / 19.4); return d > 1 ? null : d > 0.93 ? 1.6 - (py - y + 20) * 0.05 : d > 0.68 ? 0.4 - (py - y + 20) * 0.02 : d > 0.63 ? -1.2 : 0; })); sc.thing(() => sc.ball(x + 11, y - 24, 5.4, 4.8, M.leaf, { v: 1.4, amp: 2.4 })); sc.dot(x + 14, y - 25, M.wine, 2.6); sc.dot(x + 15, y - 25, M.wine, 2.6);
    sc.thing(() => { sc.stroke([[x - 16, y - 30], [x - 2, y - 13]], 1.4, M.brass, 1.6); for (const k of [-3, 0, 3]) sc.stroke([[x - 16 + k * 0.8, y - 30 - k * 0.7], [x - 20 + k * 0.8, y - 36 - k * 0.7]], 0.8, M.brass, 1.6); }, -1.6);
  },
  places: (sc, x, y) => { // a small shop with a striped awning
    sc.thing(() => { sc.rect(x - 24, y - 40, 48, 40, M.clay, (px, py) => 1 + (Math.floor((py - y) / 4) & 1 ? 0.3 : -0.2) - (px - x) * 0.012); }); sc.rect(x - 19, y - 23, 20, 15, M.brass, (px, py) => (Math.min(px - x + 19, x + 1 - px, py - y + 23, y - 8 - py) < 1.4 ? [M.wood, -0.6] : 4 - (py - y + 20) * 0.1)); sc.rect(x + 6, y - 25, 13, 25, M.navy, (px, py) => (px < x + 7.4 || px > x + 17.6 || py < y - 23.6 ? -1.4 : py < y - 14 ? [M.brass, 3.4] : 0.8)); sc.dot(x + 16, y - 11, M.brass, 5);
    sc.thing(() => sc.paint(x - 28, y - 42, x + 28, y - 24, M.wine, (px, py) => { const t = (py - y + 42) / 14, half = 24 + 4 * t, stripe = Math.floor((px - x + 56) / 7) & 1, end = y - 29 + 3 * Math.sin((((px - x + 56) % 7) / 7) * Math.PI); return Math.abs(px - x) > half || py > end ? null : [stripe ? M.cream : M.wine, 2 - t * 0.8 + (t < 0.1 ? 1 : 0)]; }));
  },
  stressed: (sc, x, y) => { // a ball of wool with a loose end
    sc.thing(() => sc.paint(x - 22, y - 44, x + 22, y, M.wine, (px, py) => { const u = (px - x) / 21, v = (py - y + 22) / 21, d = Math.hypot(u, v); if (d > 1) return null; const k = d < 0.5 && v < 0.1 ? u * 0.9 + v : u < v * 0.5 ? u * 1.2 - v * 0.9 : -u * 0.5 - v * 1.3; return 1.8 - u * 0.9 - v * 1.1 + (Math.abs(((k * 9) % 1 + 1) % 1 - 0.5) < 0.17 ? -1.5 : 0.3); })); sc.thing(() => sc.stroke([[x + 15, y - 7], [x + 24, y - 2], [x + 30, y - 7], [x + 25, y - 13], [x + 33, y - 17]], 1.3, M.wine, 2.4)); sc.thing(() => { sc.stroke([[x - 18, y - 50], [x + 10, y - 12]], 1.4, M.wood, (d) => 2.4 - d); sc.ball(x - 19, y - 51, 3, 3, M.mustard, { v: 2 }); });
  },
  sick: (sc, x, y) => { // a bowl of soup
    sc.thing(() => sc.paint(x - 28, y - 25, x + 28, y, M.navy, (px, py) => { const t = (py - y + 25) / 25, half = 27 * Math.sqrt(clamp(1 - (t * 0.92) ** 2.2)), u = (px - x) / half; return Math.abs(u) > 1 ? null : t > 0.93 ? -0.8 : Math.abs(t - 0.34) < 0.06 ? [M.cream, 2.6 - Math.abs(u + 0.3)] : 2 - Math.abs(u + 0.4) * 1.8; })); sc.thing(() => sc.paint(x - 28, y - 33, x + 28, y - 17, M.navy, (px, py) => { const d = Math.hypot((px - x) / 27, (py - y + 25) / 7); return d > 1 ? null : d > 0.88 ? (py > y - 25 ? 3 : 1.4) : [M.mustard, 2 - (py - y + 25) * 0.06]; }));
    for (const [i, j, m] of [[-12, -26, M.wine], [-3, -23, M.leaf], [8, -27, M.wine], [15, -24, M.leaf], [1, -28, M.cream]]) sc.ball(x + i, y + j, 3, 1.8, m, { v: 2.2 }); for (const k of [-9, 1, 11]) sc.path(Array.from({ length: 8 }, (_, i) => [x + k + Math.sin(i * 0.8 + k) * 2, y - 36 - i * 1.7]), M.clay, 1.6);
  },
  period: (sc, x, y) => { // a hot-water bottle in a knitted cover
    sc.thing(() => { sc.rect(x - 6, y - 50, 12, 8, M.clay, (px, py) => (py < y - 48 ? 2 : 0.8)); sc.rect(x - 9, y - 52, 18, 4, M.clay, 2); }); sc.thing(() => sc.paint(x - 20, y - 44, x + 20, y, M.mustard, (px, py) => { const dx = Math.max(0, Math.abs(px - x) - 11), top = y - 34 + (Math.abs(px - x) < 7 ? -10 : 0), dy = py < y - 34 ? (Math.abs(px - x) < 7 ? 0 : y - 34 - py) : Math.max(0, py - y + 8); if (Math.hypot(dx, dy) > 8 || py < top - 8) return null; const row = Math.floor((py - y) / 3); return 1.8 - (px - x + 5) * 0.05 + (Math.floor((px + (row & 1) * 1.5) / 1.5) & 1 ? 0.3 : -0.5) + (py < y - 34 && py > y - 37 && Math.abs(px - x) < 9 ? 1.4 : 0); }));
    sc.thing(() => sc.paint(x - 9, y - 25, x + 9, y - 8, M.cream, (px, py) => { const u = Math.abs(px - x) / 8, v = -(py - y + 16) / 8; return u * u + (v - 0.75 * Math.sqrt(u) + 0.1) ** 2 < 0.62 || (u < 0.5 && Math.abs(v) < 0.3) ? 3.2 : null; }), -1);
  },
};

// ---- cards ----------------------------------------------------------------------------

export function menuCard(kind, n) {
  const [w, h] = CARD, sc = alone(w, h); sc.rect(0, 4, w, h - 4, M.cream, (x, y) => { const e = Math.min(x, w - x, y - 4, h - y); return e < 1 ? -1.6 : (e > 5 && e < 6) || (e > 7.6 && e < 9.4) ? [M.wine, 1] : plain(x, y, 491 + n); }, TOP);
  for (const [x, y] of [[8, 12], [w - 8, 12], [8, h - 8], [w - 8, h - 8]]) sc.paint(x - 5, y - 5, x + 5, y + 5, M.wine, (px, py) => { const d = Math.abs(px - x) + Math.abs(py - y); return d < 4 ? (d < 2 ? [M.mustard, 2.4] : 1) : null; });
  sc.shade(20, 76, w - 18, 90, (x, y) => (Math.hypot((x - w / 2) / 30, (y - 82) / 5) < 1 ? -0.9 : 0)); PICTURE[kind](sc, w / 2, 82); clip(sc, w / 2); return sc.develop(lit, { bare: true });
}
const clip = (sc, x) => { sc.thing(() => sc.rect(x - 9, 0, 18, 11, M.brass, (px, y) => (y < 1.4 ? 2.6 : y > 8 ? -0.4 : 1.2) - Math.abs(px - x + 3) * 0.06)); sc.dot(x, 5, M.iron, -1); };
export function cardBack() {
  const [w, h] = CARD, sc = alone(w, h); sc.rect(0, 4, w, h - 4, M.navy, (x, y) => { const e = Math.min(x, w - x, y - 4, h - y); if (e < 1) return -2.4; if (e < 5) return [M.cream, 1.8]; if (e < 6.4) return -1; if (e > 9 && e < 10) return [M.mustard, 1.4]; const u = Math.abs(((x - w / 2 + 160) % 16) - 8) / 8 + Math.abs(((y - h / 2 + 200) % 20) - 10) / 10; return Math.abs(u - 1) < 0.13 ? [M.mustard, 0.6] : u < 0.3 ? [M.mustard, 1.4] : 0.7; }, TOP);
  sc.thing(() => sc.ball(w / 2, h / 2 + 2, 21, 21, M.cream, { v: 0.6, amp: 0.8 })); sc.path([[w / 2 - 10, 70], [w / 2 - 8, 82], [w / 2 - 4, 86], [w / 2 + 4, 86], [w / 2 + 8, 82], [w / 2 + 10, 70], [w / 2 - 10, 70]], M.navy, 0); sc.path([[w / 2 + 10, 73], [w / 2 + 14, 74], [w / 2 + 13, 79], [w / 2 + 9, 80]], M.navy, 0); clip(sc, w / 2); return sc.develop(lit, { bare: true });
}
export function noteCard(kind, n) { // a folded letter, held by a strip of tape
  const [w, h] = CARD, sc = alone(w, h), tilt = [-3, 2, -2][n % 3], TAPE = [M.mustard, M.glaze, M.wine][n % 3];
  sc.rect(2, 8, w - 4, h - 8, M.cream, (x, y) => { const e = Math.min(x - 2, w - 2 - x, y - 8, h - y); if (x > w - 16 && y > h - 14 && x - w + 16 + (y - h + 14) > 14) return null; return (e < 1 ? -1.2 : plain(x, y, 495 + n)) - (Math.abs(y - 102) < 0.8 ? 1.2 : y > 102 && y < 106 ? 0.5 : 0); }, TOP);
  sc.poly([[w - 16, h], [w - 2, h - 14], [w - 16, h - 14]], M.cream, 0.4, TOP); sc.shade(20, 84, w - 18, 98, (x, y) => (Math.hypot((x - w / 2) / 28, (y - 90) / 5) < 1 ? -0.9 : 0)); PICTURE[kind](sc, w / 2 - 1, 90); sc.poly([[w / 2 - 22, 3 + tilt], [w / 2 + 22, 3 - tilt], [w / 2 + 21, 16 - tilt], [w / 2 - 21, 16 + tilt]], TAPE, (x) => 2 + (Math.floor(x) % 5 === 0 ? 0.6 : 0), TOP); return sc.develop(lit, { bare: true });
}

// ---- sheets for lists --------------------------------------------------------------------

export function sheet(place, w, h) {
  const sc = alone(w, h), paper = (x, y, more = 0) => 3.7 + (smooth(x / 60, y / 46, 497) - 0.5) * 0.5 + (noise(Math.floor(x) >> 2, Math.floor(y), 498) > 0.985 ? -0.4 : 0) + more;
  if (place === 'cafe') sc.rect(0, 0, w, h, M.cream, (x, y) => { const e = Math.min(x, w - x, y, h - y); return e < 1 ? -1.6 : (e > 6 && e < 7) || (e > 9 && e < 11) ? [M.wine, 1] : paper(x, y); }, TOP);
  else if (place === 'cards') sc.rect(0, 0, w, h, M.cream, (x, y) => { const dx = Math.max(0, 9 - x, x - w + 9), dy = Math.max(0, 9 - y); if (Math.hypot(dx, dy) > 9) return null; const e = Math.min(x, w - x, y); return e < 1 ? -1.2 : Math.abs(y - 62.5) < 1 ? [M.wine, 1.6] : Math.abs(x - 13.5) < 0.6 ? [M.wine, 2.6] : paper(x, y); }, TOP);
  else if (place === 'gifts') sc.rect(0, 0, w, h, M.mustard, (x, y) => { const cut = Math.max(0, 26 - Math.min(x, w - x)); if (y < cut) return null; const e = Math.min(x, w - x, y - cut, h - y), hole = Math.hypot(x - w / 2, y - 15); if (hole < 5) return null; return hole < 8 ? [M.brass, 2.4 - (y - 15) * 0.1] : e < 1 ? [M.clay, -0.8] : e > 5 && e < 6.4 && Math.floor((x + y) / 5) & 1 ? [M.wine, 1.4] : [M.cream, paper(x, y, -0.4)]; }, TOP);
  else sc.rect(0, 0, w, h, M.cream, (x, y) => { const e = Math.min(x, w - x, y, h - y), fold = Math.min(Math.abs(y - h / 3), Math.abs(y - (h * 2) / 3)); return e < 1 ? -1 : paper(x, y) - (fold < 0.7 ? 0.8 : fold < 3 ? 0.2 : 0); }, TOP);
  return sc.develop(lit, { bare: true });
}
