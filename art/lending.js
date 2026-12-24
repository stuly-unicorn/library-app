// The librarian's desk: bookcases with a quiet alcove between them, and a long desk in front. The librarian stands between the two pictures.
import { noise, hex } from './pixel.js';
import { M } from './colors.js';
import { Scene, WALL, TOP, W, clamp, smooth, haze, pick, grainX, grainY } from './scene.js';
import { plan, drawBook, STAMP } from './books.js';
import { H, sleepyCat, longBlack, glowFrom } from './places.js';

export const BACK = 562, EDGE = 634, CAT_AT = [299, 616, 1.1], LYING = [172, 572, 98, 50]; // far and near edge of the desk; the cat; where today's book lies
export const light = glowFrom([[72, 540, 300, 2.2], [220, 420, 230, 1.5], [220, 60, 260, 0.9]], 2.6);
const TYPES = ['said', 'cute', 'other', 'funny'], LEFT = 110, RIGHT = 330;

// Everything behind the librarian.
export function alcove() {
  const sc = new Scene(W, H, 1), arch = (x, y) => { const r = (RIGHT - LEFT) / 2 - 14, u = Math.abs(x - 220); return u < r && (y > 236 || Math.hypot(u, (y - 236) * 1.05) < r); };
  sc.rect(0, 0, W, BACK + 4, M.walnut, (x, y) => (x % 74 < 1 ? -1.8 : -0.8) + grainY(x, y, 521) * 0.9, WALL);
  for (const [a, b] of [[-6, LEFT], [RIGHT, W + 6]]) for (let y = 158, k = 0; y < 640; y += 94, k++) { // two bookcases
    let x = a + 4, n = Math.round(a) + 40 + k * 17; while (x < b - 10) { const p = plan({ id: 8200 + n, type: TYPES[Math.floor(noise(n, 1, 522) * 4)], size: noise(n, 2, 522) * 0.8 }); if (x + p.w > b - 2) break; if (noise(n, 3, 522) > 0.08) { sc.shade(x - 3, y - p.h - 3, x + p.w, y, () => -0.8, WALL); drawBook(sc, p, x, y); } x += p.w; n++; }
    sc.shade(a, y + 8, b, y + 22, (px, py) => -1.6 * (1 - (py - y - 8) / 14), WALL); sc.thing(() => sc.rect(a, y, b - a, 8, M.wood, (px, py) => { const j = py - y; return (j < 1.4 ? 2.6 : j < 4 ? 1.1 : j < 6.4 ? 0.3 : -1.3) + grainX(px, py, 523) * 0.6; }));
  }
  sc.thing(() => sc.paint(LEFT - 4, 82, RIGHT + 4, BACK + 4, M.wood, (x, y) => { // the arch
    if (arch(x, y)) return [M.wall, 0.4 + (smooth(x / 40, y / 34, 524) - 0.5) * 1.1 + (Math.abs(wrap(x - 220 + 11, 22) - 11) + Math.abs(wrap(y + (Math.floor((x - 209) / 22) & 1) * 13, 26) - 13) * 0.8 < 2.6 ? 0.8 : 0)]; // calm paper with small diamonds
    const inside = [2, 5, 7].map((g) => arch(220 + (x - 220) * (1 - g / 110), y < 236 ? 236 + (y - 236) * (1 - g / 110) : y)), e = Math.min(x - LEFT + 4, RIGHT + 4 - x); return (inside[0] ? -1.4 : inside[1] ? 1.9 : inside[2] ? -0.7 : e < 1.6 ? 2 : e < 4 ? 0.8 : 0.4) + grainY(x, y, 525) * 0.8;
  }));
  sc.shade(LEFT, 100, RIGHT, BACK + 4, (x, y) => (arch(x, y) ? -1.7 * clamp(1 - (x - LEFT - 14) / 26) - 0.8 * clamp(1 - (RIGHT - 14 - x) / 18) - 1.1 * clamp(1 - (Math.hypot(Math.abs(x - 220), Math.min(0, y - 236)) < 96 ? (96 - Math.hypot(Math.abs(x - 220), Math.min(0, y - 236))) / 22 : 0)) * (y < 236 ? 1 : 0) - (Math.hypot((x - 238) / 84, (y - 470) / 160) < 1 ? 0.8 : 0) : 0)); // soft shadows, one of them the librarian's
  sc.thing(() => sc.poly([[206, 74], [234, 74], [229, 112], [211, 112]], M.wood, (x, y) => (y < 76 ? 2.6 : 1.4) + grainY(x, y, 526) * 0.6)); sc.thing(() => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (STAMP.other[j][i] === '#') sc.rect(212.5 + i * 3, 84 + j * 3, 3, 3, M.brass, 2.4 - i * 0.2); }, -1.6);
  sc.thing(() => sc.rect(-2, 52, W + 4, 12, M.wood, (x, y) => { const j = y - 52; return (j < 1.6 ? 2.6 : j < 6 ? 1 : j < 7.4 ? -0.9 : j < 10 ? 1.2 : -1.2) + grainX(x, y, 527) * 0.6; }));
  const c = sc.develop(light); haze(c, 1, 0, 380, 260, BACK, hex('#ffc67a'), (x, y) => clamp(1 - Math.hypot((x - 66) / 150, (y - 560) / 130)) ** 1.5, { steps: 6, most: 0.24 }); return c;
}
const wrap = (v, n) => ((v % n) + n) % n;

