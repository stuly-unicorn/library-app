// What the room gains as it grows, and the small things that stand on shelves with space to spare.
import { noise } from './pixel.js';
import { M } from './colors.js';
import { TOP, WALL, clamp, smooth } from './scene.js';

// A woven rug under the table, drawn flat and then laid into the room.
export function rug(sc, mid, eye) {
  const back = 748, front = 928, half = 190, deep = 1.0, near = front - eye;
  const at = (x, y) => { const k = (y - eye) / near; return [(x - mid) / k / half, (1 / k - 1) / (near / (back - eye) - 1)]; }; // -1 to 1 across, 0 (front) to 1 (back)
  sc.shade(0, back - 4, 440, front + 8, (x, y) => { const [u, v] = at(x, y - 3); return Math.abs(u) < 1.035 && v > -0.03 && v < 1.02 ? -1.3 : 0; }, TOP);
  sc.paint(0, back, 440, front, M.wine, (x, y, ix, iy) => {
    const [u, v] = at(x, y), a = Math.abs(u); if (v < 0 || v > deep || a > 1.035) return null;
    const cx = u * 190, cy = (v - 0.5) * 150, weave = (iy & 1 ? 0.16 : -0.16) + (smooth(cx / 9, cy / 5, 101) - 0.5) * 0.7;
    if (a > 1) return Math.floor(cy / 2.4) & 1 ? [M.cream, -0.6] : null; // fringe
    const e = Math.min((1 - a) * 190, v * 150, (1 - v) * 150); // distance to the nearest edge of the rug
    if (e < 3) return [M.navy, -0.1 + weave]; if (e < 5) return Math.floor((e === (1 - a) * 190 ? cy : cx) / 3) & 1 ? [M.cream, 0.4] : [M.navy, 0]; // stitches
    if (e < 17) { const s = e === (1 - a) * 190 ? cy : cx, z = Math.abs((((s % 16) + 16) % 16) - 8) + Math.abs(e - 11); return z < 2.4 ? [M.mustard, 1 + weave] : z < 5 ? [M.wine, 1.5 + weave] : [M.navy, 0.3 + weave]; }
    if (e < 19.5) return [M.mustard, 0.5 + weave]; if (e < 22) return [M.navy, -0.2 + weave];
    const d = Math.abs(cx) / 78 + Math.abs(cy) / 44; if (d < 1) return d > 0.93 ? [M.mustard, 1] : d > 0.72 ? [M.navy, 0.5 + weave] : d > 0.66 ? [M.cream, 0.1] : d > 0.3 ? [M.wine, 1.6 + weave] : d > 0.24 ? [M.mustard, 1.2] : [M.navy, 0.9 + weave];
    const gx = (((cx + 200) % 26) - 13), gy = (((cy + 200) % 22) - 11); return Math.abs(gx) + Math.abs(gy) < 3.2 ? [M.mustard, 0.5 + weave] : 0.8 + weave; // small flowers
  }, TOP);
}

// A slim ladder leaning on the bookcase, for the higher shelves.
export function ladder(sc, top) {
  const foot = 690, left = (y) => 206 + (28 * (foot - y)) / 464, wide = (y) => 26 - (6 * (foot - y)) / 464, rail = 3.6;
  sc.shade(200, Math.max(top, 190), 272, foot, (x, y) => { const l = left(y) + 7, w = wide(y); return (x > l && x < l + rail) || (x > l + w - rail && x < l + w) ? -1.2 : 0; });
  sc.thing(() => {
    for (let y = top + 16; y < foot; y += 27) sc.rect(left(y) + 2, y, wide(y) - 4, 4.2, M.wood, (px, py) => { const j = py - y; return (j < 1.3 ? 2.9 : j < 3 ? 1.3 : -0.8) + (noise(Math.floor(px / 3), y, 103) - 0.5) * 0.5; });
    for (const side of [0, 1]) sc.paint(200, top, 268, foot, M.wood, (x, y) => { const u = x - left(y) - side * (wide(y) - rail); return u < 0 || u > rail ? null : (u < 1 ? 2.5 : u < 2.6 ? 1.2 : -0.6) + (smooth(x / 1.6, y / 26, 104) - 0.5) * 1.1; });
  });
  for (const side of [0, 1]) { const x = left(top) + side * (wide(top) - rail) + rail / 2; sc.thing(() => sc.ball(x, top - 1, 3, 3.4, M.brass, { v: 1.4, amp: 2.2 })); }
  for (let y = top + 16; y < foot; y += 27) for (const side of [0, 1]) sc.dot(left(y) + side * (wide(y) - rail) + rail / 2, y + 2, M.brass, 2.6); // pegs
}

