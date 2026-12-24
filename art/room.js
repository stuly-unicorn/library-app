// The main hall at golden hour. It starts as one small room with a single shelf, and grows with the number of books.
// Everything is placed in points on a 440 x 956 picture, a little larger than any iPhone. The edges get cropped.
import { noise, hex, mix } from './pixel.js';
import { M, SKY, LAMP } from './colors.js';
import { Scene, WALL, TOP, THING, W, EYE, MID, clamp, ease, smooth, pick, haze, within, grid, grainX, grainY } from './scene.js';
import { drawBook, ribbon } from './books.js';
import { roomAt, arrange } from './shelf.js';
import { rug, ladder, ornament } from './extras.js';
import { dome } from './dome.js';
import { aisles, stoneFloor, columns, chandelier, chandelierLight, flameGlow } from './grand.js';
import { QUIET, SKIES, DAYLIGHT, land, leaves as leafTones, flowers, bark as barkTones, snow } from './outside.js';
import { bookcases, shelveUpstairs, balcony, lamps } from './upstairs.js';

export { W };
export const H = 956;
export const SCALE = 1; // art pixels per point: 3 screen pixels on a 3x iPhone. Chosen over 1.5 in the look test.

const FLOOR = 640;                     // where the back wall ends
const SUN = [145, 362], FOOT = [146, EYE]; // the sun, and the point on the horizon under it
const LIGHT = [332, 588];              // the lamp
const PANE = [52, 200];                // left and right side of the window glass
const TABLE = [[134, 656], [368, 656], [406, 716], [98, 716]];

const TAU = Math.PI * 2, away = (y, wall) => (y - EYE) / (wall - EYE); // how much nearer than the back wall
const arch = (x, y, x0, y0, w, bottom, grow = 0) => { const r = w / 2, cx = x0 + r, cy = y0 + r; return y >= cy ? Math.abs(x - cx) <= r + grow && y < bottom + grow : Math.hypot(x - cx, y - cy) <= r + grow; };
const depthIn = (x, y, x0, y0, w) => { const r = w / 2, cx = x0 + r, cy = y0 + r; return y >= cy ? r - Math.abs(x - cx) : r - Math.hypot(x - cx, y - cy); };

// Invented books, only for looking at. None of these are real notes.
export const SAMPLES = [
  { id: 4, type: 'said', size: 0.55 }, { id: 11, type: 'cute', size: 0.2 }, { id: 23, type: 'funny', size: 0.8 }, { id: 31, type: 'other', size: 0.35 }, { id: 45, type: 'cute', size: 0.6 },
  { id: 52, type: 'said', size: 0.1 }, { id: 68, type: 'other', size: 0.7 }, { id: 74, type: 'funny', size: 0.25 }, { id: 87, type: 'cute', size: 0.45 },
];

// books: from oldest to newest, each { id, type, size }. The options are what can move:
// breath 0 to 1 and eyes 0 to 2 for the cat, flicker -1 to 1 for the lamp, and `part` to draw one area only.
export function drawRoom({ scale = SCALE, books = SAMPLES, stage = 0, breath = 0, eyes = 0, flicker = 0, part = null, outside = QUIET } = {}) {
  const day = DAYLIGHT[outside.time];
  const room = roomAt(stage), sc = new Scene(W, tall(stage), scale, part, room.high), aisle = arrange(books, room);
  walls(sc, room); if (room.grand) stoneFloor(sc, FLOOR, H); else floor(sc); if (room.rug) rug(sc, MID, EYE); if (room.dome) dome(sc); if (room.balcony) { bookcases(sc, room); shelveUpstairs(sc, aisle); }
  windowView(sc, room.window, outside); windowFrame(sc, room.window); curtains(sc, room.window, day); if (room.grand) columns(sc); seat(sc); cat(sc, breath, eyes);
  cabinet(sc, room, books.length); shelve(sc, room, aisle.filter((s) => s.k === 1)); if (room.balcony) balcony(sc, room); if (room.ladder) ladder(sc, room.ladder); if (room.grand) chandelier(sc);
  sunOnFloor(sc, day); table(sc, day); onTable(sc, flicker);
  const more = room.balcony ? [...lamps(room), ...(room.grand ? chandelierLight : [])] : [], lit = more.length ? (x, y, kind) => { let v = light(x, y, kind, day); if (y < 230) for (const [lx, ly, far, bright] of more) { const d = Math.hypot(x - lx, y - ly); if (d < far) v += bright * (1 - d / far) ** 1.3; } return v; } : (x, y, kind) => light(x, y, kind, day);
  const picture = sc.develop(flicker ? (x, y, kind) => lit(x, y, kind) + flicker * 0.34 * clamp(1 - Math.hypot(x - LIGHT[0], (y - LIGHT[1]) * 0.86) / 140) : lit);
  air(picture, scale, day); if (room.grand) haze(picture, scale, 60, -130, 380, 70, hex('#ffc67a'), flameGlow, { steps: 5, most: 0.34 });
  picture.oy += Math.round(room.high * scale); // from here on, counted from the top of the picture
  return picture;
}
export const tall = (stage) => H + roomAt(stage).high; // how tall the whole picture of a room is
// The areas that move, with room for everything they touch, and the areas where books stand. Heights as in the first room.
export const CAT = [98, 470, 200, 526], LAMP_GLOW = [192, 424, W, 752];
export const shelfAreas = (stage) => { const r = roomAt(stage), out = [[r.x - 6, r.top - 8, r.x + r.w + 6, r.shelves.at(-1) + 40]]; if (r.balcony) out.push([0, 0, W, 162]); return out; };

// ---- light ---------------------------------------------------------------------

function light(x, y, kind, day) {
  // The room is dim, and darker toward the corners.
  const edge = Math.hypot((x - 210) / 330, (y - 480) / 560); let v = 3 + day.base - 1.35 * ease(edge * 1.05 - 0.2);
  // The lamp: a wide glow, with brighter pools above and below the shade.
  const dx = x - LIGHT[0], dy = y - LIGHT[1], d = Math.hypot(dx, dy * 0.86);
  v += 3.3 * clamp(1 - d / 300) ** 1.7;
  if (kind === WALL) { const open = dy < 0 ? 26 + -dy * 0.62 : 40 + dy * 0.75; v += 1.1 * clamp((open - Math.abs(dx)) / 26) * clamp(1 - d / 210); }
  if (kind === TOP) v += 2.4 * clamp(1 - Math.hypot(dx / 105, (y - 694) / 40)) ** 0.8 * (y > 640 && y < 730 ? 1 : 0);
  // Daylight spilling in around the window.
  v += day.glow * clamp(1 - Math.hypot((x - 126) / 210, (y - 330) / 300)) ** 1.1;
  return v;
}

// Which part of the window's sunlight lands on a flat surface. `wall` is where that surface would meet the back wall.
function sunbeam(x, y, wall, rows) {
  const k = away(y, wall), at = FOOT[0] + (x - FOOT[0]) / k; if (at < PANE[0] + 3 || at > PANE[1] - 3) return 0;
  if (Math.abs(at - 126) < 3.4 || Math.abs(at - 89) < 1.3 || Math.abs(at - 163) < 1.3) return 0;
  for (const [y0, thick] of rows) if (Math.abs(y - y0) < thick) return 0;
  return 1;
}

// ---- the empty room ------------------------------------------------------------

