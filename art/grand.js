// The grand hall: what is added at 100 books. An archway onto the aisles, a chandelier, a stone floor and columns.
import { noise, hex, mix } from './pixel.js';
import { M, FAMILY, LAMP } from './colors.js';
import { WALL, TOP, THING, EYE, MID, W, clamp, ease, smooth, pick, grainX, grainY } from './scene.js';

// ---- the aisles behind the arch -------------------------------------------------------

const VX = 321, VY = 366, BAYS = 0.62; // where the lines of the aisle meet, and how long one part of it is
// The aisle starts short and gets longer: every 30 books after the first hundred add another part, up to ten.
export const aisleLength = (books) => Math.min(10, 3 + Math.floor(Math.max(0, books - 100) / 30));

export function aisles(sc, [x0, y0, w], bottom, books) {
  const r = w / 2, cx = x0 + r, cy = y0 + r, floor = 640, parts = aisleLength(books), end = 1 + parts * BAYS, all = Object.values(FAMILY).flat();
  const inside = (x, y) => (y >= cy ? Math.abs(x - cx) < r : Math.hypot(x - cx, y - cy) < r) && y < bottom;
  // Every line of sight is followed until it meets a wall, the vault, the floor or the far end.
  const hit = (x, y) => {
    const dx = x - VX, dy = y - VY; let z = dx ? ((dx > 0 ? cx + r : cx - r) - VX) / dx : 1e9, what = 'wall';
    if (dy > 0 && (floor - VY) / dy < z) { z = (floor - VY) / dy; what = 'floor'; }
    if (VY + dy * z < cy) { const a = dx * dx + dy * dy, b = 2 * (dx * (VX - cx) + dy * (VY - cy)), c = (VX - cx) ** 2 + (VY - cy) ** 2 - r * r; z = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); what = 'vault'; }
    return z >= end ? [end, 'end'] : [z, what];
  };
  sc.paint(x0, y0, x0 + w, bottom, M.walnut, (x, y) => {
    if (!inside(x, y)) return null; const [z, what] = hit(x, y), deep = (z - 1) / BAYS, part = Math.floor(deep), f = deep - part, hx = VX + (x - VX) * z, hy = VY + (y - VY) * z;
    const lamp = 2.1 * clamp(1 - Math.abs(f - 0.5) * 1.5) * clamp(1 - Math.abs(hy - 268) / 260), far = 1.3 * (z - 1) / (end - 1), v = lamp + far - 0.7; // light from the lamp of each part, and from the far window
    if (what === 'end') { // a round-topped window with the last of the sun
      const u = (hx - cx) / 34, q = hy < 300 ? Math.hypot(hx - cx, hy - 300) / 34 : Math.abs(u); if (q < 1 && hy < 470) return Math.abs(u) < 0.07 || Math.abs((hy - 300) / 58 - Math.round((hy - 300) / 58)) < 0.05 ? [M.wood, 1] : [M.mustard, 6 - Math.abs(hy - 400) / 90]; if (q < 1.22 && hy < 482) return [M.brass, 2]; return [M.wood, 1.2 + v * 0.4];
    }
    if (what === 'vault') { const a = Math.atan2(hx - cx, cy - hy), rib = f < 0.1 || f > 0.93; if (rib) return [M.wood, v + 1.6]; const c = Math.abs(((a / 0.44) % 1 + 1) % 1 - 0.5); return c > 0.42 ? [M.wood, v + 0.9] : [M.walnut, v + 0.3 - (Math.abs(f - 0.5) > 0.36 ? 1 : 0)]; }
    if (what === 'floor') { const u = (hx - cx) / r; return Math.abs(u) < 0.42 ? [M.wine, v + 2 - (Math.abs(u) > 0.36 ? -1.4 : 0)] : (Math.floor(f * 4) + Math.floor(hx / 18)) & 1 ? [M.cream, v] : [M.walnut, v + 1]; }
    // Shelves along both sides, with a post between the parts.
    if (f < 0.13) return [M.wood, v + (f < 0.03 ? -1 : f < 0.07 ? 2.2 : 1)]; if (hy < 290) return [M.wood, v + (hy < 280 ? 2 : 0.3)];
    const row = Math.floor((hy - 290) / 41), j = hy - 290 - row * 41; if (j > 37) return [M.wood, v + (j < 38.6 ? 2 : 0)];
    const s = hx > cx ? 1 : 2, n = Math.floor(deep * 17 + noise(Math.floor(deep * 17), row + s * 20, 241) * 0.6), top = 6 + noise(n, row + s * 20, 242) * 13; if (j < top) return [M.walnut, v - 1.2];
    const band = Math.abs(j - top - 7) < 0.9 || Math.abs(j - 32) < 0.9; return band && z < 2.6 ? [M.brass, v + 1] : [all[Math.floor(noise(n, row + s * 20, 243) * all.length)], v + 0.7 + (noise(n, row, 244) - 0.5) - (((deep * 17) % 1) < 0.16 && z < 2.4 ? 1.3 : 0)];
  }, WALL);
  // A hanging lamp in each part, smaller and smaller.
  for (let k = parts - 1; k >= 0; k--) {
    const z = 1 + (k + 0.5) * BAYS, lx = VX + (cx - VX) / z, ly = VY + (262 - VY) / z, s = 7 / z; if (!inside(lx, ly - s * 2)) continue;
    sc.rect(lx - 0.5, VY + (y0 - VY) / z, 1, ly - s - VY - (y0 - VY) / z, M.brass, 0.4); sc.thing(() => sc.shine(lx - s, ly - s, lx + s, ly + s, (x, y, ix, iy) => { const d = Math.hypot(x - lx, y - ly) / s; return d > 1 ? null : pick(LAMP, 7.8 - d * 3.4, ix, iy, 0.4); }), k < 3 ? -1.4 : null);
  }
}