// Something small to keep a half-empty shelf company. `welcome` is the very first, empty shelf.
export function ornament(sc, n, x, y, welcome = false) {
  [plant, hourglass, globe][n % 3](sc, x, y);
  if (welcome) { hourglass(sc, 276, y); }
}
const under = (sc, x, y, r) => sc.shade(x - r - 6, y - r * 2, x + r, y, (px, py) => (Math.hypot((px - x + 4) / (r + 2), (py - y + r * 0.7) / (r * 1.2)) < 1 ? -0.9 : 0), WALL);

function plant(sc, x, y) {
  under(sc, x, y, 14);
  sc.thing(() => sc.paint(x - 10, y - 17, x + 10, y, M.clay, (px, py) => { const t = (y - py) / 17, half = t > 0.76 ? 9.4 : 6 + t * 3, u = (px - x) / half; return Math.abs(u) > 1 ? null : 1.4 - Math.abs(u + 0.3) * 2 + (t > 0.76 ? 0.6 : 0) - (t > 0.68 && t < 0.76 ? 1.3 : 0); }));
  const leaf = (lx, ly, r, turn, v) => sc.thing(() => sc.paint(lx - r * 2, ly - r * 2, lx + r * 2, ly + r * 2, M.leaf, (px, py) => { const a = (px - lx) * Math.cos(turn) + (py - ly) * Math.sin(turn), b = -(px - lx) * Math.sin(turn) + (py - ly) * Math.cos(turn), d = Math.hypot(a / (r * 1.5), b / (r * 0.78)); return d > 1 ? null : Math.abs(b) < 0.55 ? v + 1.3 : v + (b < 0 ? 0.6 : -0.5); }), -1.8);
  for (const [a, b, c, d] of [[x, y - 17, x - 9, y - 31], [x, y - 17, x + 8, y - 33], [x, y - 17, x - 1, y - 40]]) sc.line(a, b, c, d, M.leaf, 0.6);
  for (const [lx, ly, r, turn, v] of [[-11, -27, 4.4, 2.6, 1.2], [10, -28, 4.4, 0.5, 1], [-6, -37, 4.2, 1.95, 1.8], [6, -39, 4.2, 1.1, 1.6], [0, -45, 4, 1.55, 2.2], [-12, -18, 3.6, 2.9, 0.8], [12, -19, 3.6, 0.2, 0.7]]) leaf(x + lx, y + ly, r, turn, v);
}
function hourglass(sc, x, y) {
  under(sc, x, y, 10); const h = 36;
  sc.thing(() => sc.paint(x - 9, y - h, x + 9, y, M.ice, (px, py) => {
    const t = (y - py) / h, u = px - x; if (t < 0.1 || t > 0.9) return Math.abs(u) > 9 ? null : [M.wood, 1.6 - Math.abs(u + 2) * 0.16 + (t > 0.95 || (t > 0.05 && t < 0.1) ? 0.9 : -0.3)];
    if (Math.abs(u) > 6.6 && Math.abs(u) < 8.2) return [M.brass, u < 0 ? 1.7 : 0.6]; // posts
    const half = 0.9 + 5 * Math.sqrt(Math.abs(t - 0.5) / 0.4) * (Math.abs(t - 0.5) > 0.34 ? 0.94 : 1); if (Math.abs(u) > half) return null;
    if (Math.abs(u) > half - 1) return u < 0 ? 2.6 : 1; if (t < 0.13 + 0.17 * (1 - Math.abs(u) / 6) || (t > 0.5 && t < 0.68) || (Math.abs(u) < 0.6 && t < 0.5)) return [M.mustard, 2.4 - u * 0.2]; return -0.9;
  }));
}
function globe(sc, x, y) {
  under(sc, x, y, 13); const cy = y - 23, r = 12;
  sc.thing(() => { sc.rect(x - 8, y - 4, 16, 4, M.wood, (px, py) => (py < y - 2.6 ? 2.4 : 0.6)); sc.rect(x - 1.5, y - 10, 3, 6, M.brass, (px) => (px < x ? 2 : 0.6)); });
  sc.thing(() => sc.paint(x - r, cy - r, x + r, cy + r, M.navy, (px, py) => {
    const u = (px - x) / r, v = (py - cy) / r, d = u * u + v * v; if (d > 1) return null; const z = Math.sqrt(1 - d), lit = 2.4 - (u * 0.6 + v * 0.7) * 1.8 - (1 - z) * 1.2;
    return smooth((Math.atan2(u, z) + 4) * 2.3, v * 3.1 + 9, 107) > 0.55 ? [M.mustard, lit + 0.3] : lit - 0.4;
  }));
  sc.thing(() => sc.stroke(Array.from({ length: 13 }, (_, i) => { const a = -1.9 + (i / 12) * 3.6; return [x + Math.cos(a) * (r + 1.6), cy + Math.sin(a) * (r + 1.6)]; }), 0.9, M.brass, 1.9), null);
}