function walls(sc, room) {
  const CEIL = room.ceil, high = -room.high;
  sc.rect(0, high, W, FLOOR - high, M.wall, (x, y) => -0.25 + (smooth(x / 60, y / 80, 3) - 0.5) * 0.5 + (smooth(x / 9, y / 9, 4) - 0.5) * 0.25, WALL);
  if (CEIL !== undefined) { // boards running into the room, with heavy beams between them
    sc.rect(0, high, W, CEIL - high, M.walnut, (x, y) => { const k = (EYE - CEIL) / (EYE - y), wx = MID + (x - MID) * k, b = ((wx + 500) % 21); return (b < 1.1 ? -2.2 : -0.7) + grainY(wx, k * 160, 6, 30, 3) * 0.7; }, WALL);
    for (let i = -2; i <= 2; i++) {
      const c = MID + i * 104, near = (x, y) => MID + (x - MID) * ((EYE - y) / (EYE - CEIL)), a = c - 11, b = c + 11, side = c < MID ? 1 : -1;
      sc.poly([[near(a, CEIL), CEIL], [near(b, CEIL), CEIL], [near(b, high), high], [near(a, high), high]], M.walnut, (x, y) => 0.5 + grainY(MID + (x - MID) * ((EYE - CEIL) / (EYE - y)), y, 8, 40, 2) * 0.8, WALL);
      const e = side > 0 ? b : a; sc.poly([[near(e, CEIL), CEIL], [near(e + side * 7, CEIL), CEIL], [near(e + side * 7, high), high], [near(e, high), high]], M.walnut, -1.7, WALL);
      sc.line(near(e, CEIL), CEIL, near(e, high), high, M.walnut, 1.5, WALL);
    }
    // Moulding along the top of the wall.
    sc.rect(0, CEIL - 6, W, 18, M.walnut, (x, y) => { const j = y - (CEIL - 6); return (j < 3 ? 0.6 : j < 5 ? -1 : j < 11 ? 1 - (j - 5) * 0.28 : j < 13 ? -1.2 : j < 16 ? 0.5 : -1.6) + grainX(x, y, 12) * 0.3; }, WALL);
    sc.shade(0, CEIL + 12, W, CEIL + 34, (x, y) => -1.1 * (1 - (y - CEIL - 12) / 22));
  }
  // Skirting board.
  sc.rect(0, FLOOR - 24, W, 24, M.walnut, (x, y) => { const j = y - (FLOOR - 24); return (j < 2 ? 1.3 : j < 4 ? -0.8 : j < 19 ? 0 : j < 20.5 ? -1.4 : 0.5) + grainX(x, y, 14) * 0.5; }, WALL);
}

function floor(sc) {
  sc.rect(0, FLOOR, W, H - FLOOR, M.floor, (x, y) => {
    const k = away(y, FLOOR), wx = (x - MID) / k + 700, n = Math.floor(wx / 25), f = wx - n * 25, z = 100 / k, tone = (noise(n, 2, 9) - 0.5) * 1.1;
    const gap = 0.55 / k; if (f < gap + 0.35) return -2.2;
    const joint = ((z + noise(n, 5, 9) * 30) % 30); if (joint < 0.5 / k) return -1.9; // where two boards meet end to end
    if (joint > 1.2 && joint < 1.2 + 0.9 / k && (Math.abs(f - 5) < 0.9 || Math.abs(f - 20) < 0.9)) return -1.4; // nail heads
    return 0.1 + tone + (smooth(f / 1.8 + n * 9, z / 5, n + 20) - 0.5) * 1.5 + (f < gap + 1.3 ? 0.7 : 0);
  }, TOP);
  sc.shade(0, FLOOR, W, FLOOR + 26, (x, y) => -1.6 * (1 - (y - FLOOR) / 26));
  sc.shade(0, 800, W, H, (x, y) => -1.1 * ease((y - 820) / 130)); // calm and dark where the buttons go
}

function sunOnFloor(sc, day) {
  sc.shade(0, 676, W, H, (x, y, ix, iy) => { const e = sunbeam(x, y, FLOOR, [[742, 3], [846, 4.5]]); return e && x < 330 ? day.floor * clamp((y - 688) / 12) * (1 - ease((y - 850) / 130) * 0.4) : 0; });
}

// ---- window --------------------------------------------------------------------

// The colours of the view. The quiet evening is the one from the first picture.
function scenery(outside) {
  const { season, time } = outside, night = time === 'night';
  if (!season && time === 'evening') return {
    near: [['#dc9a63', '#f3b56c'], ['#a86c50', '#d18a58'], ['#5f4c39', '#a8763f'], ['#333524', '#7b6a32']].map((p) => p.map(hex)), bark: hex('#35281f'), leaves: ['#2b2f21', '#3d402a', '#5f5930', '#96793b', '#d6a350'].map(hex),
    petals: [['#e79a86', '#f9d3ae'], ['#f3dcae', '#fff3d0'], ['#c96a74', '#eda58f'], ['#e9ab5c', '#ffdb8e']].map((p) => p.map(hex)), stem: hex('#56602f'), sun: [SUN[0], SUN[1], 11, 3], cloud: 1.5,
  };
  const [far, hills, trees, hedge] = land(outside), dim = time === 'evening' || night ? 1 : 0, two = (r, v) => [r[v], r[v + 2]], leaf = leafTones(outside), white = snow(outside);
  return {
    near: [two(far, 3), two(hills, 3 - dim), two(trees, 2 - dim), season === 'winter' ? [white[2], white[4]] : two(hedge, 2 - dim)], bark: barkTones(outside)[1], leaves: time === 'evening' ? leaf.slice(0, 5) : leaf.slice(1), white: season === 'winter' ? white : null,
    petals: flowers(outside).map((r) => [r[3], r[5]]), stem: hedge[3], sun: time === 'day' || night ? null : time === 'morning' ? [170, 368, 9, 2.4] : [SUN[0], SUN[1], 11, 3], cloud: time === 'day' ? 3.4 : night ? 1.1 : 1.6, moon: night,
  };
}

