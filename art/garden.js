// The garden, seen from the open window. One picture for every season and time of day.
import { noise, hex, mix } from './pixel.js';
import { M } from './colors.js';
import { Scene, TOP, THING, W, clamp, ease, smooth, pick, grid, grainX } from './scene.js';
import { SKIES, land, leaves, flowers, bark, snow, tones, tint } from './outside.js';

export const TALL = 956, SILL = 858;
const GATE = [262, 306], HEDGE = [446, 506]; // the opening in the hedge, and where the hedge begins and ends
export const LANTERNS = [[214, 566, 1], [352, 742, 1.7]]; // x, y of the light, and how large

// Leaves and bushes are built from round clumps, each lit from above. Returns how far from its middle and how light.
function clump(x, y, size, seed) {
  x += (smooth(x / 7, y / 7, seed + 4) - 0.5) * size * 1.1; y += (smooth(x / 6, y / 8, seed + 5) - 0.5) * size * 0.9; // uneven, as leaves are
  let best = -9, lit = 0; const cx = Math.floor(x / size), cy = Math.floor(y / size);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = cx + i, b = cy + j, px = (a + 0.2 + noise(a, b, seed) * 0.6) * size, py = (b + 0.2 + noise(a, b, seed + 1) * 0.6) * size, r = size * (0.62 + noise(a, b, seed + 2) * 0.3), d = 1 - Math.hypot(x - px, y - py) / r + b * 0.02 + noise(a, b, seed + 3) * 0.12; if (d > best) { best = d; lit = -((y - py) * 0.85 + (x - px) * 0.35) / r; } }
  return [best, lit];
}
const path = (y) => { const t = clamp((y - 498) / 380); return [284 - 92 * ease(t * 1.05) + Math.sin(t * 5.2) * 26 * t, 12 + 64 * t ** 1.25]; }; // the middle of the path and half its width

