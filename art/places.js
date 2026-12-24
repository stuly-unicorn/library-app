// What the four smaller places share: the cat, the iced long black, the light of a lamp, and steam.
import { noise } from './pixel.js';
import { Scene, clamp, smooth } from './scene.js';
import { cat, icedCoffee } from './room.js';

export const H = 956;
const CAT = [96, 472, 208, 528], GLASS = [138, 634, 200, 714];
// The sleeping cat, with (x, y) at the left end of what it lies on.
export const sleepyCat = (sc, x, y, zoom, breath = 0) => sc.stamp((s) => cat(s, breath), CAT, x, y - (519 - CAT[1]) * zoom, zoom);
// The same cat on its own, see-through around it, for breathing.
export function catAlone(x, y, zoom, breath, light) { const w = Math.ceil((CAT[2] - CAT[0]) * zoom), h = Math.ceil((CAT[3] - CAT[1]) * zoom), top = Math.round(y - (519 - CAT[1]) * zoom), sc = new Scene(440, H, 1, [x, top, x + w, top + h]); sc.stamp((s) => { cat(s, breath); }, CAT, x, top, zoom); for (let i = 0; i < sc.group.length; i++) sc.group[i] = sc.mat[i] || sc.val[i] ? 1 : 0; return sc.develop(light, { bare: true }); }
export const longBlack = (sc, x, y, zoom) => sc.stamp(icedCoffee, GLASS, x - (168 - GLASS[0]) * zoom, y - (696 - GLASS[1]) * zoom, zoom); // (x, y) is the middle of its coaster

// Light from lamps: [x, y, how far, how bright]. The corners stay dim.
export const glowFrom = (lamps, base = 2.9) => (x, y) => { let v = base - 1.1 * clamp(Math.hypot((x - 220) / 300, (y - 470) / 560) - 0.45); for (const [lx, ly, far, bright] of lamps) { const d = Math.hypot(x - lx, y - ly); if (d < far) v += bright * (1 - d / far) ** 1.35; } return v; };

// Steam over a hot cup at (x, y): calls put(x, y, alpha) for every pixel of three slow wisps.
export function steam(x, y, t, put, tall = 74) {
  for (let k = 0; k < 3; k++) for (let j = 0; j < tall; j++) {
    const rise = j / tall, sway = Math.sin(j / 13 - t * (0.9 + k * 0.17) + k * 2.1) * (2 + rise * 8) + (k - 1) * 9 * (1 - rise * 0.35), wide = 1.5 + rise * 4, thin = smooth(k * 7 + 3, j / 17 - t * 0.75, 420) * 1.6 - 0.28;
    for (let i = -Math.ceil(wide); i <= wide; i++) { const a = (1 - Math.abs(i) / (wide + 1)) * Math.sin(Math.PI * Math.min(1, rise * 1.12 + 0.06)) * thin; if (a > 0.07 + ((j + i) & 1) * 0.1) put(Math.round(x + sway + i), Math.round(y - j), Math.min(0.66, Math.round(a * 7 + 0.6) / 9)); }
  }
}
// A short glint that wanders over the brass. Returns [which one, how large] or null.
export function glint(n, count, every = 26, seed = 421) { const turn = Math.floor(n / every), beat = n % every; return beat < 7 ? [Math.floor(noise(turn, 1, seed) * count), [1, 2, 3, 4, 3, 2, 1][beat]] : null; }