// ---- floor and columns ------------------------------------------------------------------

export function stoneFloor(sc, top, bottom) {
  sc.rect(0, top, W, bottom - top, M.cream, (x, y) => {
    const k = (y - EYE) / (top - EYE), wx = (x - MID) / k + 2000, wz = 500 / k, a = (wx + wz) / 36, b = (wx - wz) / 36 + 99, i = Math.floor(a), j = Math.floor(b), e = Math.min(a - i, i + 1 - a, b - j, j + 1 - b);
    if (e < 0.018 / Math.min(1.6, k)) return -2; const dark = (i + j) & 1, vein = Math.abs(smooth(wx / 15 + smooth(wz / 9, wx / 20, 246) * 3, wz / 12, 247 + ((i * 7 + j) & 3)) - 0.5) < 0.022 ? (dark ? 1 : -0.8) : 0;
    return dark ? [M.walnut, -0.5 + vein + (noise(i, j, 248) - 0.5) * 0.6] : -1.5 + vein + (noise(i, j, 249) - 0.5) * 0.7;
  }, TOP);
  sc.shade(0, top, W, top + 26, (x, y) => -1.5 * (1 - (y - top) / 26)); sc.shade(0, 800, W, bottom, (x, y) => -1.1 * ease((y - 820) / 130));
}

export function columns(sc) {
  for (const x of [9, 230, 431]) {
    sc.shade(x + 4, 200, x + 17, 640, () => -0.9, WALL);
    sc.thing(() => sc.rect(x - 6, 206, 12, 422, M.cream, (px, y) => { const u = (px - x) / 6; return -0.2 - Math.abs(u + 0.25) * 1.9 + (Math.floor(px - x + 20) % 3 === 0 ? -0.8 : 0.3) + (smooth(px / 3, y / 16, 250) - 0.5) * 0.5; }, WALL));
    sc.thing(() => { sc.rect(x - 9, 190, 18, 5, M.brass, (px, y) => (y < 191.4 ? 2.6 : 0.8)); sc.paint(x - 9, 195, x + 9, 208, M.brass, (px, y) => { const t = (y - 195) / 13, half = 8.6 - 3 * t; return Math.abs(px - x) > half ? null : 1.5 + Math.sin((px - x) * 1.5) * 0.9 - t * 0.7; }); });
    sc.thing(() => { sc.rect(x - 8, 626, 16, 5, M.brass, (px, y) => (y < 627.4 ? 2 : 0.4)); sc.rect(x - 9, 631, 18, 9, M.cream, (px, y) => (y < 632.4 ? 0.8 : -0.8)); });
  }
}

// ---- chandelier ---------------------------------------------------------------------------

