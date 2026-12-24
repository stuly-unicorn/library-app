// The glass dome over the hall, with a night sky behind it. We look up into the far half of it from the desk.
import { noise, hex, ramp, mix } from './pixel.js';
import { M } from './colors.js';
import { WALL, THING, W, MID, clamp, ease, smooth, pick, grid, grainX, grainY } from './scene.js';

const R = 212, TALL = 330, DEEP = 70, Y = -36; // half its width, its height, how far the ring dips toward the middle, and its level
export const NIGHT = ramp('#0b0f24', '#10152f', '#171d3d', '#20264c', '#2d315c', '#3f3d6b', '#574a77', '#75587d', '#95687f', '#b57d80');
export const ringAt = (x) => { const u = (x - MID) / R; return Y + (Math.abs(u) < 1 ? DEEP * Math.sqrt(1 - u * u) : 0); };

// From a point on the picture to a place on the dome: how high up (0 at the ring to 1 at the top) and which way round (-1 to 1).
function spot(x, y) {
  const u = (x - MID) / R; if (Math.abs(u) >= 1) return null; const at = (p) => Y - TALL * Math.sin(p) + DEEP * Math.sqrt(Math.max(0, Math.cos(p) ** 2 - u * u));
  let a = 0, b = Math.acos(Math.abs(u)); if (y > at(a) || y < at(b)) return null;
  for (let k = 0; k < 13; k++) { const m = (a + b) / 2; if (at(m) > y) a = m; else b = m; }
  return [a, Math.asin(clamp(u / Math.max(0.001, Math.cos(a)), -1, 1))];
}

// Stars, each [x, y, how bright 0 to 1]. The brightest ones twinkle, so the hall needs to know where they are.
const star = (k, x, y, v) => [Math.floor(x), Math.floor(y), v], band = (x) => -190 - (x - MID) * 0.62 - 26 * Math.sin(x / 60); // a pale band of far stars crosses the sky
export const STARS = [...Array.from({ length: 330 }, (_, k) => star(k, 8 + noise(k, 1, 230) * 424, -376 + noise(k, 2, 230) ** 0.9 * 410, noise(k, 3, 230) ** 2.4)),
  ...Array.from({ length: 190 }, (_, k) => { const x = 8 + noise(k, 4, 230) * 424; return star(k, x, band(x) + (noise(k, 5, 230) + noise(k, 6, 230) - 1) * 52, noise(k, 7, 230) * 0.2); })].filter(([x, y]) => spot(x + 0.5, y + 0.5));
export const BRIGHT = STARS.filter((s) => s[2] > 0.62);
const MOON = [312, -196, 15];

export function dome(sc) {
  const high = Y - TALL - 40;
  // Dark carved ceiling around the opening, then the walls below it.
  sc.rect(0, high, W, 60 - high, M.walnut, (x, y) => { const d = Math.hypot((x - MID) / (R + 14), (y - Y) / (TALL + 14)), ray = Math.abs(((Math.atan2(y - Y, x - MID) * 9) % 1 + 1) % 1 - 0.5); return -0.4 + grainX(x, y, 231) * 0.4 + (ray < 0.05 ? 1.2 : 0) + (d > 1 && d < 1.012 ? 1.8 : 0); }, WALL);
  sc.paint(0, high, W, 60, M.wall, (x, y) => (y > Math.min(Y + 24, ringAt(x)) && (Math.abs(x - MID) > R - 2 ? y > Y : true) ? -0.4 + (smooth(x / 40, y / 30, 232) - 0.5) * 0.5 : null), WALL);

  const starry = new Map(STARS.map(([x, y, v]) => [`${x},${y}`, v])); for (const [x, y, v] of BRIGHT) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!starry.has(`${x + i},${y + j}`)) starry.set(`${x + i},${y + j}`, v > 0.85 ? 0.3 : 0.1); // the brightest have four short rays
  sc.shine(MID - R, Y - TALL - 2, MID + R, Y + DEEP + 1, (x, y, ix, iy) => {
    const at = spot(x, y); if (!at) return null; const [p, a] = at, up = Math.sin(p), size = Math.cos(p) * R;
    // Ribs and rings of brass and dark iron. Every second rib is thin.
    const deg = (a * 180) / Math.PI, k = Math.round(deg / 11.25), off = Math.abs(deg - k * 11.25) * (Math.PI / 180) * size * Math.max(0.12, Math.cos(a)), thick = k % 2 ? 0.75 : 1.9;
    if (p < 1.44 && off < thick && !(k % 2 && p > 1.12)) return hex(k % 2 ? '#5a4326' : deg - k * 11.25 < 0 === (a < 0) ? '#a37c42' : '#4a3520');
    const ring = [0.02, 0.26, 0.52, 0.8, 1.1, 1.36].map((q) => (p - q) * TALL * Math.cos(q)); if (ring.some((d) => Math.abs(d) < 1.1)) return hex(ring.some((d) => d > 0 && d < 1.1) ? '#b98d4c' : '#4a3520');
    if (p > 1.44) return hex(p > 1.5 ? '#ecca86' : '#8a672f'); // the boss that holds it all together
    // Sky: dusk near the bottom, deep night above, with a pale band of far stars across it.
    const milky = clamp(1 - Math.abs(y - band(x)) / 46) * (0.45 + smooth(x / 12, y / 12, 233) * 0.9);
    const [mx, my, mr] = MOON, m = Math.hypot(x - mx, y - my), glow = clamp(1 - m / 64) ** 1.6 * 2.4;
    if (m < mr) { const bite = Math.hypot(x - mx - 7, y - my + 4); if (bite > mr - 1.5) return hex(bite < mr ? '#e9d9b4' : smooth(x / 4, y / 4, 234) > 0.68 ? '#eadcb8' : '#fff6da'); }
    const s = starry.get(`${ix},${iy}`); if (s !== undefined) return s > 0.5 ? hex('#fffbe9') : s > 0.16 ? hex('#cfcbe6') : hex('#8d8bb4');
    let v = 7.4 * (1 - up) ** 1.7 + glow + milky * 1.5; const pane = noise(k, Math.floor(p * 3.9), 235); v += (pane - 0.5) * 0.5; // each pane is a little different
    const lit = pick(NIGHT, v, ix, iy); // a few panes catch the light of the lamps far below
    return pane > 0.8 && ((x + y * 0.8 + 900) % 58) < 7 && grid(ix, iy) > -0.05 ? mix(lit, 0xffd9a0, 0.16) : lit;
  });
  // The ring it stands on: a moulded brass and wood band that follows the curve.
  sc.thing(() => sc.paint(MID - R - 8, Y - 10, MID + R + 8, Y + DEEP + 16, M.wood, (x, y) => {
    const u = (x - MID) / (R + 6); if (Math.abs(u) >= 1) return null; const j = y - (Y + DEEP * Math.sqrt(1 - u * u)); if (j < 0 || j > 12) return null;
    const turn = Math.asin(u) * 30; return j < 1.3 ? [M.brass, 2.8] : j < 2.6 ? [M.brass, 0.6] : j < 3.6 ? -1.4 : j < 8.4 ? (Math.abs(((turn % 1) + 1) % 1 - 0.5) < 0.16 ? 1.9 : 0.5) : j < 9.6 ? 1.8 : -0.8;
  }));
}