function windowView(sc, top, outside) {
  const { season, time } = outside, c = scenery(outside), ramp = SKIES[time], [sx, sy, sr, shine] = c.sun ?? [145, 362, 0, 0], never = sc.id; sc.id = GLASS;
  const hill = [
    (x) => 396 + Math.sin(x / 19) * 6 + Math.sin(x / 7.3) * 1.6, (x) => 412 + Math.sin(x / 27 + 2) * 7 + Math.sin(x / 9) * 1.2,
    (x) => 424 - Math.abs(Math.sin(x / 8.5)) * 6 - smooth(x / 4, 1, 31) * 5, (x) => 444 - Math.abs(Math.sin(x / 13 + 1)) * 5 - smooth(x / 3, 2, 32) * 4,
  ];
  const { near } = c, clouds = [[92, 214, 30, 5], [112, 209, 20, 5], [76, 219, 20, 3], [170, 262, 32, 4.5], [152, 258, 17, 4], [186, 257, 14, 4], [70, 300, 22, 3], [84, 297, 12, 3], [176, 326, 26, 2.2], [96, 344, 22, 1.8]];
  sc.shine(PANE[0], top, PANE[1], 468, (x, y, ix, iy) => {
    if (!arch(x, y, PANE[0], top, 148, 468)) return null;
    const d = c.sun ? Math.hypot(x - sx, (y - sy) * 1.05) : 1e3; let v = ((y - 150) / 250) ** 1.15 * (time === 'day' ? 6 : 7.2) + shine * clamp(1 - d / 86) ** 1.4;
    for (let k = 3; k >= 0; k--) { const top = hill[k](x); if (y >= top) return near[k][y < top + (c.white ? 3 : 1.3) || (k < 2 && d < 34 + grid(ix, iy) * 14) || (k > 1 && smooth(x / 3.2, y / 2.2, 40 + k) > 0.62 + Math.abs(x - 145) / 260 + (y - top) / 60) ? 1 : 0]; }
    if (d < sr) return hex(d < sr - 1.6 ? '#fffdf2' : '#fff6d6');
    if (c.moon) { const m = Math.hypot(x - 152, y - 296); if (m < 9 && Math.hypot(x - 156, y - 293.5) > 8) return hex(m < 7.6 ? '#fff8e0' : '#e6dfc8'); v += 2 * clamp(1 - m / 44) ** 1.6; if (noise(ix, iy, 270) > 0.9955 && y < 380) return hex(noise(ix, iy, 271) > 0.5 ? '#f4f4ff' : '#9aa4c8'); }
    for (const [cx, cy, rx, ry] of clouds) { const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny < 1) return pick(ramp, v + c.cloud + ny * (time === 'day' ? 0.9 : 1.6), ix, iy); }
    return pick(ramp, v, ix, iy);
  });
  // A tree in the garden, and flowers along the hedge.
  const { bark, leaves } = c;
  sc.shine(70, 392, 90, 446, (x, y) => { if (y > hill[3](x) + 0.5) return null; const lean = 79 + Math.sin((y - 392) / 20) * 1.6; return Math.abs(x - lean) < 2 + ((y - 392) / 40) ** 2 * 1.6 || (y < 408 && Math.abs(x - lean - (408 - y) * 0.55) < 1) ? bark : null; });
  if (season === 'winter') { // bare branches with a little snow on them
    const twigs = [[79, 398, 77, 366, 1.5], [77, 384, 62, 364, 1.1], [78, 390, 98, 366, 1.2], [77, 368, 70, 346, 1], [77, 368, 88, 344, 0.9], [66, 369, 55, 366, 0.7], [66, 369, 60, 352, 0.7], [90, 375, 104, 374, 0.7], [92, 373, 98, 354, 0.7], [72, 353, 64, 342, 0.6], [83, 355, 80, 338, 0.6], [87, 346, 95, 340, 0.6]];
    const at = (x, y) => twigs.some(([ax, ay, bx, by, r]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * t, y - ay - dy * t) < r; });
    sc.shine(PANE[0], 334, 110, 400, (x, y) => (at(x, y) ? (!at(x, y - 1.2) && noise(Math.floor(x), Math.floor(y), 272) > 0.25 ? c.white[4] : bark) : null)); sc.id = never; return;
  }
  const crown = [[74, 366, 22], [60, 380, 15], [94, 378, 15], [88, 358, 14], [66, 352, 13], [78, 390, 13], [103, 388, 8], [56, 364, 11], [79, 344, 10]];
  sc.shine(PANE[0], 326, 116, 410, (x, y, ix, iy) => {
    let best = -9, lit = 0; const rough = smooth(x / 2.6, y / 2.2, 44); for (const [cx, cy, r] of crown) { const d = 1 - Math.hypot(x - cx, (y - cy) * 1.12) / r; if (d > best) { best = d; lit = c.sun ? ((x - cx) * 0.8 + (y - cy) * 0.25) / r : (-(y - cy) * 0.8 - (x - cx) * 0.2) / r; } }
    if (best < 0.02 + (rough - 0.5) * 0.5 || (best < 0.3 && smooth(x / 3, y / 3, 45) > 0.76)) return null; // gaps where the sky shows through
    return leaves[clamp(Math.floor((time === 'evening' && !season ? 1.1 : 1.7) + lit * 1.7 + (rough - 0.5) * 2.4 + (best < 0.16 && lit > 0 ? 1 : 0)), 0, 4)];
  });
  const { petals, stem } = c, fallen = season === 'autumn';
  for (let k = 0; k < 34; k++) { const x = PANE[0] + 3 + noise(k, 1, 50) * 142, y = 448 + noise(k, 2, 50) * 15, p = petals[k & 3], big = k % 3 === 0 ? 2.4 : 1.4; if (!fallen) sc.shine(x + big / 2 - 0.5, y + big, x + big / 2 + 0.5, y + big + 6, () => stem); sc.shine(x, y, x + big, y + big, (px, py) => (py < y + big / 2 && px > x + big / 3 ? p[1] : p[0])); }
  sc.id = never; return;
}
const GLASS = 65535; // marks what is seen through the window
// The pixels of the window where the garden shows, so that snow and leaves can fall behind the bars and curtains.
export const PANES = [PANE[0], 150, PANE[1], 468];
export function glass(stage) {
  const room = roomAt(stage), [l, t, r, b] = PANES, sc = new Scene(W, tall(stage), 1, PANES, room.high); windowView(sc, room.window, QUIET); windowFrame(sc, room.window); curtains(sc, room.window, DAYLIGHT.evening); seat(sc); cat(sc);
  const w = r - l, out = new Uint8Array(w * (b - t)); for (let y = t; y < b; y++) for (let x = l; x < r; x++) out[(y - t) * w + x - l] = sc.group[(y - sc.oy) * sc.w + x - sc.ox] === GLASS ? 1 : 0; return (x, y) => x >= l && x < r && y >= t && y < b && out[(y - t) * w + x - l] === 1;
}

function windowFrame(sc, top) {
  const [a, b] = PANE, w = b - a, base = 468, mid = top + 74, bars = top > 200 ? [380] : [304, 384]; // mid: where the arch begins
  // The thickness of the wall, seen on the left because we stand to the right of the window.
  sc.paint(a, top, a + 9, base, M.cream, (x, y) => (arch(x, y, a, top, w, base) && !arch(x, y, a + 7, top - 2, w, base + 10) ? 0.4 + (x - a) * 0.25 : null), WALL);
  // Bars between the panes.
  const bar = (x0, y0, x1, y1, across) => sc.paint(x0, y0, x1, y1, M.walnut, (x, y) => { if (!arch(x, y, a, top, w, base)) return null; const t = across ? (y - y0) / (y1 - y0) : (x - x0) / (x1 - x0); return t < 0.28 ? 1.4 : t > 0.72 ? 2.6 : -0.9; }, THING);
  for (const x of [89, 163]) bar(x - 1.5, mid, x + 1.5, base);
  for (const y of bars) bar(a, y - 1.5, b, y + 1.5, true);
  for (const angle of [-0.25, 0.25]) { const cx = 126, cy = mid, dx = Math.sin(angle * Math.PI), dy = -Math.cos(angle * Math.PI); sc.stroke([[cx + dx * 32, cy + dy * 32], [cx + dx * 74, cy + dy * 74]], 1.6, M.walnut, (d) => (d > 0.3 ? 2 : d < -0.3 ? 1 : -0.9)); }
  sc.paint(90, mid - 36, 162, mid + 2, M.walnut, (x, y) => { const d = Math.hypot(x - 126, y - mid); return y < mid && d > 31 && d < 35 ? (d < 32.2 ? 2.4 : d > 33.8 ? 1.2 : -0.9) : null; });
  bar(126 - 3, top, 126 + 3, base); bar(a, mid - 3, b, mid + 3, true);
  // Carved frame around the arch.
  sc.paint(a - 11, top - 11, b + 11, base, M.wood, (x, y) => {
    if (arch(x, y, a, top, w, base) || !arch(x, y, a, top, w, base, 11)) return null;
    const d = -depthIn(x, y, a, top, w), g = grainY(x, y, 17) * 0.4; return (d < 1.2 ? 2.4 : d < 3 ? 0.9 : d < 4.2 ? -1.3 : d < 8.4 ? 0.7 + (x < 126 ? -0.2 : 0.2) : d < 9.6 ? 1.6 : -1) + g;
  }, WALL);
  sc.thing(() => sc.poly([[119, top - 16], [133, top - 16], [131, top + 2], [121, top + 2]], M.wood, (x) => 1.9 - Math.abs(x - 125) * 0.24)); // keystone
  // Sill.
  sc.thing(() => { sc.poly([[a - 12, base - 1], [b + 12, base - 1], [b + 17, base + 7], [a - 17, base + 7]], M.wood, (x, y) => 3.1 + grainX(x, y, 18) * 0.6, TOP); sc.rect(a - 17, base + 7, w + 34, 5, M.wood, (x, y) => (y < base + 8.2 ? 2.2 : 0.2) + grainX(x, y, 19) * 0.4); });
}