// The desk and everything on it, see-through above.
export function counter() {
  const sc = new Scene(W, H, 1); sc.id = sc.last = 1;
  sc.rect(0, BACK, W, EDGE - BACK, M.wood, (x, y) => { const t = (y - BACK) / (EDGE - BACK), seam = [0.36, 0.72].some((f) => Math.abs(t - f) < 0.014); return (y < BACK + 1.4 ? 2.2 : seam ? -0.9 : 0.9 + t * 0.6) + grainX(x, y * (1.5 - t * 0.4), 531, 44, 1.8) * 1.3; }, TOP);
  sc.paint(150, BACK + 5, 290, EDGE - 6, M.leaf, (x, y) => { const t = (y - BACK) / (EDGE - BACK), half = 52 + t * 14, u = Math.abs(x - 220); return u > half ? null : u > half - 1.4 || y < BACK + 6.4 || y > EDGE - 7.6 ? -1.4 : u > half - 4 || y < BACK + 9 || y > EDGE - 10 ? [M.mustard, 0.8] : 0.5 + (smooth(x / 12, y / 7, 532) - 0.5) * 0.9; }, TOP); // green leather in the middle
  sc.shade(120, BACK, 320, BACK + 14, (x, y) => -1.3 * clamp(1 - (y - BACK) / 13) * clamp((92 - Math.abs(x - 220)) / 18), TOP);
  bankerLamp(sc); longBlack(sc, 118, 618, 1.12); stampPad(sc); sleepyCat(sc, ...CAT_AT); front(sc);
  const c = sc.develop(light, { bare: true }); haze(c, 1, 0, BACK, 250, EDGE + 90, hex('#ffc67a'), (x, y) => clamp(1 - Math.hypot((x - 70) / 130, (y - 590) / 64)) ** 1.4, { steps: 6, most: 0.26 }); return c;
}
function front(sc) {
  sc.thing(() => sc.rect(-2, EDGE, W + 4, 15, M.wood, (x, y) => { const j = y - EDGE; return (j < 1.6 ? 3 : j < 5 ? 1.7 : j < 6.4 ? -0.7 : j < 11 ? 0.9 : -1.2) + grainX(x, y, 533) * 0.7; }));
  sc.rect(0, EDGE + 15, W, H, M.wood, (x, y) => { // three deep panels
    const y0 = EDGE + 36, y1 = 862, k = [[34, 142], [154, 286], [298, 406]].find(([a, b]) => x > a && x < b && y > y0 && y < y1); if (!k) return 0.2 + grainY(x, y, 534) * 0.9 + (y > 884 ? (y < 886 ? 1.4 : -0.6) : 0); const l = x - k[0], r = k[1] - x, t = y - y0, b = y1 - y, e = Math.min(l, r, t, b), first = e === t || e === l;
    return e < 1.4 ? -2.4 : e < 5 ? (first ? -1.1 : 1.3) : e < 6.4 ? (first ? -2 : 1.8) : e < 14 ? 0.1 + grainY(x, y, 535) * 0.7 : e < 15.6 ? (first ? 1.9 : -1.4) : 0.6 + grainY(x + k[0], y, 536) * 1.1;
  }, WALL);
  sc.shade(0, EDGE + 15, W, EDGE + 40, (x, y) => -1.9 * (1 - (y - EDGE - 15) / 25), WALL);
  const cx = 220, cy = 738; sc.shade(cx - 40, cy - 30, cx + 48, cy + 40, (x, y) => (Math.hypot((x - cx - 4) / 36, (y - cy - 5) / 29) < 1 ? -1.4 : 0)); // a brass plate with an open book
  sc.thing(() => sc.paint(cx - 37, cy - 29, cx + 37, cy + 29, M.brass, (x, y) => { const d = Math.hypot((x - cx) / 36, (y - cy) / 28); return d > 1 ? null : d > 0.9 ? 2.2 - (y - cy) * 0.05 : d > 0.84 ? -1 : 0.7 - (y - cy) * 0.035 - (x - cx) * 0.012; }));
  sc.paint(cx - 22, cy - 14, cx + 22, cy + 14, M.brass, (x, y) => { const u = Math.abs(x - cx), lift = 4 * Math.sin((u / 21) * Math.PI) - 1, v = y - cy + lift; if (u > 20 || v < -9 || v > 10) return null; return u < 0.9 || u > 18.6 || v < -7.6 || v > 8.4 ? -1.9 : u > 4 && u < 16 && wrap(v, 4) < 1.1 && v > -5 && v < 6 ? -1.2 : 2.6; });
  for (const [x, y] of [[cx - 31, cy], [cx + 31, cy]]) { sc.ball(x, y, 2, 2, M.brass, { v: 2.4, amp: 2.4 }); }
}
function bankerLamp(sc) { // brass with a green glass shade
  const x = 70, base = 602; sc.shade(x - 26, base - 6, x + 36, base + 12, (px, py) => (Math.hypot((px - x - 5) / 28, (py - base - 2) / 8) < 1 ? -1.6 : 0), TOP);
  sc.thing(() => { sc.ball(x, base, 24, 7.4, M.brass, { v: 1.2, amp: 2.2 }); sc.rect(x - 2.4, 522, 4.8, base - 524, M.brass, (px) => 2.4 - Math.abs(px - x + 1) * 1.1); sc.ball(x, 576, 4.8, 5.4, M.brass, { v: 1.6, amp: 2.6 }); }); sc.thing(() => sc.path([[x + 13, 534], [x + 13, 556]], M.brass, 2)); sc.thing(() => sc.ball(x + 13, 558, 2.4, 2.6, M.brass, { v: 2 }));
  const GREEN = ['#123024', '#1c4a35', '#2b6b48', '#3f8f5c', '#67b274', '#a5d694', '#e3f6c8'].map(hex); sc.thing(() => sc.shine(x - 46, 490, x + 46, 534, (px, y, ix, iy) => { const u = (px - x) / (35 + clamp((y - 494) / 30) * 7), t = (y - 492) / 38; if (Math.abs(u) > 1 || t < 0 || t > 1 || t < 0.32 * Math.abs(u) ** 5) return null; if (t > 0.9) return pick([hex('#7c4a1c'), hex('#c98d3f'), hex('#f2cf86')], 1.7 - Math.abs(u + 0.3), ix, iy); return pick(GREEN, 3 - Math.abs(u) ** 2 * 1.8 + t * 1.9 - (t < 0.12 ? 1.4 : 0) + (Math.abs(t - 0.26) < 0.05 && u > -0.8 && u < 0.35 ? 2.4 : 0), ix, iy, 0.6); }));
  sc.shine(x - 34, 531, x + 34, 536, (px, y) => (Math.hypot((px - x) / 33, (y - 531) / 4.4) < 1 ? hex('#fff0cb') : null));
}
function stampPad(sc) { // an ink pad with its stamp, for the dates
  sc.shade(276, 572, 304, 590, () => -0.6, TOP); sc.thing(() => sc.poly([[276, 575], [299, 575], [302, 585], [275, 585]], M.navy, (x, y) => (y > 583.4 ? -1.6 : y < 576.4 ? 1.8 : 0.4) + (smooth(x / 4, y / 3, 537) - 0.5), TOP)); sc.thing(() => { sc.rect(281, 569, 14, 8, M.wood, (x, y) => (y < 570.4 ? 2.4 : 0.8)); sc.rect(286, 559, 4.4, 11, M.wood, (x) => 2 - (x - 286) * 0.4); sc.ball(288, 556, 5, 4.6, M.wine, { v: 1.6, amp: 2.6 }); });
}

