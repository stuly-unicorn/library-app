// The second floor: a balcony that runs across the room, and the small bookcases behind it.
import { noise, hex } from './pixel.js';
import { M, LAMP } from './colors.js';
import { WALL, TOP, THING, EYE, MID, W, clamp, smooth, pick, grainX, grainY } from './scene.js';
import { drawBook } from './books.js';
import { bays, BAY } from './shelf.js';
import { globes } from './grand.js';

const NICHE = 73, SLAB = 148, UNDER = 161, WALLSIDE = 190; // top and bottom of the balcony's front, and where its underside meets the wall
const NEAR = (EYE - UNDER) / (EYE - WALLSIDE); // how much nearer the front is than the wall
export const upperTop = (room) => (room.dome ? 48 : 13);

// The small lamps upstairs, as places that give light: [x, y, how far, how bright].
export const lamps = (room) => bays.map((x) => [x + NICHE / 2, room.dome ? 56 : 34, 64, 3.3]);

// ---- bookcases ----------------------------------------------------------------------

export function bookcases(sc, room) {
  const top = upperTop(room), shelves = [...new Set(room.slots.filter((s) => s.k < 1).map((s) => s.y))].sort((a, b) => a - b), r = NICHE / 2, arched = !room.dome;
  const inside = (x, y, x0) => x > x0 && x < x0 + NICHE && (!arched || y >= top + r || Math.hypot(x - x0 - r, y - top - r) < r);
  sc.rect(18, top - (arched ? 0 : 12), 404, WALLSIDE - top + 12, M.wood, (x, y) => -0.1 + grainY(x, y, 201) * 0.6 + (Math.abs(((x - 28 + BAY * 9 + 2.5) % BAY) - 0.5) < 0.6 ? 1.1 : 0), WALL);
  for (const [i, x0] of bays.entries()) {
    sc.paint(x0 - 1, top - 1, x0 + NICHE + 1, WALLSIDE, M.walnut, (x, y) => {
      if (!inside(x, y, x0)) return arched && y < top + r + 1 && Math.hypot(x - x0 - r, y - top - r) < r + 1.2 ? [M.wood, 1.7] : null;
      const l = x - x0, e = Math.min(l, x0 + NICHE - x), b = (l + i * 5) % 12.2; if (l < 1) return -1.8; if (x > x0 + NICHE - 2.4) return [M.wood, 0.5]; // the lit side of the niche
      return (b < 0.9 ? -1.5 : -0.5) + grainY(x, y, 202 + i) * 0.5 - 0.9 * clamp(1 - e / 6) - 0.7 * clamp(1 - (y - top) / 16);
    }, WALL);
    for (const y0 of shelves) { sc.shade(x0, y0 + 4, x0 + NICHE, y0 + 12, (x, y) => -1.3 * (1 - (y - y0 - 4) / 8), WALL); sc.rect(x0, y0, NICHE, 4, M.wood, (x, y) => (y < y0 + 1 ? 2.3 : y < y0 + 2.4 ? 0.8 : -1.1) + grainX(x, y, 203 + y0) * 0.4); }
    if (arched) { // cupboards below the shelf, behind the railing
      sc.rect(x0, 99, NICHE, 60, M.wood, (x, y) => { const l = (x - x0) % 36.5, e = Math.min(l, 36.5 - l, y - 99); return e < 1 ? -1.9 : e < 2 ? 1.2 : e < 6 ? 0.2 : e < 7 ? -1.1 : 0.4 + grainY(x, y, 205 + i) * 0.8; }, WALL);
      for (const k of [-3.5, 3.5]) sc.thing(() => sc.ball(x0 + r + k, 122, 1.5, 1.5, M.brass, { v: 2.2 }));
      lantern(sc, x0 + r, top + 1);
    } else { // a brass picture lamp over each bay
      const c = x0 + r; sc.shine(c - 11, top + 3, c + 11, top + 4, () => hex('#ffe9b8')); sc.rect(c - 12, top, 24, 3, M.brass, (x, y) => (y < top + 1 ? 3 : 1)); sc.rect(c - 0.5, top - 5, 1, 5, M.brass, 1.4);
    }
  }
  if (!arched) sc.thing(() => sc.rect(12, top - 13, 416, 11, M.wood, (x, y) => { const j = y - top + 13; return (j < 1.4 ? 2.4 : j < 3 ? 1 : j < 4 ? -1.2 : j < 7 ? ((x + 400) % 6 < 3.4 ? 1 : -1.3) : j < 9 ? 0.4 : -1) + grainX(x, y, 207) * 0.3; }));
}