function curtains(sc, pane, day) {
  const top = pane - 12, tie = 392, end = 508;
  for (const m of [0, 1]) {
    const flip = (x) => (m ? 252 - x : x);
    const inner = (y) => (y < tie ? 76 - 32 * ease((y - top - 90) / (tie - top - 90)) - 3 * Math.sin((y - top) / 60) : 44 + 20 * ease((y - tie) / 70)), outer = (y) => (y < tie ? 27 + 2 * ease((y - 300) / 92) : 29 - 4 * ease((y - tie) / 60));
    sc.thing(() => sc.paint(20, top, 232, end, M.wine, (px, y) => {
      const x = flip(px), l = outer(y), r = inner(y); if (px > 126 !== Boolean(m) || x < l || x > r) return null;
      const u = (x - l) / (r - l), squeeze = 1 - Math.abs(y - tie) / 130, fold = Math.cos(TAU * (u * 4.2 + 0.1 + 0.08 * Math.sin(y / 33)));
      let v = 0.5 + fold * (1.15 + 0.3 * clamp(squeeze)) + (m ? -0.1 : 0.1) + (smooth(x / 3, y / 24, 21) - 0.5) * 0.4;
      v += day.edge * clamp(1 - (r - x) / 7) * clamp((y - top - 12) / 40) * (y < 470 ? 1 : 0.5); // sun coming through the thin edge
      if (y > end - 9 && y < end - 7) return [M.brass, v - 0.2]; if (Math.abs(y - tie) < 14) v -= 0.9 * (1 - Math.abs(y - tie) / 14);
      return v;
    }, WALL));
    // Rope tie with a tassel.
    const X = (x) => flip(x); sc.thing(() => sc.stroke([[X(27), tie - 5], [X(36), tie + 1], [X(46), tie - 4]], 2.6, M.brass, (d, t) => 1.4 - Math.abs(d) * 1.6 + (Math.floor(t * 9) & 1 ? 0.6 : -0.5)));
    sc.thing(() => { sc.ball(X(31), tie + 6, 2.8, 2.8, M.brass, { v: 1.6 }); sc.rect(X(31) - 2.5, tie + 9, 5, 13, M.brass, (x, y, ix) => (ix & 1 ? 1.3 : 0) - (y > tie + 19 ? 0.6 : 0)); });
  }
  sc.shade(20, top, 232, top + 16, (x, y) => -1.6 * (1 - (y - top) / 16));
  // Brass rod, rings and round ends.
  sc.thing(() => { sc.rect(20, top - 8, 212, 4.4, M.brass, (x, y) => (y < top - 6.6 ? 2 : y < top - 5 ? 0.9 : -0.8)); for (const x of [18, 234]) sc.ball(x, top - 6, 4.6, 4.6, M.brass, { v: 1.2, amp: 2.2 }); });
  for (let k = 0; k < 5; k++) for (const x of [32 + k * 10, 220 - k * 10]) sc.thing(() => sc.paint(x - 3.5, top - 11, x + 3.5, top, M.brass, (px, y) => { const d = Math.hypot((px - x) / 3.4, (y - top + 5.6) / 5.2); return d < 1 && d > 0.55 ? 2.7 - (y - top + 10) * 0.22 - (px - x) * 0.2 : null; }), -1.8);
}

// ---- window seat, cushion, cat ---------------------------------------------------

function seat(sc) {
  sc.shade(8, 640, 250, 690, (x, y) => (x < 236 ? -1.8 * (1 - clamp((y - 668) / 14)) : 0));
  sc.thing(() => { // bench
    sc.rect(14, 536, 212, 134, M.wood, (x, y) => (y < 541 ? 1.1 : 0.1) + grainY(x, y, 23) * 0.8 - (y > 541 && y < 545 ? 1.5 : 0));
    for (const x0 of [24, 94, 164]) sc.rect(x0, 554, 56, 92, M.wood, (x, y, ix, iy) => {
      const l = x - x0, r = x0 + 56 - x, t = y - 554, b = 646 - y, e = Math.min(l, r, t, b); if (e < 1.2) return -1.9; if (e < 5) return e === l || e === t ? -0.7 : 0.9; if (e < 6.2) return e === l || e === t ? 1.5 : -1.3;
      return 0.3 + grainY(x, y, 24 + x0) * 1.1;
    });
    sc.rect(14, 658, 212, 12, M.wood, (x, y) => (y < 660 ? 1.4 : y < 661.4 ? -1.2 : -0.3) + grainX(x, y, 25) * 0.6);
  });
  // Cushion with piping and buttons.
  sc.thing(() => {
    sc.poly([[24, 498], [216, 498], [228, 522], [12, 522]], M.navy, (x, y, ix, iy) => 1.9 - (522 - y) * 0.02 + (iy % 3 === 0 && (ix + iy) % 4 === 0 ? 0.5 : 0) + (smooth(x / 30, y / 9, 27) - 0.5) * 0.7, TOP);
    sc.rect(12, 522, 216, 16, M.navy, (x, y, ix) => { const j = y - 522, c = Math.min(x - 12, 228 - x); if (c < 2 && (j < 2 || j > 14)) return null; return j < 1.6 ? 3 : j < 3 ? -0.6 : j > 14 ? 1.2 : j > 12.8 ? -1 : j > 10 && j < 11.1 && (ix >> 1) & 1 ? 2.6 : 1.1 - Math.abs(j - 6) * 0.16 - (Math.abs(((x + 6) % 36) - 18) < 0.6 && j < 9 ? 0.7 : 0); }, WALL);
  });
  for (const x of [48, 207]) sc.dot(x, 511, M.navy, -1.5);
  sc.shade(30, 538, 226, 552, (x, y) => -1.3 * (1 - (y - 538) / 14));
  // Pillow with a stitched pattern, leaning in the corner.
  const c = [58, 489], turn = 0.2; sc.shade(36, 498, 92, 520, (x, y) => (Math.hypot((x - 62) / 28, (y - 511) / 7) < 1 ? -1.6 : 0));
  sc.thing(() => sc.paint(28, 456, 92, 520, M.mustard, (x, y) => {
    const dx = x - c[0], dy = y - c[1], p = (dx * Math.cos(turn) + dy * Math.sin(turn)) / 23, q = (-dx * Math.sin(turn) + dy * Math.cos(turn)) / 22, e = 1 - 0.1 * (1 - Math.abs(p) ** 2), f = 1 - 0.1 * (1 - Math.abs(q) ** 2);
    if (Math.abs(q) > e || Math.abs(p) > f) return null; const m = Math.max(Math.abs(p) / f, Math.abs(q) / e);
    if (m > 0.9) return 1.9; if (m > 0.84) return -0.4;
    const u = Math.abs(p * 23), w = Math.abs(q * 22), z = u + w, ring = Math.abs(z - 15) < 0.75 || Math.abs(z - 8) < 0.75; if (ring) return [M.wine, 2.4 - q * 0.5]; return 1.7 + p * 0.7 - q * 0.9 + (z < 3 ? 1.6 : 0) + (z > 20 && z < 21.4 ? 0.9 : 0);
  }));
}

