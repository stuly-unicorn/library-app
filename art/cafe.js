// The café corner: a menu board over a marble counter, a hot cup, an iced long black, and pastries behind glass.
import { noise, hex } from './pixel.js';
import { M, LAMP } from './colors.js';
import { Scene, WALL, TOP, W, clamp, smooth, pick, haze, grainX, grainY } from './scene.js';
import { H, sleepyCat, longBlack, glowFrom } from './places.js';

export const CARDS = [[52, 180], [168, 180], [284, 180], [110, 346], [226, 346]]; // where the five menu cards hang
export const CUP = [214, 598], CAT_AT = [286, 640, 1.22];
const LAMPS = [[122, 126], [318, 126]], SHELF = 594;
export const light = glowFrom([[122, 150, 330, 2.3], [318, 150, 330, 2.3], [220, 640, 260, 1.5], [220, 760, 210, 1.7]], 2.4);

export function cafe() {
  const sc = new Scene(W, H, 1);
  sc.rect(0, 0, W, SHELF, M.wall, (x, y) => 0.4 + (smooth(x / 40, y / 34, 401) - 0.5) * 1.1 + (noise(Math.floor(x), Math.floor(y), 403) > 0.985 ? -0.5 : 0), WALL);
  sc.rect(0, 516, W, SHELF - 516, M.glaze, (x, y) => { // glazed tiles behind the counter
    const row = Math.floor((y - 516) / 15), u = (x + (row & 1 ? 15 : 0)) % 30, v = (y - 516) % 15, c = Math.floor((x + (row & 1 ? 15 : 0)) / 30); if (u < 1 || v < 1) return [M.iron, 0.6];
    return -0.1 + (noise(c, row, 402) - 0.5) * 1.3 + (v < 2.2 ? 1.6 : u < 2.2 ? 0.9 : v > 13.6 || u > 28.6 ? -0.9 : 0) + (Math.abs(u - 6 - v * 0.4) < 1.2 && v > 3 && v < 9 ? 1.3 : 0);
  }, WALL);
  sc.thing(() => sc.rect(-2, 506, W + 4, 11, M.wood, (x, y) => (y < 508 ? 2.2 : y < 513 ? 0.7 : -0.9) + grainX(x, y, 404) * 0.7)); sc.shade(0, 518, W, 530, (x, y) => -1.4 * (1 - (y - 518) / 12), WALL);

  // The menu board: a deep frame around dark boards, with two brass rails to hang cards on.
  sc.shade(30, 150, 418, 524, (x, y) => (x > 38 && y > 158 ? -1.3 : 0), WALL);
  sc.thing(() => sc.rect(32, 146, 376, 360, M.wood, (x, y) => { const l = x - 32, r = 408 - x, t = y - 146, b = 506 - y, e = Math.min(l, r, t, b), flat = e === t || e === b; return (e < 1.4 ? (e === t || e === l ? 2.4 : -0.6) : e < 3.4 ? 1 : e < 4.6 ? -1 : e < 10 ? 0.8 : e < 11.4 ? (e === t || e === l ? -1.4 : 1.8) : -9) + (flat ? grainX(x, y, 405) : grainY(x, y, 406)) * 0.7; }, WALL));
  sc.rect(44, 158, 352, 336, M.walnut, (x, y) => { const b = (x - 44) % 32; return (b < 1 ? -1.7 : b < 2 ? 0.4 : -0.5) + grainY(x, y, 407, 40, 2.2) - 1.5 * clamp(1 - (y - 158) / 16) - 0.9 * clamp(1 - (x - 44) / 9); }, WALL);
  for (const y of [170, 336]) { sc.shade(48, y + 4, 392, y + 9, () => -1.1, WALL); sc.thing(() => { sc.rect(48, y, 344, 3.4, M.brass, (x, yy) => (yy < y + 1.2 ? 2.4 : yy < y + 2.4 ? 1 : -0.7)); for (const x of [47, 393]) sc.ball(x, y + 1.7, 4, 4, M.brass, { v: 1.6, amp: 2.2 }); }); }
  for (const [x, y] of CARDS) sc.shade(x - 1, y - 4, x + 110, y + 153, (px, py) => (px > x + 4 && py > y + 2 ? -1.3 : 0), WALL);
  for (const [cx, side] of [[78, -1], [362, 1]]) { // chalk drawings on either side of the lower cards
    const v = (n) => 3.4 + (noise(n, 1, 408) - 0.5); sc.path([[cx - 13, 396], [cx - 11, 414], [cx - 5, 420], [cx + 5, 420], [cx + 11, 414], [cx + 13, 396], [cx - 13, 396]], M.cream, v(1), WALL); sc.path([[cx + side * 13, 400], [cx + side * 20, 402], [cx + side * 19, 410], [cx + side * 12, 411]], M.cream, v(2), WALL); sc.line(cx - 16, 424, cx + 16, 424, M.cream, v(3), WALL);
    for (const k of [-6, 0, 6]) sc.path(Array.from({ length: 9 }, (_, i) => [cx + k + Math.sin(i * 0.9 + k) * 2, 390 - i * 2]), M.cream, 2.6, WALL); for (let k = 0; k < 5; k++) sc.dot(cx - 12 + k * 6, 440 + (k & 1) * 3, M.cream, 2.8);
  }

  for (const [x, y] of LAMPS) { // two hanging lamps
    sc.rect(x - 0.6, 0, 1.4, y - 40, M.iron, 0.2); sc.thing(() => { sc.rect(x - 4, y - 44, 8, 10, M.brass, (px) => 2 - Math.abs(px - x + 1.4) * 0.7); sc.paint(x - 40, y - 36, x + 40, y + 2, M.glaze, (px, py) => { const t = (py - y + 36) / 38, half = 6 + 33 * t ** 1.35, u = (px - x) / half; return Math.abs(u) > 1 ? null : 1.9 - Math.abs(u + 0.4) * 2.3 + (t > 0.93 ? 1.2 : 0) - (t < 0.12 ? 0.8 : 0); }); });
    sc.shine(x - 38, y - 4, x + 38, y + 8, (px, py, ix, iy) => { const d = Math.hypot((px - x) / 37, (py - y - 1) / 6); return d > 1 ? null : pick(LAMP, 8.4 - d * 4, ix, iy); });
  }

  // The counter: a marble top, then panels with a glass case of pastries.
  sc.rect(0, SHELF, W, 62, M.ice, (x, y, ix, iy) => { const t = (y - SHELF) / 62, vein = Math.abs(smooth(x / 46 + y / 60, y / 20 - x / 90, 409) - 0.5); return 0.3 + t * 0.7 + (smooth(x / 60, y / 14, 410) - 0.5) * 0.9 - (vein < 0.013 ? 1.5 : vein < 0.03 ? 0.6 : 0) - 1.3 * clamp(1 - (y - SHELF) / 7); }, TOP);
  sc.thing(() => sc.rect(-2, SHELF + 62, W + 4, 12, M.ice, (x, y) => { const j = y - SHELF - 62; return j < 1.4 ? 2.6 : j < 3 ? 0.6 : j < 9 ? -0.4 + (smooth(x / 30, 3, 411) - 0.5) : -1.9; }));
  sc.rect(0, 668, W, H - 668, M.wood, (x, y) => -0.5 + grainY(x, y, 412) * 1.1 - 1.8 * clamp(1 - (y - 668) / 14) - (x % 110 < 1.2 ? 1.6 : x % 110 < 2.4 ? -1 : 0), WALL);
  pastries(sc);

  // On the counter.
  longBlack(sc, 84, 624, 1.6); hotCup(sc, CUP[0], 640); sc.shade(276, 626, 420, 652, (x, y) => (Math.hypot((x - 350) / 70, (y - 641) / 9) < 1 ? -1.2 : 0), TOP);
  sc.thing(() => sc.poly([[280, 630], [424, 630], [430, 648], [274, 648]], M.navy, (x, y, ix, iy) => 1.5 + (iy % 3 === 0 && (ix + iy) % 4 === 0 ? 0.6 : 0) + (y > 645.6 ? 1 : 0), TOP)); // a folded blanket for the cat
  sleepyCat(sc, ...CAT_AT);
  const picture = sc.develop(light); for (const [x, y] of LAMPS) haze(picture, 1, x - 150, y, x + 150, y + 330, hex('#ffc67a'), (px, py) => clamp(1 - Math.abs(px - x) / (30 + (py - y) * 0.44)) * clamp(1 - (py - y) / 330) * 0.7, { steps: 5, most: 0.22 }); return picture;
}