// A tiny hanging lantern that makes its own light.
function lantern(sc, x, y) {
  sc.rect(x - 0.5, y, 1, 8, M.brass, 0.8); sc.thing(() => { sc.rect(x - 3, y + 8, 6, 1.5, M.brass, 2.4); sc.rect(x - 3, y + 17, 6, 1.5, M.brass, 1); sc.shine(x - 3, y + 9.5, x + 3, y + 17, (px, py, ix, iy) => (Math.abs(px - x) > 2 ? hex('#8a5a28') : pick(LAMP, 7.4 - Math.abs(py - y - 13.6) * 0.7, ix, iy, 0.4))); });
}

// Books on the upper shelves, and small things where there is space.
export function shelveUpstairs(sc, aisle) {
  for (const [i, { y, k, items, free, end }] of aisle.entries()) {
    if (k === 1) continue;
    for (const { b, foot: x } of items) sc.shade(x - 2, y - b.h - 2, x + b.w + 1, y, () => -0.8, WALL);
    if (free > 17) { const x = end - Math.min(free / 2, 11); const n = [1, 4, 2, 0, 3, 5][i % 6]; trinket(sc, n, x, y); if (free > 40) trinket(sc, n + 3, x - 19, y); }
    for (const { b, x, lean } of items) drawBook(sc, b, x, y, lean);
  }
}

// Small things for the upper shelves, about 20 points tall.
function trinket(sc, n, x, y) {
  sc.shade(x - 9, y - 16, x + 5, y, () => -0.6, WALL);
  const pot = (h, w, mat, v = 1.4) => sc.thing(() => sc.paint(x - w, y - h, x + w, y, mat, (px, py) => { const t = (y - py) / h, half = w * (t > 0.74 ? 1 : 0.62 + t * 0.34), u = (px - x) / half; return Math.abs(u) > 1 ? null : v - Math.abs(u + 0.3) * 1.8 + (t > 0.74 ? 0.6 : 0); }));
  [() => { // ivy hanging over the edge of its pot
    pot(8, 5, M.clay); for (let k = 0; k < 22; k++) { const a = noise(k, 1, 210) * 6.28, r = noise(k, 2, 210), px = x + Math.cos(a) * 8 * r, py = y - 11 - Math.sin(a) * 6 * r + Math.abs(Math.cos(a)) * r * 5; sc.rect(px - 1, py - 1, 2, 2, M.leaf, 0.6 + noise(k, 3, 210) * 1.8 - (py - y + 11) * 0.06); }
  }, () => { // globe
    sc.thing(() => { sc.rect(x - 4, y - 2, 8, 2, M.wood, 1.4); sc.rect(x - 0.5, y - 5, 1, 3, M.brass, 1.6); }); sc.thing(() => sc.paint(x - 6, y - 17, x + 6, y - 5, M.navy, (px, py) => { const u = (px - x) / 6, v = (py - y + 11) / 6, d = u * u + v * v; if (d > 1) return null; const lit = 2.2 - (u * 0.6 + v * 0.7) * 1.7; return smooth(px / 3.3, py / 2.8, 211) > 0.54 ? [M.mustard, lit + 0.3] : lit - 0.3; }));
  }, () => { // hourglass
    sc.thing(() => sc.paint(x - 5, y - 19, x + 5, y, M.ice, (px, py) => { const t = (y - py) / 19, u = Math.abs(px - x); if (t < 0.12 || t > 0.88) return [M.wood, 1.8 - u * 0.2]; if (u > 3.6 && u < 4.7) return [M.brass, px < x ? 1.8 : 0.7]; const half = 0.7 + 2.6 * Math.sqrt(Math.abs(t - 0.5) / 0.38); return u > half ? null : t < 0.3 || (t > 0.5 && t < 0.68) ? [M.mustard, 2.4] : 0.4; }));
  }, () => { // a few books lying down
    for (const [k, [w, mat]] of [[9, M.wine], [8, M.navy], [6.5, M.mustard]].entries()) sc.thing(() => sc.rect(x - w + (k & 1), y - 4 - k * 4, w * 2, 4, mat, (px, py) => (px > x + w - 2 ? [M.cream, 0.6] : py < y - 3 - k * 4 ? 2 : 0.7)), -2.2); sc.thing(() => sc.ball(x - 1, y - 14.5, 2, 2, M.brass, { v: 1.6 }));
  }, () => { // vase with dried flowers
    for (const [dx, h, mat] of [[-5, 19, M.wine], [0, 22, M.cream], [5, 18, M.mustard], [2.5, 20, M.wine], [-2.6, 17, M.mustard]]) { sc.line(x, y - 8, x + dx, y - h, M.leaf, 0.7); sc.thing(() => sc.ball(x + dx, y - h, 2, 1.8, mat, { v: 2 })); }
    sc.thing(() => sc.paint(x - 5, y - 11, x + 5, y, M.glaze, (px, py) => { const t = (y - py) / 11, half = t > 0.82 ? 2.8 : 2.4 + 2.6 * Math.sin(Math.PI * (t * 0.95 + 0.12)), u = (px - x) / half; return Math.abs(u) > 1 ? null : 1.6 - Math.abs(u + 0.35) * 1.8; }));
  }, () => { // small clock
    sc.thing(() => sc.paint(x - 6, y - 16, x + 6, y, M.wood, (px, py) => { const d = Math.hypot(px - x, py - y + 9.5); if (d < 4) return Math.abs(px - x) < 0.6 && py < y - 9 || (Math.abs(py - y + 9.5) < 0.6 && px > x) ? [M.iron, -1] : [M.cream, 2.6]; if (d < 5) return [M.brass, 2]; const half = py < y - 9.5 ? 6 * Math.sqrt(clamp(1 - ((y - 9.5 - py) / 6.5) ** 2)) : 6; return Math.abs(px - x) > half ? null : 1.3 - (px - x) * 0.12; }));
  }][n % 6]();
}