// A Siamese, curled up asleep: cream body, seal-brown ears, face, paws and tail.
export function cat(sc, breath = 0, eyes = 0) {
  const CREAM = M.fur, SEAL = M.seal, chest = 21 + breath * 1.15;
  sc.shade(98, 500, 208, 526, (x, y) => { const d = Math.hypot((x - 152) / 52, (y - 517) / 8); return d < 1 ? -2 * clamp((1 - d) * 3) : 0; });
  sc.thing(() => sc.paint(112, 475, 194, 518, CREAM, (x, y, ix, iy) => { // back, a little darker toward the tail as Siamese are
    const nx = (x - 153) / 38, ny = (y - 501) / chest; if (nx * nx + ny * ny > 1 || y > 517) return null;
    const tuft = noise(ix >> 1, iy, 91) > 0.93 ? -0.7 : 0; return 2 - ny * 1.7 - Math.abs(nx) * 0.4 - clamp((nx - 0.25) / 0.7) * 1.3 + tuft + (ny < -0.74 - nx * nx * 0.2 ? 1.2 : 0);
  }), -1.8);
  sc.paint(159, 487, 192, 518, CREAM, (x, y) => { const d = Math.hypot((x - 175) / 15.6, (y - 505) / 15); return d > 1 || y > 517 ? null : d > 0.9 && x < 178 && y < 508 ? -0.7 : 1.9 - (y - 505) * 0.09 - clamp((x - 174) / 16) * 1.5; }); // haunch
  sc.thing(() => { // front paws tucked under the chin
    sc.stroke([[137, 514.4], [131, 515.6], [125, 516]], [3.4, 3.2], SEAL, (d) => 1.2 - d * 1.2);
  }, -2.2); for (const x of [123.5, 126.5]) sc.rect(x, 516, 1, 2.4, SEAL, -1.4);
  sc.thing(() => sc.stroke([[186, 510], [176, 516.5], [161, 518.4], [149, 518.2], [142, 516.2]], [4.4, 3], SEAL, (d, t) => 1.2 - d * 1.5 - (t < 0.1 ? 0.3 : 0)), -2.2);
  sc.paint(178, 499, 191, 512, SEAL, (x, y, ix, iy) => { const d = Math.hypot((x - 186) / 5.4, (y - 507.5) / 6.4); return d + grid(ix, iy) * 0.5 < 0.86 ? 1 - (y - 506) * 0.08 : null; }); // cream melts into the dark tail

  sc.thing(() => { // tall ears and a fine, wedge-shaped head
    sc.poly([[103.5, 499], [102.5, 479], [116, 489.5]], SEAL, (x) => 1.3 - (x - 103) * 0.07); sc.poly([[120, 489.5], [133.5, 479], [132.5, 499]], SEAL, (x) => 1 - (x - 120) * 0.03);
    sc.paint(102, 487, 134, 516, CREAM, (x, y) => { const v = (y - 501.5) / 13.2, wide = v < 0 ? 15 : 15 - 5.4 * v * v, u = (x - 118) / wide; return u * u + v * v > 1 ? null : 2.5 - u * 0.55 - v * 0.9 - (Math.hypot(u, v) > 0.86 ? 0.6 : 0); });
  }, -2);
  sc.poly([[105.8, 494], [105.4, 484], [112, 490]], SEAL, 3); sc.poly([[124, 490], [130.6, 484], [130.4, 494]], SEAL, 2.7); // inside of the ears
  sc.paint(102, 487, 134, 516, SEAL, (x, y, ix, iy) => { // the dark mask: muzzle and nose, reaching up between the eyes
    const face = Math.hypot((x - 118) / 10, (y - 508.5) / 8), bridge = Math.hypot((x - 118) / 6.4, (y - 503) / 7), d = Math.min(face, bridge), v = (y - 501.5) / 13.2, wide = v < 0 ? 15 : 15 - 5.4 * v * v;
    if (((x - 118) / wide) ** 2 + v * v > 0.98) return null; const soft = d + grid(ix, iy) * 0.22;
    return soft < 0.82 ? 1.4 - (y - 504) * 0.06 - (x - 118) * 0.04 : soft < 1.16 ? 3.1 - (x - 118) * 0.03 : null; // a paler brown where it fades into the cream
  });
  if (!eyes) { sc.path([[107.5, 501.5], [109.5, 503.2], [112, 503.2], [113.5, 501.8]], SEAL, -2.4); sc.path([[122.5, 501.8], [124, 503.2], [126.5, 503.2], [128.5, 501.5]], SEAL, -2.4); } // asleep
  else for (const [x, m] of [[110.5, -1], [125.5, 1]]) { // awake: blue eyes, half open or wide
    const tall = eyes > 1 ? 3 : 1.5; sc.paint(x - 5, 496, x + 5, 507, SEAL, (px, y) => { const d = Math.hypot((px - x) / 4.3, (y - 501.6) / (tall + 1)); return d < 1 ? -2.4 : null; });
    sc.paint(x - 5, 496, x + 5, 507, M.blue, (px, y) => { const u = px - x, d = Math.hypot(u / 3.3, (y - 501.6) / tall); return d > 1 ? null : Math.abs(u + m * 0.2) < 1 && eyes > 1 ? [SEAL, -3] : 2.6 - (y - 501) * 0.4; });
    if (eyes > 1) sc.dot(x - 1.6, 500.2, CREAM, 5);
  }
  sc.rect(116.5, 505.4, 3.6, 1.6, SEAL, -2.2); sc.dot(117.5, 505.6, SEAL, 2.8); sc.path([[118, 507.4], [116.5, 509.6], [114.6, 509]], SEAL, -1.6); sc.path([[118, 507.4], [119.8, 509.6], [121.6, 509]], SEAL, -1.6);
}

// ---- shelf and card catalogue -----------------------------------------------------

function cabinet(sc, room, count) {
  const { x: X, w: Wd, top, bay: [bx, by, bw], shelves, rows, foot } = room, shelf = shelves.at(-1), flat = room.flat;
  const inArch = flat ? (x, y, x0, y0, w, bottom, grow = 0) => x >= x0 - grow && x <= x0 + w + grow && y >= y0 - grow && y < bottom + grow : arch, archDepth = flat ? (x, y, x0, y0, w) => Math.min(x - x0, x0 + w - x, y - y0) : depthIn;
  sc.shade(X + 4, top - 6, X + Wd + 16, foot, (x, y) => (inArch(x, y, X + 5, top + 5, Wd, foot, 5) ? -1.3 : 0)); // its shadow on the wall
  sc.thing(() => {
    sc.paint(X, top, X + Wd, foot, M.wood, (x, y) => {
      if (!inArch(x, y, X, top, Wd, foot)) return null; const d = archDepth(x, y, X, top, Wd);
      return (d < 1.4 ? 1.6 : d < 3.2 ? 0.4 : d < 4.4 ? -1.3 : d < 10 ? 0.3 : d < 11.4 ? 1.5 : -0.8) + (flat ? (y > top + 13 ? grainY(x, y, 33) : grainX(x, y, 34)) : y > top + 88 ? grainY(x, y, 33) : grainX(Math.atan2(y - top - 88, x - 324) * 88, d, 34)) * 0.7;
    }, WALL);
  });
  // Inside the arch: dark boards, and the lit side wall on the right.
  sc.paint(bx, by, bx + bw, shelf, M.walnut, (x, y) => {
    if (!inArch(x, y, bx, by, bw, shelf)) return null; const d = archDepth(x, y, bx, by, bw), b = (x - bx) % 18.5;
    if (!inArch(x, y, bx - 8, by + 5, bw, shelf + 9)) return (d < 1 ? -1.6 : 0.1) + grainY(x, y, 35) * 0.5;
    return (b < 1 ? -1.9 : -0.5) + grainY(x, y, 36, 34, 2.2) * 0.9 - 1.3 * clamp(1 - d / 14) - 0.6 * clamp(1 - (y - by) / 80);
  }, WALL);
  if (room.hall) aisles(sc, room.bay, shelf, count);
  // A thin brass line follows the arch, and a carved shell sits at the top.
  sc.paint(bx - 4, by - 4, bx + bw + 4, shelf, M.brass, (x, y) => { const d = -archDepth(x, y, bx, by, bw); return d > 2 && d < 3.2 ? (y < by + 74 ? 0.7 - (x - 324) * 0.006 : -0.1) : null; });
  if (!flat) sc.thing(() => sc.paint(311, top - 4, 337, top + 16, M.wood, (x, y) => { const dx = x - 324, dy = top + 15 - y, r = Math.hypot(dx, dy); if (r > 17 || dy < 0 || Math.abs(dx) > dy * 1.1 + 3) return null; const rib = Math.abs(((Math.atan2(dx, dy) / 0.27) % 1 + 1) % 1 - 0.5); return r < 4 ? 2.4 : 0.4 + rib * 3.4 - (r > 15.6 ? 0.6 : 0); }));
  // Shelves inside the arch, thinner than the main one.
  for (const y0 of shelves.slice(0, -1)) {
    sc.shade(bx, y0 + 7, bx + bw - 8, y0 + 24, (x, y) => -1.5 * (1 - (y - y0 - 7) / 17), WALL);
    sc.paint(bx, y0, bx + bw, y0 + 7, M.wood, (x, y) => { const j = y - y0; return !inArch(x, y, bx, by, bw, shelf) ? null : (j < 1.4 ? 2.4 : j < 3 ? 1.1 : j < 5 ? 0.4 : -1.4) + grainX(x, y, 39 + y0) * 0.6; });
  }
  // The main shelf, a thick board with a rounded lip.
  sc.shade(X - 4, shelf + 11, X + Wd + 4, shelf + 26, (x, y) => -2 * (1 - (y - shelf - 11) / 15));
  sc.thing(() => sc.rect(X - 5, shelf, Wd + 10, 11, M.wood, (x, y) => { const j = y - shelf; return (j < 1.4 ? 2.6 : j < 3 ? 1.3 : j < 7 ? 0.7 : j < 8.4 ? -0.6 : -1.5) + grainX(x, y, 37) * 0.6; }));

  // Card catalogue: three columns of small drawers with brass label frames and pulls.
  const y0 = shelf + 20, dw = 48, dh = 32, x0 = 324 - 72;
  sc.rect(x0 - 3, y0 - 3, 150, dh * rows + 6, M.wood, -2.2, WALL);
  for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++) drawer(sc, x0 + c * dw + 1.5, y0 + r * dh + 1.5, dw - 3, dh - 3, r * 3 + c);
  sc.rect(X - 3, foot - 34, Wd + 6, 34, M.wood, (x, y) => { const j = y - foot + 34; return (j < 2 ? 1.7 : j < 4 ? -1.1 : j < 28 ? 0.2 : j < 30 ? 1.2 : -0.9) + grainX(x, y, 38) * 0.8; }, WALL);
}