export function garden(outside) {
  const sc = new Scene(W, TALL, 1), { season, time } = outside, sky = SKIES[time], [far, hills, trees, hedge, lawn] = land(outside), leaf = leaves(outside), bloom = flowers(outside), wood = bark(outside), white = snow(outside), stone = tones('#b7a78f', time), night = time === 'night', winter = season === 'winter', autumn = season === 'autumn', all = (fn) => sc.shine(0, 0, W, TALL, fn);
  const sun = time === 'evening' ? [306, 366, 21] : time === 'morning' ? [330, 330, 17] : null, moon = night ? [322, 150, 21] : null, haze = hex(night ? '#7f97d6' : time === 'evening' ? '#ffcf86' : '#fff4d8');

  // ---- sky and far hills
  const clouds = []; for (let k = 0; k < 9; k++) { const x = noise(k, 1, 300) * 460 - 10, y = 70 + k * 34 + noise(k, 2, 300) * 14, wide = 60 - k * 4; for (let j = 0; j < 5; j++) clouds.push([x + (j - 2) * wide * 0.34, y - (j === 2 ? 5 : j % 2 ? 2 : 0), wide * (0.34 + noise(k, j, 301) * 0.16), 7.4 - k * 0.5]); }
  sc.shine(0, 0, W, 470, (x, y, ix, iy) => {
    const d = sun ? Math.hypot(x - sun[0], y - sun[1]) : 1e3; let v = (y / 420) ** 1.1 * (time === 'day' ? 6.4 : 7.4) + (sun ? 3 * clamp(1 - d / 190) ** 1.5 : 0); if (sun && d < sun[2]) return hex(d < sun[2] - 2.2 ? '#fffdf2' : '#fff3cc');
    if (moon) { const m = Math.hypot(x - moon[0], y - moon[1]); if (m < moon[2] && Math.hypot(x - moon[0] - 10, y - moon[1] + 6) > moon[2] - 2) return hex(m > moon[2] - 1.6 ? '#e6dfc8' : smooth(x / 5, y / 5, 302) > 0.66 ? '#efe5c8' : '#fff8e0'); v += 2.3 * clamp(1 - m / 96) ** 1.7; const s = noise(ix, iy, 303); if (s > 0.9972 && y < 400) return hex(s > 0.9989 ? '#ffffff' : '#a9b1d4'); }
    let cloud = -9; for (const [cx, cy, rx, ry] of clouds) { const nx = (x - cx) / rx, ny = (y - cy) / ry; if (ny < 0.55 && nx * nx + ny * ny < 1) cloud = Math.max(cloud, -ny); }
    return cloud > -9 ? pick(sky, v + (time === 'day' ? 3 : night ? 1.2 : 1.7) + cloud * 1.1, ix, iy) : pick(sky, v, ix, iy);
  });
  const ridge = (n) => (x) => [388 + Math.sin(x / 52) * 13 + Math.sin(x / 19) * 3, 410 + Math.sin(x / 71 + 2) * 12 + Math.sin(x / 23) * 3, 430 - Math.abs(Math.sin(x / 15)) * 9 - smooth(x / 6, 1, 304) * 9][n];
  [far, hills, trees].forEach((r, n) => { const top = ridge(n); sc.shine(0, 360, W, 470, (x, y, ix, iy) => { const j = y - top(x); if (j < 0) return null; const near = sun ? clamp(1 - Math.abs(x - sun[0]) / 170) : 0, v = (n === 2 ? 1.6 : 2.6) + (j < 2 ? 1.3 : 0) + near * 1.2 - j / 60 + (n === 2 ? (smooth(x / 5, y / 4, 305) - 0.5) * 1.8 : 0) + (winter && n === 2 && j < 3 ? 2 : 0); return mix(pick(r, v, ix, iy), haze, [0.34, 0.2, 0.1][n] * (night ? 0.5 : 1)); }); });

  // ---- lawn, path and pond
  sc.shine(0, 494, W, SILL + 8, (x, y, ix, iy) => {
    const t = (y - 494) / 364, [px, half] = path(y), u = (x - px) / half, blade = noise(ix >> 1, iy, 306), rough = (smooth(x / (10 + t * 26), y / (4 + t * 10), 307) - 0.5) * 1.8, shade = -1.7 * clamp(1 - Math.hypot((x - 118) / (170 + t * 60), (y - 672) / 66)) - 1.2 * clamp(1 - (y - 494) / 16);
    const loose = Math.abs(u) > 0.9 && noise(Math.floor(x / 5), Math.floor(y / 6), 308) > 0.45; if (Math.abs(u) < 1 && !loose) { // stepping stones, larger as they come closer
      const s = 7 + t * 24, row = Math.floor(Math.log(1 + (y - 494) / 30) * 9), a = (x - px) / (s * 1.5) + (row & 1) * 0.5 + 9, i = Math.floor(a), f = a - i, e = Math.log(1 + (y - 494) / 30) * 9 - row, joint = f < 0.09 || e < 0.14;
      if (winter) return smooth(x / 9, y / 6, 310) > 0.5 || joint ? pick(white, 2.5 + (joint ? -0.5 : 0) + shade, ix, iy) : pick(tones('#9d9fa6', time), 3 + (noise(i, row, 309) - 0.5) + shade, ix, iy); if (joint) return pick(lawn, 1 + shade, ix, iy); return pick(stone, 2.5 + (noise(i, row, 309) - 0.5) * 1.3 + (e < 0.28 ? 0.9 : 0) - (e > 0.88 ? 0.9 : 0) + (smooth(x / 3, y / 3, 311) - 0.5) + shade * 0.8, ix, iy);
    }
    if (winter) return pick(white, 3.3 + rough * 0.7 + shade * 0.8 + (blade > 0.985 ? 1 : 0), ix, iy);
    return pick(lawn, 2.6 + rough + shade + (blade > 0.86 ? 0.9 : blade < 0.1 ? -0.8 : 0) + (Math.abs(u) < 1.12 ? -0.9 : 0), ix, iy);
  });
  const pond = [372, 642, 96, 25]; sc.shine(262, 608, W, 676, (x, y, ix, iy) => {
    const nx = (x - pond[0]) / pond[2], ny = (y - pond[1]) / pond[3], d = Math.hypot(nx, ny), rock = noise(Math.floor(Math.atan2(ny, nx) * 9), 1, 312) * 0.05; if (d > 1.13 + rock) return null;
    if (d > 0.98) { const k = (Math.atan2(ny, nx) * 9 + 40) % 1; return pick(winter && y < pond[1] + 20 ? white : stone, (k < 0.12 ? 0.4 : 2.6) + (ny < 0 ? 0.6 : -0.3) - (d < 1.02 ? 1.4 : 0) + (winter ? 1 : 0), ix, iy); }
    if (winter) return pick(white, 2.2 + (smooth(x / 16, y / 4, 313) - 0.5) * 2 + (Math.abs(smooth(x / 9, y / 5, 314) - 0.5) < 0.02 ? 1.8 : 0), ix, iy); // ice
    const ripple = Math.sin(y * 1.9 + Math.sin(x / 13) * 2) > 0.72; let c = pick(sky, 7.6 - (y - 616) / 8 + (ripple ? 1.2 : 0) - (ny < -0.6 ? 2.6 : 0), ix, iy); if (sun && Math.abs(x - sun[0] - 34 + (noise(iy, 1, 334) - 0.5) * 9) < 3 + noise(iy >> 1, 2, 334) * 13) c = mix(c, 0xfff2c4, 0.55); return mix(c, hex('#1d3a3a'), night ? 0.2 : 0.26);
  });
  if (!winter) for (let k = 0; k < 7; k++) { const x = 306 + noise(k, 1, 315) * 110, y = 632 + noise(k, 2, 315) * 22, r = 5 + noise(k, 3, 315) * 4; sc.shine(x - r, y - r / 2, x + r, y + r / 2, (px, py, ix, iy) => { const a = Math.atan2(py - y, px - x); return Math.hypot((px - x) / r, (py - y) / (r * 0.4)) < 1 && Math.abs(a + 0.9) > 0.3 ? pick(autumn ? leaf : hedge, 3 + (py < y ? 1 : -0.4), ix, iy) : null; }); if (season === 'summer' && k % 2) sc.shine(x - 2.5, y - 5, x + 2.5, y, (px, py) => (Math.hypot((px - x) / 2.5, (py - y + 2.5) / 2.5) < 1 ? hex(night ? '#8a7f9c' : py < y - 2.6 ? '#fff0f4' : '#f2b3c6') : null)); }

  // ---- hedge with a gate, and a border of flowers
  const wall = (x) => HEDGE[0] + Math.sin(x / 31) * 1.6 - (x > GATE[0] - 14 && x < GATE[1] + 14 ? 15 * Math.sqrt(clamp(1 - ((x - 284) / 37) ** 2)) : 0);
  sc.shine(0, HEDGE[0] - 22, W, HEDGE[1] + 6, (x, y, ix, iy) => {
    const top = wall(x), [d, lit] = clump(x, y, 9, 316); if (y < top + (d < 0.35 ? 2.5 : 0)) return null; const open = x > GATE[0] && x < GATE[1], arc = 474 - 20 * Math.sqrt(clamp(1 - ((x - 284) / 22) ** 2)); if (open && y > arc) return null; if (y > HEDGE[1] - 2 + noise(ix >> 2, 3, 317) * 6) return null;
    const j = y - top; if (winter && j < 5 + noise(ix >> 2, 1, 318) * 5) return pick(white, 3.4 + (j < 2 ? 1 : -j * 0.12), ix, iy); return winter && smooth(x / 7, y / 5, 335) > 0.66 && lit > 0 ? pick(white, 2.6, ix, iy) : pick(hedge, 2.1 + lit * 1.15 + (d < 0.16 ? -0.5 : 0) + (noise(ix >> 1, iy, 336) - 0.5) * 1.5 + (j < 4 ? 1.1 : 0) - clamp((y - 482) / 26) * 1.3, ix, iy);
  });
  sc.shine(GATE[0], 454, GATE[1], 502, (x, y) => { // a low wooden gate, with the meadow behind it
    const u = (x - GATE[0]) / (GATE[1] - GATE[0]), arc = 474 - 20 * Math.sqrt(clamp(1 - ((x - 284) / 22) ** 2)); if (y < arc) return null; const picket = (x - GATE[0]) % 6.3, top = 478 - 4 * Math.sin(u * Math.PI);
    if (y > top + (Math.abs(picket - 2.4) > 1.6 ? 1 : 0) && picket < 4.8) return winter && y < top + 2.4 ? white[4] : wood[picket < 1.2 ? 5 : picket > 3.8 ? 2 : 4]; if (Math.abs(y - 484) < 1.2 || Math.abs(y - 495) < 1.2) return wood[3]; return mix((y < 480 ? hills : winter ? white : lawn)[y < 480 ? 4 : 3], haze, 0.22);
  });
  const stem = hedge[3], blossom = (x, y, r, c) => sc.shine(x - r, y - r, x + r, y + r, (px, py) => { const d = Math.hypot(px - x, py - y) / r; return d > 1 ? null : d < 0.36 ? tint('#f6d36a', time) : c[py < y ? 5 : 3]; });
  if (!winter) for (let k = 0; k < 120; k++) { const x = noise(k, 1, 319) * W, y = 499 + noise(k, 2, 319) * 15; if (Math.abs(x - 284) < 30) continue; if (!autumn || k % 4 === 0) { sc.shine(x, y - 4, x + 1, y + 4, () => stem); blossom(x + 0.5, y - 5, 1.6 + noise(k, 3, 319), bloom[k & 3]); } }
  else for (let k = 0; k < 9; k++) { const x = noise(k, 1, 320) * W, r = 9 + noise(k, 2, 320) * 9; if (Math.abs(x - 284) > 34) sc.shine(x - r, 498, x + r, 514, (px, py, ix, iy) => (Math.hypot((px - x) / r, (py - 512) / 9) < 1 ? pick(white, 4 - (py - 503) * 0.12, ix, iy) : null)); }

  // ---- bench under the tree
  const seat = (x0, y0, x1, y1, v) => sc.shine(x0, y0, x1, y1, (x, y, ix, iy) => pick(wood, v + (y < y0 + 1.2 ? 1.6 : y > y1 - 1.2 ? -1.4 : 0) + (smooth(x / 9, y / 1.4, 321) - 0.5), ix, iy)); for (const x of [150, 196]) { seat(x, 622, x + 4, 654, 1.4); seat(x + 3, 590, x + 6, 626, 1.8); }
  for (const y of [592, 601, 610]) seat(148, y, 206, y + 6, 3); seat(144, 622, 208, 628, 3.6); if (winter) for (const y of [589, 619]) sc.shine(146, y, 207, y + 4, (x, yy, ix) => (yy > y + 1.6 - noise(ix >> 2, y, 322) * 1.8 ? white[yy < y + 2 ? 5 : 4] : null));

  // ---- the old tree
  const trunk = (y) => [96 - (668 - y) * 0.03 + Math.sin(y / 46) * 4, 13 + ((y - 380) / 290) ** 3 * 17], limbs = [[98, 420, 40, 300, 9, 4], [94, 400, 150, 270, 9, 4], [96, 420, 98, 230, 10, 3], [64, 352, 4, 288, 5, 2], [128, 330, 206, 292, 5, 2], [98, 300, 60, 196, 4, 2], [98, 290, 140, 186, 4, 1.6], [150, 270, 178, 206, 3.4, 1.4], [40, 300, 22, 214, 3.4, 1.4], [206, 292, 236, 262, 2, 1], [178, 300, 196, 250, 2, 1], [140, 186, 156, 140, 1.8, 0.9], [60, 196, 38, 140, 1.9, 0.9], [98, 230, 104, 134, 2.8, 1], [22, 214, 6, 160, 1.6, 0.8], [178, 206, 206, 168, 1.6, 0.8], [104, 180, 84, 130, 1.4, 0.7], [104, 170, 126, 124, 1.4, 0.7]];
  const limbAt = (x, y) => { let best = null; for (const [ax, ay, bx, by, r1, r2] of limbs) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), r = r1 + (r2 - r1) * t, d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < r && (best === null || d / r < best[0])) best = [d / r, (x - ax - dx * t) / r]; } return best; };
  sc.shine(0, 120, 250, 676, (x, y, ix, iy) => {
    let u; if (y > 384) { const [cx, half] = trunk(y), root = y > 640 ? (y - 640) * 0.5 * (1 + Math.sin(x / 5)) * 0.6 : 0; u = (x - cx) / (half + root); if (Math.abs(u) > 1 || y > 664 + Math.sin(x / 4) * 4) u = undefined; } if (u === undefined) { const l = limbAt(x, y); if (!l) return null; u = l[1]; }
    if (winter && !limbAt(x, y - 2.4) && y < 384 && noise(ix >> 1, 7, 323) > 0.2) return white[4]; return pick(wood, 2.3 + (sun ? u * 1.4 : -u * 1.1) + (smooth(x / 2.4, y / 20, 324) - 0.5) * 2.6 - (y > 648 ? 0.7 : 0), ix, iy);
  });
  const crown = [[92, 232, 84], [30, 262, 62], [160, 250, 62], [60, 172, 58], [128, 168, 60], [206, 284, 38], [4, 310, 44], [96, 130, 44], [186, 206, 40], [232, 268, 22], [20, 200, 46], [58, 318, 34], [146, 306, 34]];
  if (!winter) sc.shine(0, 80, 258, 366, (x, y, ix, iy) => {
    let best = -9, side = 0; for (const [cx, cy, r] of crown) { const d = 1 - Math.hypot(x - cx, (y - cy) * 1.1) / r; if (d > best) { best = d; side = ((sun ? 0.7 : -0.25) * (x - cx) - (sun ? 0.15 : 0.7) * (y - cy)) / r; } } const [d, lit] = clump(x, y, 12, 325), edge = best + (d - 0.55) * 0.3; if (edge < 0.03) return null; if (edge < 0.4 && noise(Math.floor(x / 7), Math.floor(y / 6), 326) > 0.9 && d < 0.42) return null;
    const speck = noise(ix >> 1, iy >> 1, 327); const big = clump(x + 40, y, 27, 337)[1]; return pick(leaf, 2.2 + side * 1.3 + lit * 0.85 + big * 0.9 - (d < 0.16 ? 0.7 : 0) + (speck > 0.84 ? 1.1 : speck < 0.18 ? -0.9 : 0), ix, iy);
  });
  if (season === 'spring' || autumn) for (let k = 0; k < (autumn ? 420 : 260); k++) { const x = noise(k, 1, 328) * (autumn ? 400 : 300), y = 560 + noise(k, 2, 328) ** 0.8 * 250, c = leaf[2 + (k % 4)]; sc.shine(x, y, x + 1 + (y > 640) + (y > 740), y + 1 + (y > 700), () => c); if (autumn && k % 3 === 0) { const a = 290 + noise(k, 4, 328) * 140, b = 625 + noise(k, 5, 328) * 34; sc.shine(a, b, a + 2, b + 1, () => c); } } // what has already fallen
  if (winter) for (let k = 0; k < 13; k++) { const t = k / 12, x = 250 - t * 86 + (k & 1) * 5, y = 545 + t * 90, s = 1 + t * 1.2; sc.shine(x, y, x + 2 * s, y + s, () => white[1]); sc.shine(x + 0.2, y - s * 1.2, x + 0.2 + s * 0.8, y - s * 0.5, () => white[2]); } // paw prints in the snow

  // ---- lanterns along the path, lit when it is dark
  const lit = time === 'evening' || night; for (const [x, y, s] of LANTERNS) {
    const iron = tones('#3c3631', time); sc.shine(x - 1.2 * s, y + 5 * s, x + 1.2 * s, y + 36 * s, (px) => iron[px < x ? 4 : 2]); sc.shine(x - 4 * s, y + 35 * s, x + 4 * s, y + 37 * s, () => iron[2]);
    sc.shine(x - 5 * s, y - 9 * s, x + 5 * s, y + 6 * s, (px, py) => { const u = Math.abs(px - x) / s, v = (py - y) / s; if (v < -4) return u < (v + 9) * 0.95 ? (winter && v < -5.4 ? white[4] : iron[3]) : null; if (v > 4.4) return u < 4.6 ? iron[3] : null; if (u > 4) return null; if (u > 3.1 || u < 0.35 * (1 / s)) return iron[2]; return lit ? hex(Math.hypot(u, v) < 2.4 ? '#fff6d2' : '#ffc869') : mix(sky[6], 0xffffff, 0.2); });
    if (lit) sc.box(x - 46 * s, y - 40 * s, x + 46 * s, y + 52 * s, (px, py, i, ix, iy) => { const g = clamp(1 - Math.hypot(px - x, (py - y) * 0.9) / (44 * s)) ** 1.8, q = Math.floor(g * 5 + 0.5 + grid(ix, iy) * 0.9); if (q > 0 && sc.own[i] >= 0) sc.own[i] = mix(sc.own[i], 0xffb84f, q * (night ? 0.12 : 0.08)); });
  }

  // ---- flowers close to the window
  const close = (x0, x1, seed) => { for (let k = 0; k < 26; k++) { const x = x0 + noise(k, 1, seed) * (x1 - x0), h = 22 + noise(k, 2, seed) * 46, y = SILL + 4, bend = (noise(k, 3, seed) - 0.5) * 16; sc.shine(x - 10, y - h, x + 18, y, (px, py) => { const t = (y - py) / h; return Math.abs(px - x - bend * t * t) < 0.9 ? hedge[2 + (k & 1)] : Math.abs(t - 0.4) < 0.1 && Math.abs(px - x - 4 - bend * t * t) < 4 * (1 - Math.abs(t - 0.4) * 9) ? hedge[4] : null; }); if (!autumn || k & 1) { const r = 3.4 + noise(k, 4, seed) * 2.6, bx = x + bend, by = y - h, c = bloom[k & 3]; sc.shine(bx - r, by - r, bx + r, by + r, (px, py, ix, iy) => { const a = Math.atan2(py - by, px - bx), d = Math.hypot(px - bx, py - by) / r; if (d < 0.3) return tint('#f6cf5a', time); return d < 0.74 + 0.26 * Math.cos(a * 5 + k) ? pick(c, 3.4 - (py - by) * 0.3 - d * 0.6, ix, iy) : null; }); } } };
  if (!winter) { close(18, 128, 330); close(312, 424, 331); } else for (const [x, r] of [[40, 70], [400, 80], [120, 40]]) sc.shine(x - r, SILL - 30, x + r, SILL + 4, (px, py, ix, iy) => { const d = Math.hypot((px - x) / r, (py - SILL - 6) / 34); return d < 1 ? pick(white, 4.6 - d * 1.2 - (px - x) / r * 0.6, ix, iy) : null; });

  // ---- the window sill, and the frame at the sides
  sc.rect(0, SILL, W, TALL - SILL, M.wood, (x, y) => { const j = y - SILL; return (j < 2 ? 2.6 : j < 5 ? 1.6 : j < 40 ? 1.1 - j * 0.02 : j < 43 ? -1.6 : -0.6) + grainX(x, y, 332, 40, 2) * 1.1; }, TOP); if (winter) sc.shine(0, SILL - 3, W, SILL + 7, (x, y, ix, iy) => (y > SILL - 1 - smooth(x / 14, 2, 333) * 3 && y < SILL + 2 + smooth(x / 9, 3, 333) * 5 ? pick(white, y < SILL + 1 ? 5 : 3.6, ix, iy) : null));
  for (const [x, flip] of [[0, 1], [W - 14, -1]]) sc.rect(x, 0, 14, SILL + 3, M.wood, (px) => { const j = flip > 0 ? 14 - (px - x) : px - x; return j < 1.4 ? 2 : j < 4 ? 0.6 : j < 5 ? -1.6 : 0.2; }, THING);
  const base = { morning: 4, day: 4.6, evening: 4.2, night: 2.2 }[time]; return sc.develop((x, y) => base - (x < 14 || x > W - 14 ? 0.8 : 0) - Math.abs(x - 220) / 300 - Math.max(0, y - 900) / 60);
}