// ---- balcony ------------------------------------------------------------------------

export function balcony(sc, room) {
  const back = (x, y) => MID + (x - MID) / ((EYE - y) / (EYE - WALLSIDE)); // follows the boards underneath back to the wall
  sc.shade(0, WALLSIDE, W, WALLSIDE + 34, (x, y) => -1.7 * (1 - (y - WALLSIDE) / 34));
  sc.rect(0, UNDER, W, WALLSIDE - UNDER, M.walnut, (x, y) => { const wx = back(x, y) + 600, b = wx % 13; return (b < 0.9 ? -1.6 : 0.1) + grainY(wx, y * 3, 220, 40, 3) * 0.6 - 1.2 * clamp((y - UNDER - 8) / 21); }, WALL);
  for (let c = -8; c < W + 40; c += 58) { // beams under the floor
    const f = (x, y) => MID + (x - MID) * ((EYE - y) / (EYE - WALLSIDE)); sc.poly([[f(c - 5, UNDER), UNDER], [f(c + 5, UNDER), UNDER], [f(c + 5, WALLSIDE), WALLSIDE], [f(c - 5, WALLSIDE), WALLSIDE]], M.walnut, (x, y) => 1.1 + grainY(back(x, y), y * 3, 221, 40, 2) * 0.6 - 0.6 * clamp((y - UNDER) / 29), WALL);
    const e = c < MID ? 5 : -5; sc.line(f(c + e, UNDER), UNDER, f(c + e, WALLSIDE), WALLSIDE, M.walnut, -1.9, WALL);
  }
  // Carved brackets that carry it.
  for (const x of [8, 227, 420]) sc.thing(() => {
    sc.rect(x - 7, UNDER, 14, 6, M.wood, (px, y) => (y < UNDER + 1.4 ? 2 : y > UNDER + 4.6 ? -1.2 : 0.9));
    sc.paint(x - 6, UNDER + 6, x + 6, WALLSIDE + 6, M.wood, (px, y) => { const t = (y - UNDER - 6) / (WALLSIDE - UNDER), half = 5.6 - 2.2 * t - Math.max(0, t - 0.72) * 9, u = (px - x) / half, curl = Math.hypot((px - x) / 3.4, (y - UNDER - 13) / 4.2); return Math.abs(u) > 1 ? null : curl < 1 && curl > 0.62 ? -1 : curl < 0.3 ? 2.6 : 1.3 - Math.abs(u + 0.3) * 1.3 - t * 0.5; });
  });
  // The front: a moulded board with a row of small teeth and brass studs.
  sc.thing(() => sc.rect(-4, SLAB, W + 8, UNDER - SLAB, M.wood, (x, y) => { const j = y - SLAB; return (j < 1.4 ? 2.9 : j < 3 ? 1.4 : j < 4 ? -1.4 : j < 8 ? 0.7 : j < 11 ? ((x + 400) % 7 < 4 ? 1.1 : -1.5) : -0.6) + grainX(x, y, 222) * 0.5; }));
  for (const x of posts(room)) sc.thing(() => sc.ball(x, SLAB + 6, 2.2, 2.2, M.brass, { v: 1.8, amp: 2.4 }), -2);
  railing(sc, room);
}