function drawer(sc, x0, y0, w, h, n) {
  const mid = x0 + w / 2, tone = (noise(n, 3, 41) - 0.5) * 0.7;
  sc.rect(x0, y0, w, h, M.wood, (x, y) => { const l = x - x0, r = x0 + w - x, t = y - y0, b = y0 + h - y, e = Math.min(l, r, t, b); return e < 1.2 ? (e === t || e === l ? 1.7 : -1.2) : e < 2.4 ? 0.2 : 0.5 + tone + grainX(x + n * 31, y, 42 + n, 20, 1.6) * 1.1; }, WALL);
  sc.shade(mid - 11, y0 + 6, mid + 13, y0 + 18, () => -1); sc.shade(mid - 4, y0 + 21, mid + 6, y0 + 27, () => -1.1);
  sc.rect(mid - 12, y0 + 4, 24, 12, M.brass, (x, y) => { const e = Math.min(x - mid + 12, mid + 12 - x), t = y - y0 - 4, b = y0 + 16 - y; return t < 1.2 ? 2 : b < 1.2 ? -0.5 : e < 1.2 ? 0.8 : null; }); // label frame
  sc.rect(mid - 10.6, y0 + 5.4, 21.2, 9.2, M.cream, (x, y, ix, iy) => (Math.abs(y - y0 - 9.4) < 0.7 / Math.min(1.5, sc.s) && Math.abs(x - mid) < 5 + (n % 3) * 1.4 && (ix + n) % 4 !== 0 ? -2.6 : -0.7)); // card with a scribble
  sc.ball(mid, y0 + 22, 3.6, 3.2, M.brass, { v: 1.4, amp: 2.4 }); sc.dot(mid - 1.4, y0 + 20.6, M.brass, 5); // pull
}

function shelve(sc, room, aisle) {
  // Each book leaves a soft shadow on the boards behind it.
  for (const { y, items } of aisle) for (const { b, foot: x } of items) sc.shade(x - 3, y - b.h - 4, x + b.w + 1, y, () => -0.9, WALL);
  for (const [i, { y, items, free, end }] of aisle.entries()) {
    if (free > 34) ornament(sc, i, end - 16, y, items.length === 0 && aisle.length === 1);
    for (const { b, x, lean } of items) drawBook(sc, b, x, y, lean);
  }
  for (const { y, items } of aisle) for (const { b, x, lean } of items) if (b.ribbon && !lean) ribbon(sc, x + b.w * 0.5, y, (y === room.shelves.at(-1) ? 15 : 11) + (b.id % 5) * 2, b.type === 'cute' ? M.mustard : M.wine);
}

// ---- table ----------------------------------------------------------------------

function table(sc, day) {
  const front = 716, X = 98, X2 = 406, ledge = 9;
  // Shadow on the floor underneath.
  sc.shade(60, 742, 436, 950, (x, y) => { const l = 118 - (y - 742) * 0.09, r = 392 + (y - 742) * 0.16; if (x < l || x > r) return 0; return -1.45 * Math.min(1, (x - l) / 10, (r - x) / 14) * (1 - ease((y - 884) / 60) * 0.8); });
  const leg = (x, top, end, w, v) => {
    sc.shade(x - 5, end - 4, x + w + 12, end + 9, (px, y) => (Math.hypot((px - x - w / 2 - 2) / (w * 0.8), (y - end - 1) / 6) < 1 ? -1.6 : 0));
    sc.thing(() => sc.paint(x, top, x + w, end, M.wood, (px, y) => { // square at the top, then turned and tapered
      const t = (y - top) / (end - top), cx = x + w / 2, half = t < 0.2 ? w / 2 : t < 0.23 ? w * 0.36 : t < 0.27 ? w * 0.5 : t < 0.3 ? w * 0.34 : w * (0.46 - 0.2 * ((t - 0.3) / 0.7)), u = (px - cx) / half;
      if (Math.abs(u) > 1) return null; if (t > 0.94) return [M.brass, v + 0.4 - Math.abs(u + 0.3) * 1.6];
      return v + (t < 0.2 ? (u < -0.84 ? 1.4 : u > 0.8 ? -1.2 : 0.2) : 0.9 - Math.abs(u + 0.35) * 2) + grainY(px, y, 51 + x) * 0.8 - (t < 0.06 ? 1 : 0);
    }));
  };
  leg(150, 740, 806, 11, -1.4); leg(344, 740, 806, 11, -1.2);
  leg(110, 728, 884, 21, 0.5); leg(374, 728, 884, 21, 0.3);
  // Apron with a drawer.
  sc.thing(() => sc.rect(128, 725, 249, 42, M.wood, (x, y) => (y > 764.6 ? -1.2 : y > 762.6 ? 1.1 : 0.1) + grainX(x, y, 54) * 0.9 - 1.9 * clamp(1 - (y - 725) / 7)));
  const dx = 184, dy = 731, dw = 136, dh = 29; sc.rect(dx - 1.4, dy - 1.4, dw + 2.8, dh + 2.8, M.wood, -2.4);
  sc.rect(dx, dy, dw, dh, M.wood, (x, y) => { const l = x - dx, r = dx + dw - x, t = y - dy, b = dy + dh - y, e = Math.min(l, r, t, b); return (e < 1.4 ? (e === t || e === l ? 1.6 : -1) : e < 4 ? 0.4 : e < 5 ? (e === t || e === l ? -1.2 : 1.3) : 0.8 + grainX(x, y, 55, 34, 2) * 1.2) - 0.8 * clamp(1 - t / 5); });
  // Brass pull hanging from two rosettes, and a keyhole with its key on a ribbon.
  sc.shade(233, 744, 274, 757, (x, y) => (Math.abs(Math.hypot((x - 254) / 16, (y - 743) / 10) - 1) < 0.2 && y > 743 ? -1.6 : 0));
  sc.stroke([[237, 742], [239, 749], [245, 752.6], [252, 753.6], [259, 752.6], [265, 749], [267, 742]], 1.5, M.brass, (d, t) => 2 - d * 1.2 - Math.abs(t - 0.4) * 1.4);
  for (const x of [237, 267]) { sc.ball(x, 741.5, 3.6, 3.6, M.brass, { v: 1.5, amp: 2.2 }); sc.dot(x - 1, 740.4, M.brass, 5.2); }
  sc.thing(() => sc.paint(293, 733, 305, 747, M.brass, (x, y) => (Math.hypot((x - 299) / 5, (y - 740) / 6.4) < 1 ? 0.7 - (y - 740) * 0.12 : null)));
  sc.rect(297.4, 737, 3.2, 5, M.iron, -2.4); sc.shade(300, 742, 308, 757, (x, y) => (Math.hypot(x - 302, y - 750) < 5.4 ? -1.2 : 0));
  sc.thing(() => { sc.rect(298, 739, 2, 7, M.brass, 3.2); sc.paint(293.6, 745, 304.4, 756, M.brass, (x, y) => { const d = Math.hypot(x - 299, y - 750.4); return d < 5 && d > 2.5 ? 3 - (y - 750) * 0.22 : null; }); });
  sc.thing(() => { sc.stroke([[299, 755], [296.4, 763], [297, 771], [294.6, 778]], 1.5, M.wine, (d, t) => 2.6 - d - t * 0.6); sc.stroke([[299, 755], [302, 762], [301.4, 769], [304, 774]], 1.5, M.wine, (d) => 1.8 - d); });

  // The top: three boards with end pieces pegged on, seen slightly from above.
  sc.thing(() => {
    sc.poly(TABLE, M.wood, (x, y, ix, iy) => {
      const t = (y - 656) / 60, l = 134 - 36 * t, r = 368 + 38 * t, end = 15 + 5 * t; const seam = [0.3, 0.63].some((f) => Math.abs(t - f) < 0.012 + 0.4 / 60);
      if (y > 714.4) return 3; if (x < l + end || x > r - end) { if (Math.abs(x - l - end) < 0.8 || Math.abs(x - r + end) < 0.8) return -0.9; const px = x < l + end ? x - l - end + 5 : r - end + 5 - x; if ([0.16, 0.47, 0.82].some((f) => Math.hypot(px, (y - 656 - f * 60) * 1.6) < 2)) return -0.6; return 1.2 + grainY(x + y * 0.6, y, 56, 16, 2) * 1.2; }
      if (seam) return -0.7; const n = t < 0.3 ? 0 : t < 0.63 ? 1 : 2, knot = Math.hypot((x - [330, 158, 226][n]) / 7, (y - [665, 684, 706][n]) / 2.4);
      return 1.3 + (n - 1) * 0.25 + (knot < 1 ? -1.8 + knot * 0.6 : knot < 2.2 ? Math.cos(knot * 7) * 0.7 : 0) + grainX(x, y * (1.5 - t * 0.4), 57 + n, 34, 1.5) * 1.25;
    }, TOP);
    sc.rect(X - 1, front, X2 - X + 2, ledge, M.wood, (x, y) => { const j = y - front; return (j < 1.6 ? 2.2 : j < 4 ? 1.1 : j < 6.6 ? 0.3 : -1.3) + grainX(x, y, 60) * 0.7; });
  });
  sc.shade(100, 656, 300, 716, (x, y) => (within(TABLE, x, y) && sunbeam(x, y, 561, [[671, 1.6]]) ? day.table : 0), TOP);
}