// A round cup on its saucer, filled to the brim, with a leaf poured into the milk.
export function hotCup(sc, cx, base, small = false) {
  const top = base - 38;
  if (!small) sc.shade(cx - 50, base - 8, cx + 56, base + 14, (x, y) => (Math.hypot((x - cx - 5) / 46, (y - base - 2) / 11) < 1 ? -1.7 : 0));
  if (!small) sc.thing(() => sc.paint(cx - 42, base - 11, cx + 42, base + 9, M.glaze, (x, y) => { const d = Math.hypot((x - cx) / 41, (y - base + 1) / 9.6); return d > 1 ? null : d > 0.93 ? (y > base ? 0.6 : 2.6) : d > 0.62 ? 2 - (y - base) * 0.07 : d > 0.55 ? 0.3 : 1; }));
  sc.thing(() => sc.paint(cx + 22, top + 4, cx + 46, base - 4, M.glaze, (x, y) => { const d = Math.hypot((x - cx - 29) / 14, (y - top - 15) / 11); return d < 1 && d > 0.58 ? 2.4 - (y - top - 12) * 0.12 : null; })); // handle
  sc.thing(() => {
    sc.paint(cx - 32, top - 1, cx + 32, base + 2, M.glaze, (x, y) => { const t = (y - top) / (base - top), half = 30 * Math.sqrt(clamp(1 - (t * 0.93) ** 2.6)) + 2 * (1 - t), u = (x - cx) / half; return t < 0 || t > 1.02 || Math.abs(u) > 1 ? null : 2.1 - Math.abs(u + 0.42) * 2.2 - t * 0.9 + (u > -0.72 && u < -0.6 && t > 0.2 && t < 0.62 ? 2 : 0) - (t > 0.9 ? 0.8 : 0); });
    sc.paint(cx - 33, top - 9, cx + 33, top + 9, M.glaze, (x, y) => { const d = Math.hypot((x - cx) / 32, (y - top) / 8.4); return d > 1 ? null : Math.abs(x - cx + 19) < 2.4 && y > top + 3 ? [M.clay, 2] : y > top ? 3.4 : 1.8; }); // rim, with one small chip
    sc.paint(cx - 30, top - 7, cx + 30, top + 8, M.coffee, (x, y) => { const px = x - cx, py = (y - top) * 3.9, d = Math.hypot(px / 28.4, (y - top - 0.6) / 6.6); if (d > 1) return null; if (d > 0.9) return 1.6; const leaf = Math.abs(px) < 11 * Math.sin(clamp((py + 20) / 38) * Math.PI) ** 0.8, vein = Math.abs((Math.abs(px) * 1.1 + py + 60) % 7 - 3.5) > 1.5; return leaf && Math.abs(px) > 0.7 && vein ? [M.cream, 3.6] : 2.6 - d * 0.6; });
  });
}

