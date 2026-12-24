// The calendar scroll: its paper, the wooden rollers, the red wax seals, and the small marks of the seasons.
import { noise, hex, ramp } from './pixel.js';
import { M } from './colors.js';
import { Scene, TOP, clamp, smooth, pick, grainX } from './scene.js';

export const ROD = 26; // how tall a roller is
const alone = (w, h) => { const sc = new Scene(w, h, 1); sc.id = 1; return sc; }; // see-through wherever nothing is drawn
export function paper(w, h) {
  const sc = alone(w, h), torn = (y, s) => 1.6 + smooth(y / 7, s, 340) * 2.4 + (noise(Math.floor(y / 3), s, 341) > 0.9 ? 1.4 : 0);
  sc.rect(0, 0, w, h, M.cream, (x, y, ix, iy) => {
    const l = x - torn(y, 1), r = w - torn(y, 2) - x; if (l < 0 || r < 0) return null; const e = Math.min(l, r), fibre = noise(ix >> 2, iy, 342);
    return 3.75 + (smooth(x / 60, y / 46, 343) - 0.5) * 0.9 - 1.5 * clamp(1 - e / 9) ** 1.5 - (e < 1 ? 1.2 : 0) - 1.7 * clamp(1 - y / 13) - 1.9 * clamp(1 - (h - y) / 15) + (fibre > 0.985 ? -0.5 : 0);
  }, TOP); return sc.develop(() => 4, { bare: true });
}
// A turned wooden roller with brass ends. The paper is wound around its middle.
export function roller(w, wound = true) {
  const sc = new Scene(w, ROD, 1), c = ROD / 2, a = 13;
  sc.thing(() => { for (const x of [6, w - 6]) { sc.ball(x, c, 5.4, 6.4, M.brass, { v: 1.4, amp: 2.8 }); } for (const x of [a - 2, w - a - 2]) sc.rect(x, c - 8, 4, 16, M.brass, (px, y) => 2.6 - Math.abs(y - c + 3) * 0.32); });
  sc.thing(() => sc.rect(a + 2, c - 9, w - a * 2 - 4, 18, wound ? M.cream : M.wood, (x, y) => { const u = (y - c) / 9; return (wound ? 3.4 : 0.8) - Math.abs(u + 0.35) * 2.8 + (wound ? (Math.abs(y - c - 5) < 0.6 ? -1 : 0) + (smooth(x / 30, y / 3, 344) - 0.5) * 0.8 : grainX(x, y, 345)); }));
  return sc.develop(() => 4, { bare: true });
}

// ---- wax seals ------------------------------------------------------------------------

export const SEAL = 40; // the size of its picture; the seal itself is a little smaller
const WAX = ramp('#4a0c10', '#6a1216', '#86191c', '#a02324', '#b6302d', '#c9453b', '#dd6a56', '#f2a68e');
const rim = (a, n) => 16 + Math.sin(a * 3 + n * 2.1) * 0.7 + Math.sin(a * 5 + n) * 0.7 + (Math.abs(((a * 1.3 + n * 1.7 + 20) % 6.28) - 1) < 0.3 ? 0.9 : 0); // wax never spreads evenly
// Red and solid for a day that was logged. The first day of a period hangs on two ribbons.
export function seal(n = 0, first = false) {
  const sc = alone(SEAL, SEAL + 6), c = SEAL / 2, cy = 18; if (first) for (const [x, s] of [[12, -1], [28, 1]]) sc.shine(x - 6, 26, x + 6, SEAL + 6, (px, y) => { const t = (y - 26) / 20, u = px - x - s * t * 3; return Math.abs(u) < 3 && y < 44 - (Math.abs(u) < 1 ? 2.6 : 0) ? hex(u < -1.6 ? '#c08a3e' : u > 1.6 ? '#7a4f20' : '#a8742f') : null; });
  sc.shine(0, 0, SEAL, SEAL, (x, y, ix, iy) => {
    const dx = x - c, dy = y - cy, d = Math.hypot(dx, dy), r = rim(Math.atan2(dy, dx) + 3.2, n); if (d > r) return null; const light = -(dx * 0.55 + dy * 0.83) / Math.max(1, d); if (d > r - 1) return WAX[light > 0.3 ? 3 : 0];
    const inner = 11.6; let v = 3.4; if (d > inner + 1.6) v += light * 2.4 * clamp((d - inner) / (r - inner)); else if (d > inner) v += -light * 2.2 - 0.3; else v += -0.5 + light * 0.4 * (d / inner); // a raised edge around a pressed middle
    return pick(WAX, v + (smooth(x / 4, y / 4, 346 + n) - 0.5) * 0.9, ix, iy, 0.5);
  });
  return sc.develop(() => 4, { bare: true });
}
// Only a pale broken outline for an estimated day, so it is never mistaken for a logged one.
export function outline(n = 0) {
  const sc = alone(SEAL, SEAL + 6), c = SEAL / 2, ink = hex('#b08a72'); sc.shine(0, 0, SEAL, SEAL, (x, y) => { const dx = x - c, dy = y - 18, a = Math.atan2(dy, dx) + 3.2, d = rim(a, n) - Math.hypot(dx, dy); return d > 0 && d < 1.25 && ((a * 16) / 6.283 + n * 0.2) % 1 < 0.66 ? ink : null; }); return sc.develop(() => 4, { bare: true });
}
// A tiny sign for each season, for the days of the current cycle.
export const SIGNS = {
  winter: ['...#...', '.#.#.#.', '..###..', '###.###', '..###..', '.#.#.#.', '...#...'], spring: ['..#.#..', '.#####.', '###.###', '.#...#.', '###.###', '.#####.', '..#.#..'],
  summer: ['#..#..#', '.......', '..###..', '#.###.#', '..###..', '.......', '#..#..#'], autumn: ['....###', '..#####', '.####.#', '.###.##', '.##.##.', '..###..', '##.....'],
};
export const SIGN_COLOR = { winter: '#6f8296', spring: '#b9657c', summer: '#9c7a1c', autumn: '#a8561f' };