function onTable(sc, flicker) {
  icedCoffee(sc); openBook(sc); lamp(sc, flicker);
}

// Shadow thrown toward us by the window, and a darker touch right underneath.
const cast = (sc, x, y, rx, ry, long, lean) => { sc.shade(x - rx * 2, y - ry * 2, x + rx * 2 + long, y + long, (px, py) => { const t = (py - y) / long; const c = x + (py - y) * lean, half = rx * (1 - t * 0.25); return (t >= 0 && t < 1 && Math.abs(px - c) < half) || Math.hypot((px - x) / rx, (py - y) / ry) < 1 ? -2.6 * (1 - clamp(t) * 0.4) : 0; }, TOP); };

// An iced long black: ice and water with coffee poured over, so it is darkest under the crema and amber at the bottom.
export function icedCoffee(sc) {
  const cx = 168, top = 647, fill = 653.5, base = 696, s = sc.s, px = 1 / s;
  cast(sc, cx, base, 18, 6, 20, 0.1);
  sc.shade(cx - 14, base + 4, cx + 20, 716, (x, y) => { const d = Math.hypot((x - cx - 3) / 8, (y - base - 14) / 6); return d < 1 ? 3.4 * (1 - d) + 0.8 : 0; }, TOP); // sun shining through the glass
  sc.thing(() => sc.paint(cx - 25, base - 7, cx + 25, base + 9, M.mustard, (x, y) => { const d = Math.hypot((x - cx) / 24, (y - base) / 7.8); return d > 1 ? null : d > 0.9 ? 2.4 : 1.3 + ((Math.floor(d * 9) & 1) ? 0.4 : 0); }, TOP)); // coaster
  sc.shade(cx - 20, base - 4, cx + 24, base + 8, (x, y) => (Math.hypot((x - cx - 3) / 19, (y - base - 1) / 6) < 1 ? -1.7 : 0));

  const half = (y) => 15 + 4 * clamp((base - y) / (base - top)), ry = 6;
  const inside = (x, y) => { const h = half(y), u = (x - cx) / h; if (Math.abs(u) > 1) return false; const c = Math.sqrt(1 - u * u); return y > top - ry * c && y < base + 4 * c; };
  // Ice under the surface: [x, y, half its size, turn]. Ice on top: [x, y of its upper face, half its width].
  const sunk = [[160, 666, 6, 0.3], [175.5, 669, 6.2, -0.35], [166, 680, 5.6, 0.75]], floating = [[160, 650.5, 5.8], [174.5, 652.5, 5.8]];
  const cube = (x, y, [ax, ay, r, turn]) => { const p = ((x - ax) * Math.cos(turn) + (y - ay) * Math.sin(turn)) / r, q = (-(x - ax) * Math.sin(turn) + (y - ay) * Math.cos(turn)) / r, m = Math.max(Math.abs(p), Math.abs(q)); return m > 1 || Math.abs(p) + Math.abs(q) > 1.75 ? null : [p, q, m]; };
  const block = (x, y, [ax, ay, r]) => { // a clear cube seen from a corner: bright top, one pale side, one side with coffee showing through
    const u = (x - ax) / r, d = y - ay, flat = r * 0.5; if (Math.abs(u) > 1) return null; const low = flat * (1 - Math.abs(u)); if (d < -low || d > low + r * 0.62) return null;
    if (d <= low) return d > low - px ? [M.ice, 5.2] : [M.ice, 3 - d * 0.16]; if (Math.abs(x - ax) < px * 0.6) return [M.ice, 4]; return u < 0 ? [M.ice, 1.5 - (d - low) * 0.12] : [M.coffee, 1.7 - (d - low) * 0.2];
  };
  sc.paint(cx - 22, top - 8, cx + 22, base + 7, M.ice, (x, y, ix, iy) => {
    if (!inside(x, y)) return [[px, 0], [-px, 0], [0, px], [0, -px]].some(([i, j]) => inside(x + i, y + j)) ? (y < fill ? [M.ice, -0.9] : [M.coffee, -2.6]) : null;
    const h = half(y), u = (x - cx) / h, c = Math.sqrt(1 - u * u), ring = Math.hypot((x - cx) / half(top), (y - top) / ry);
    if (y < top + ry && ring > 0.84 && ring <= 1.02) return y > top ? 5.2 - Math.abs(u + 0.35) * 1.6 : 2.6 + (u < -0.3 ? 1 : 0); // rim
    if (y > base + 4 * c - 1.2) return [M.ice, 2.2]; if (y > base + 4 * c - 5) return Math.abs(u + 0.2) < 0.5 ? [M.coffee, 4.4 - Math.abs(u + 0.2) * 3] : [M.ice, 0.4 - u * 0.6]; // thick clear bottom, full of light
    if (Math.abs(u) > 0.93) return [M.ice, u < 0 ? 3.2 : 1.6]; // walls of the glass
    if (y > top + 7 && y < base - 10 && u > -0.8 && u < -0.68 && !(y > top + 27 && y < top + 31)) return 5.6; // long reflection
    const surface = Math.hypot((x - cx) / (half(fill) * 0.94), (y - fill) / 5.4);
    for (let k = floating.length - 1; k >= 0; k--) { const v = block(x, y, floating[k]); if (v) return v; }
    if (surface <= 1) return [M.coffee, surface > 0.88 ? 2.8 : surface > 0.78 ? 0.8 : -1.9]; // black, with a thin ring of crema
    if (y < fill) return null; // empty glass, see-through
    if (y < fill + 5.4 * c + 1.6) return [M.coffee, 2.2 - Math.abs(u) * 0.6]; // crema against the glass
    const t = clamp((y - fill - 4) / (base - fill - 6)), glow = 3.4 * clamp((t - 0.5) / 0.5) ** 1.3;
    for (const box of sunk) { const f = cube(x, y, box); if (f) { const [p, q, m] = f, lit = -p * 0.5 - q * 0.8; return [M.coffee, -0.7 + glow * 0.6 + lit * 0.7 + (m > 0.78 ? (p < 0 || q < 0 ? 1.7 : -1) : 0)]; } }
    const swirl = (smooth(x / 4.5 + Math.sin(y / 6) * 0.7, y / 13, 64) - 0.5) * 2; return [M.coffee, -2.5 + glow + swirl * t + (Math.abs(u) > 0.78 ? 0.8 + t * 0.5 : 0)];
  });
  // Cold drops running down the outside.
  for (const [x, y, long] of [[158, 677, 2], [163, 686, 2], [172, 664, 2], [181, 671, 3], [176, 684, 2], [170, 674, 1]]) { sc.rect(x, y, px, long, M.ice, 3.4); sc.dot(x, y + long, M.ice, 5.4); sc.dot(x + px, y + long, M.coffee, -1.6); }
}