function pastries(sc) {
  const x0 = 44, x1 = 396, y0 = 690, y1 = 812; sc.thing(() => sc.rect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16, M.brass, (x, y) => { const e = Math.min(x - x0 + 8, x1 + 8 - x, y - y0 + 8, y1 + 8 - y); return e < 1.4 ? 2.2 : e < 5 ? 0.6 : e < 6.4 ? -0.8 : 1; }));
  sc.rect(x0, y0, x1 - x0, y1 - y0, M.walnut, (x, y) => -0.7 + grainX(x, y, 413) * 0.6 + 1.3 * clamp(1 - (y - y0) / 40), WALL);
  for (const y of [747, 803]) { for (const [kind, x] of y < 780 ? [['croissant', 84], ['croissant', 134], ['tart', 192], ['tart', 230], ['tart', 268], ['cake', 336]] : [['bun', 78], ['bun', 112], ['bun', 146], ['croissant', 208], ['croissant', 262], ['tart', 320], ['tart', 360]]) PASTRY[kind](sc, x, y); sc.thing(() => sc.rect(x0, y, x1 - x0, 5, M.ice, (x, yy) => (yy < y + 1.2 ? 2.6 : yy < y + 3 ? 0.4 : -1.2))); }
  sc.tone(x0, y0, x1, y1, (x, y, ix, iy) => { const s = (x + y * 0.8) % 190; return s < 26 && (ix + iy) % 2 === 0 ? 0.9 : s > 34 && s < 38 && (ix + iy) % 2 === 0 ? 0.9 : 0; }); // light on the glass
}
export function croissant(sc, cx, y, k = 1) {
  sc.thing(() => { for (const i of [-3, 3, -2, 2, -1, 1, 0]) { const a = Math.abs(i), x = cx + i * 6.6 * k; sc.ball(x, y - (9 - a * 1.2) * k + a * a * 0.35 * k, (6.4 - a * 0.7) * k, (9 - a * 1.7) * k, M.mustard, { v: 1.2, amp: 2.6, kind: 2 }); } });
  for (const i of [-2, -1, 0, 1, 2]) sc.path([[cx + i * 6.6 * k - 2 * k, y - (15 - Math.abs(i) * 2.4) * k], [cx + i * 7.4 * k, y - (4 - Math.abs(i) * 0.3) * k]], M.clay, 0.6);
}
const PASTRY = {
  croissant: (sc, x, y) => croissant(sc, x, y),
  tart: (sc, x, y) => { sc.thing(() => { sc.paint(x - 16, y - 13, x + 16, y, M.mustard, (px, py) => { const t = (y - py) / 13, half = 11 + 4 * t; return Math.abs(px - x) > half ? null : 1.4 + (Math.floor(px / 2) & 1 ? 0.7 : -0.6) - Math.abs(px - x + 4) * 0.06; }); }); for (const [i, j] of [[-9, -14], [-3, -16], [3, -16], [9, -14], [0, -13], [-6, -13], [6, -13]]) sc.thing(() => sc.ball(x + i, y + j, 3.4, 3.2, M.wine, { v: 2, amp: 2.4 }), -1.6); },
  bun: (sc, x, y) => { sc.thing(() => sc.paint(x - 14, y - 17, x + 14, y, M.clay, (px, py) => { const d = Math.hypot((px - x) / 14, (py - y) / 17); return d > 1 ? null : 1.9 - (px - x + 4) * 0.05 + (y - py) * 0.05 - d * 0.8; })); for (let k = 0; k < 9; k++) sc.dot(x - 8 + noise(k, x, 414) * 16, y - 8 - noise(k, x, 415) * 6, M.cream, 3.4); },
  cake: (sc, x, y) => { sc.thing(() => sc.rect(x - 30, y - 5, 60, 5, M.ice, (px, py) => (py < y - 3.6 ? 2.6 : 0.4))); sc.thing(() => sc.paint(x - 24, y - 36, x + 24, y - 5, M.cream, (px, py) => { const t = y - 5 - py; return t > 31 ? null : (t > 25 + Math.sin(px / 2.6) * 2.4 ? [M.coffee, 2.6 - Math.abs(px - x + 8) * 0.03] : Math.abs(t - 13) < 2 ? [M.wine, 2] : 1.4 - Math.abs(px - x + 8) * 0.04 + (noise(Math.floor(px), Math.floor(py), 416) - 0.5) * 0.5); })); for (const i of [-16, -5, 6, 17]) sc.thing(() => sc.ball(x + i, y - 38, 3.4, 3.4, M.wine, { v: 2, amp: 2.4 }), -1.6); },
};