export const posts = (room) => (room.ladder ? [25.5, 103.5, 181.5, 236, 270, 337.5, 415.5] : [25.5, 103.5, 181.5, 259.5, 337.5, 415.5]);
function railing(sc, room) {
  const rail = 111, gap = room.ladder ? [236, 270] : [-1, -1], open = (x) => x > gap[0] && x < gap[1], iron = room.balcony === 'iron';
  if (iron) for (let x = -4; x < W; x += 6.5) { // slim rods with a small ring, so the books behind stay visible
    if (open(x)) continue; sc.rect(x, rail + 3, 1, SLAB - rail - 3, M.brass, (px, y) => 0.5 + (y < rail + 16 ? 0.4 : 0)); if (Math.round((x + 4) / 6.5) % 2) { sc.paint(x - 3, rail + 5, x + 4, rail + 12, M.brass, (px, y) => { const d = Math.hypot(px - x - 0.5, y - rail - 8.5); return d < 3.4 && d > 2.2 ? 1.6 : null; }); }
  } else { sc.shade(0, rail, W, SLAB, () => -1.5); for (let x = 1; x < W; x += 11.15) { // turned wooden balusters
    if (open(x + 2)) continue; sc.thing(() => sc.paint(x - 1, rail + 3, x + 5, SLAB, M.wood, (px, y) => { const t = (y - rail - 3) / (SLAB - rail - 3), half = t < 0.1 || t > 0.9 ? 2.4 : t < 0.2 || t > 0.82 ? 1.1 : 1.1 + 1.3 * Math.sin(Math.PI * clamp((t - 0.2) / 0.62)) ** 1.4, u = (px - x - 2) / half; return Math.abs(u) > 1 ? null : 2.5 - Math.abs(u + 0.3) * 1.9; }), -2.6);
  } }
  for (const [a, b] of [[-4, gap[0] > 0 ? gap[0] : W + 4], ...(gap[0] > 0 ? [[gap[1], W + 4]] : [])]) {
    sc.thing(() => sc.rect(a, rail, b - a, 4, iron ? M.brass : M.wood, (x, y) => { const j = y - rail; return (j < 1 ? 3 : j < 2.4 ? 1.5 : -0.4) + grainX(x, y, 223) * 0.4; }));
    sc.rect(a, SLAB - 4, b - a, 2, iron ? M.brass : M.wood, (x, y) => (y < SLAB - 3 ? 1.6 : -0.6));
  }
  for (const x of posts(room)) sc.thing(() => { sc.rect(x - 2.5, rail - 3, 5, SLAB - rail + 3, M.wood, (px) => 1.7 - Math.abs(px - x + 0.8) * 0.8); sc.ball(x, rail - 5.4, 3, 3, M.brass, { v: 1.8, amp: 2.4 }); });
  if (room.grand) globes(sc, posts(room), rail - 9);
}