const TIERS = [{ y: -46, rx: 44, ry: 8, n: 9 }, { y: 0, rx: 82, ry: 14, n: 15 }];
export const CANDLES = TIERS.flatMap(({ y, rx, ry, n }) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * Math.PI * 2; return [MID + Math.cos(a) * rx, y + Math.sin(a) * ry - 8, Math.sin(a)]; }));
export const chandelierLight = [[MID, -14, 190, 2.4]];

export function chandelier(sc) {
  for (let y = -356; y < -92; y += 6) sc.thing(() => sc.paint(MID - 2, y, MID + 2, y + 5, M.brass, (px, py) => (Math.hypot((px - MID) / 2, (py - y - 2.5) / 2.6) > 0.55 ? 1.6 - (px - MID) * 0.4 : null)), -2);
  const ring = ({ y, rx, ry }, front) => sc.thing(() => sc.paint(MID - rx - 3, y - ry - 3, MID + rx + 3, y + ry + 5, M.brass, (px, py) => {
    if (py > y !== front) return null; const c = Math.sqrt(Math.max(0, 1 - ((px - MID) / rx) ** 2)), edge = y + (front ? 1 : -1) * ry * c, j = py - edge; return Math.abs(px - MID) > rx || j < -1 || j > 3 ? null : (j < 0 ? 3.2 : j < 1.4 ? 1.8 : -0.2) - (front ? 0 : 1);
  }), front ? -2.4 : -2);
  const candle = ([x, y]) => { sc.rect(x - 2.5, y + 7, 5, 1.6, M.brass, 2.4); sc.rect(x - 1, y, 2, 7, M.cream, (px) => (px < x ? 3.4 : 1.8)); sc.shine(x - 1, y - 4, x + 1, y, (px, py) => hex(py < y - 3 ? '#ffd08a' : '#fffbe9')); };
  for (const t of TIERS) ring(t, false); for (const c of CANDLES) if (c[2] < 0) candle(c);
  for (const { y, rx } of TIERS) for (const m of [-1, 1]) sc.thing(() => sc.stroke([[MID, y - 30], [MID + m * rx * 0.36, y - 14], [MID + m * rx * 0.74, y + 5], [MID + m * rx * 0.98, y + 1]], 1.3, M.brass, (d) => 1.8 - d), -2);
  sc.thing(() => { sc.rect(MID - 1.8, -94, 3.6, 112, M.brass, (x) => (x < MID ? 2.6 : 0.6)); for (const [y, a, b] of [[-90, 5, 4], [-70, 4, 6], [-46, 7, 5], [-22, 4.4, 7], [2, 9, 7], [16, 5, 5], [25, 3, 4]]) sc.ball(MID, y, a, b, M.brass, { v: 1.8, amp: 2.8, lx: -0.7, ly: -0.3 }); });
  for (const t of TIERS) ring(t, true); for (const c of CANDLES) if (c[2] >= 0) candle(c);
  for (const { y, rx, ry, n } of TIERS) for (let k = 0; k < n * 2; k++) { const a = ((k + 0.5) / n / 2) * Math.PI * 2, x = MID + Math.cos(a) * rx, d = y + Math.sin(a) * ry + 4; if (Math.sin(a) > -0.2) { sc.rect(x, d, 1, 2 + (k & 1) * 2, M.ice, 1.6); sc.dot(x, d + 3 + (k & 1) * 2, M.ice, 4.6); } } // cut glass drops
}
// The soft shine around every flame.
export const flameGlow = (x, y) => { let v = 0; for (const [cx, cy] of CANDLES) v = Math.max(v, clamp(1 - Math.hypot(x - cx, y - cy + 2) / 13)); return Math.max(v * 0.9, clamp(1 - Math.hypot((x - MID) / 150, (y + 16) / 90)) ** 1.5 * 0.8); };

// Glass globes on the posts of the balcony.
export function globes(sc, posts, y) { for (const x of posts) sc.thing(() => sc.shine(x - 5, y - 5, x + 5, y + 5, (px, py, ix, iy) => { const d = Math.hypot(px - x, py - y) / 4.8; return d > 1 ? null : pick(LAMP, 7.6 - d * 3 + (px < x - 1 && py < y - 1 ? 0.8 : 0), ix, iy, 0.4); }), -1.6); }