// The book of the day, lying closed on the leather, see-through around it.
export function lyingBook({ color, type }) {
  const [x, y, w, h] = LYING, sc = new Scene(W, H, 1, [x - 4, y - 4, x + w + 6, y + h + 6]), far = y + 4, near = y + h - 13, slope = 7, across = (t) => slope * (1 - t); sc.id = sc.last = 1; sc.id = 0;
  sc.thing(() => { sc.rect(x, near, w, 11, color, (px, py) => { const j = py - near; return j < 2 ? 1.4 : j > 8.8 ? -1 : px < x + 7 ? 0.2 : [M.cream, (Math.floor(j) & 1 ? 0.2 : 1.7) - (j < 3 ? 1.2 : 0)]; }); // the pages, between the covers
    sc.paint(x, far, x + w, near + 1, color, (px, py) => { const t = (py - far) / (near - far), e = across(t), u = (px - x - e) / (w - e * 2), a = Math.min(u, 1 - u) * w, b = Math.min(t, 1 - t) * 38; if (u < 0 || u > 1) return null; if ((a > 7 && a < 8.6 && b > 4) || (b > 4 && b < 5.4 && a > 7)) return [M.brass, 2.2]; const i = Math.floor((u * w - w / 2 + 12.5) / 5), j = Math.floor((t * 5 - 0.9) / 0.64); return STAMP[type][j]?.[i] === '#' ? [M.brass, 2.6] : 1 - u * 0.7 + (u < 0.07 ? -0.8 : u < 0.09 ? 0.8 : 0) + (smooth(px / 5, py / 4, 538) - 0.5) * 0.7; }, TOP); });
  return sc.develop((px, py) => light(px, py) + 0.4, { bare: true });
}