function openBook(sc) {
  const cx = 251, back = 670, near = 704;
  cast(sc, cx, near - 1, 46, 3, 10, 0.3);
  sc.thing(() => sc.poly([[208, back - 1], [294, back - 1], [304, near + 3], [198, near + 3]], M.wine, (x, y) => (y > near + 1.4 ? 0.3 : 1.6))); // leather cover
  const page = (m) => sc.paint(198, back - 5, 304, near + 3, M.cream, (x, y, ix, iy) => {
    const t = (y - back) / (near - back), wide = 40 + 9 * t, u = ((x - cx) * m) / wide; if (u < 0 || u > 1) return null; // u: from the fold to the outer edge
    const lift = 3.4 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05)) * (u < 0.86 ? 1 : 0.8), yy = y + lift, k = (yy - back) / (near - back); if (k < 0 || y > near + 1.6) return null;
    if (k > 1) return (iy & 1 ? -0.3 : 1.5); // edges of all the pages under this one
    let v = 2.7 - 2.6 * clamp(1 - u / 0.14) + (m > 0 ? 0.3 : 0.9) - (u > 0.94 ? 0.8 : 0) - Math.max(0, u - 0.6) * 0.8;
    const row = k * 9.4, dash = noise(Math.floor(u * 14), Math.floor(row), 70 + m); if (m < 0 && u > 0.17 && u < 0.88 && row > 1.1 && row < 8 && row % 1 < 0.34 && dash > 0.16) v -= 1.7; // writing on the left page
    if (m > 0 && u > 0.17 && u < 0.88 && row > 1.1 && row < 3 && row % 1 < 0.34 && dash > 0.16) v -= 1.5; // the right page is just begun
    return v;
  }, TOP);
  sc.thing(() => { page(-1); page(1); }, -1.6);
  sc.line(cx, back - 0.5, cx, near + 2, M.cream, -1.6);
  // Ribbon bookmark running down the fold and over the edge of the table.
  sc.thing(() => sc.stroke([[cx + 1, back + 2], [cx + 3, near - 8], [cx + 6, near + 4], [cx + 8, 716], [cx + 8.4, 724], [cx + 7, 731]], 1.6, M.wine, (d, t) => 3.4 - d * 0.9 - (t > 0.72 ? 1.1 : 0)), -1.4);
  // Fountain pen resting on the blank page.
  sc.shade(262, 682, 298, 702, (x, y) => { const d = Math.abs((x - 264) * 0.36 - (y - 688) + 2.6); return d < 1.8 && x > 266 && x < 296 ? -1.7 : 0; });
  sc.thing(() => sc.stroke([[266, 686], [292, 695]], 1.9, M.navy, (d, t) => (t < 0.1 ? [M.brass, 3] : Math.abs(t - 0.52) < 0.05 ? [M.brass, 2.6] : d < -0.2 ? 3.2 : 0.2)), -1.8);
}

function lamp(sc, flicker = 0) {
  const cx = LIGHT[0], base = 696, top = 548, low = 606;
  sc.shade(cx - 34, base - 8, cx + 36, base + 14, (x, y) => (Math.hypot((x - cx - 2) / 29, (y - base - 1) / 9) < 1 ? -2.2 : 0), TOP);
  sc.thing(() => { // foot
    sc.ball(cx, base, 25, 7.6, M.brass, { v: 0.4, amp: 1.8, lx: -0.6, ly: -0.5 }); sc.ball(cx, base - 3, 21, 6.4, M.brass, { v: 1.7, amp: 2.2, lx: -0.6, ly: -0.4 });
    sc.paint(cx - 12, base - 17, cx + 12, base - 3, M.brass, (x, y) => { const t = (y - base + 17) / 13, half = 3 + 8.4 * t * t, u = (x - cx) / half; return Math.abs(u) > 1 ? null : 2.2 - Math.abs(u + 0.35) * 2.6; });
  });
  sc.thing(() => { // stem with turned knobs
    sc.rect(cx - 2.4, low, 4.8, base - 16 - low, M.brass, (x) => 2.4 - Math.abs(x - cx + 0.9) * 1.1);
    for (const [y, r, q] of [[base - 19, 4.6, 3], [650, 5.4, 6.4], [641, 3.8, 2], [659, 3.8, 2], [619, 4.4, 3]]) sc.ball(cx, y, r, q, M.brass, { v: 1.6, amp: 2.6, lx: -0.7, ly: -0.3 });
  });
  sc.rect(cx - 1.4, 645, 1.4, 6, M.brass, 5);
  sc.path([[cx + 24, low + 4], [cx + 24, low + 26]], M.brass, (t) => (Math.floor(t * 22) & 1 ? 2.4 : 0.2)); sc.thing(() => sc.ball(cx + 24.4, low + 29, 2.6, 3.4, M.brass, { v: 1.8 })); // pull chain
  // Pleated shade. It makes its own light, brightest near the bulb.
  const edge = (y) => 23 + 25 * ((y - top) / (low - top)) ** 1.25, rim = hex('#6d3c1c');
  sc.shine(cx - 50, top - 8, cx + 50, low + 11, (x, y, ix, iy) => {
    const dx = x - cx, half = edge(Math.min(low, Math.max(top, y))), u = dx / half; if (Math.abs(u) > 1) return null;
    const curve = Math.sqrt(1 - u * u), bottom = low + 8.4 * curve, upper = top - 6 * curve; if (y > bottom || y < upper) return null;
    const front = top + 6 * curve; if (y < front - 1) return Math.hypot(u, (y - top) / 6) > 0.86 ? hex('#c98a48') : pick(LAMP, 6.4 - Math.abs(u) * 1.6, ix, iy); // looking down into it
    if (y < front + 1.6) return hex(Math.abs(u) > 0.8 ? '#a8672f' : '#e8b468'); if (y > bottom - 1.2) return rim; if (y > bottom - 3.8) return pick(LAMP, 2.2 - Math.abs(u) * 2, ix, iy, 0.3); if (y > bottom - 4.8) return hex('#9a5a28');
    const fold = Math.sin(Math.asin(clamp(u, -1, 1)) * 21), h = (y - top) / (low - top);
    return pick(LAMP, 6.9 - Math.abs(u) ** 1.8 * 4.2 - Math.abs(h - 0.58) * 3.1 + fold * 0.5 + flicker * 0.3, ix, iy, 0.5);
  });
}

// ---- air: glow, sunbeams and dust --------------------------------------------

function air(c, s, day) {
  haze(c, s, 180, 430, W, 760, hex('#ffbd6e'), (x, y) => clamp(1 - Math.hypot((x - LIGHT[0]) / 135, (y - LIGHT[1] + 4) / 125)) ** 1.5, { steps: 6, most: 0.3 });
  haze(c, s, 0, 120, 330, 560, hex(day.air), (x, y) => clamp(1 - Math.hypot((x - SUN[0]) / 150, (y - SUN[1]) / 190)) ** 1.3 * 0.8, { steps: 5, most: day.airMost });
  haze(c, s, 0, 330, 360, H, hex(day.shaft), (x, y) => { // one soft shaft of sun, fading before it reaches the floor
    const k = 1 + (y - 330) / 330, at = FOOT[0] + (x - FOOT[0] - (y - 330) * 0.14) / k; if (at < 54 || at > 198) return 0;
    return clamp(Math.min((at - 54) / 26, (198 - at) / 16)) * clamp((y - 400) / 90) * (1 - ease((y - 660) / 230)) * 0.8;
  }, { steps: 5, most: day.shaftMost });
}

// Dust in the light. Returns [x, y, how bright, big or small] for each speck. t is seconds, and at 0 it hangs still.
export function dust(t = 0) {
  return Array.from({ length: 64 }, (_, k) => {
    const speed = 1.1 + noise(k, 4, 80) * 2.2, fall = (noise(k, 1, 80) * 400 + t * speed) % 400, y = 420 + fall, spread = 1 + (y - 330) / 330;
    const x = FOOT[0] + (y - 330) * 0.12 + (noise(k, 2, 80) - 0.6) * 140 * spread + Math.sin(t * (0.25 + noise(k, 5, 80) * 0.3) + k) * 5 * Math.min(1, t);
    return [x, y, (0.35 + noise(k, 3, 80) * 0.45) * clamp(Math.min(fall, 400 - fall) / 24 + (t ? 0 : 1)), k % 9 === 0];
  });
}
