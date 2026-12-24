// A picture made of surfaces instead of colours. Each art pixel remembers what it is made of and how
// bright it is by itself. The light is added at the end and picks a colour from that surface's ramp.
//
// All positions are in points, so the same drawing works at any pixel size: `scale` is art pixels per point.
import { Canvas, noise, mix } from './pixel.js';
import { rampOf } from './colors.js';

export const WALL = 0, TOP = 1, THING = 2; // upright and flat, facing up, small object
const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
export const grid = (ix, iy) => GRID[(iy & 3) * 4 + (ix & 3)]; // -0.5 to 0.5
const ROUGH = [0.6, 0.6, 0.22]; // how wide the dithered edge between two steps is, for each kind of surface

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// Soft random hills, for stains, wood and plaster.
export function smooth(x, y, seed = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), u = ease(x - x0), v = ease(y - y0), n = (i, j) => noise(x0 + i, y0 + j, seed);
  return (n(0, 0) * (1 - u) + n(1, 0) * u) * (1 - v) + (n(0, 1) * (1 - u) + n(1, 1) * u) * v;
}

export const W = 440, EYE = 420, MID = 220; // how wide a picture is, and the point where all the lines of the room meet
export const grainX = (x, y, seed, long = 26, thin = 1.7) => (smooth(x / long, y / thin, seed) - 0.5) * 1.5; // wood that runs left to right
export const grainY = (x, y, seed, long = 30, thin = 1.7) => (smooth(x / thin, y / long, seed) - 0.5) * 1.5; // wood that runs up and down

export class Scene {
  // `part` is [left, top, right, bottom] in points: only that area is worked out, which is what makes moving things quick.
  // `high` moves the top of the picture that far above zero, for rooms with something built on top.
  constructor(w, h, scale = 1, part = null, high = 0) {
    const W = Math.round(w * scale), Y = -Math.round(high * scale), H = Math.round(h * scale) + Y, [l, t, r, b] = part ? part.map((v) => Math.round(v * scale)) : [0, Y, W, H];
    this.s = scale; this.part = [l, t, r, b]; this.ox = part ? Math.max(0, l - 2) : 0; this.oy = part ? Math.max(Y, t - 2) : Y; // two pixels more all around, so outlines meet
    this.w = (part ? Math.min(W, r + 2) : W) - this.ox; this.h = (part ? Math.min(H, b + 2) : H) - this.oy;
    const n = this.w * this.h;
    this.mat = new Uint8Array(n); this.val = new Float32Array(n); this.kind = new Uint8Array(n);
    this.dim = new Float32Array(n); this.own = new Int32Array(n).fill(-1); this.group = new Uint16Array(n);
    this.id = 0; this.last = 0; this.reach = [1e9, 1e9, -1, -1];
  }
  // Calls fn(x, y, index, ix, iy) for every art pixel in a box given in points.
  box(x0, y0, x1, y1, fn) {
    const s = this.s, { ox, oy, w, h } = this, a = Math.max(ox, Math.round(x0 * s)), b = Math.min(ox + w, Math.max(Math.round(x1 * s), Math.round(x0 * s) + 1));
    const c = Math.max(oy, Math.round(y0 * s)), d = Math.min(oy + h, Math.max(Math.round(y1 * s), Math.round(y0 * s) + 1));
    if (a >= b || c >= d) return; this.touch(a, c, b, d);
    for (let iy = c; iy < d; iy++) for (let ix = a; ix < b; ix++) fn((ix + 0.5) / s, (iy + 0.5) / s, (iy - oy) * w + ix - ox, ix, iy);
  }
  touch(a, c, b, d) { const r = this.reach; if (a < r[0]) r[0] = a; if (c < r[1]) r[1] = c; if (b > r[2]) r[2] = b; if (d > r[3]) r[3] = d; }
  put(i, mat, val, kind) { this.mat[i] = mat; this.val[i] = val; this.kind[i] = kind; this.dim[i] = 0; this.own[i] = -1; this.group[i] = this.id; }

  // The main tool: `look` returns a brightness, [surface, brightness], or null to leave the pixel alone.
  paint(x0, y0, x1, y1, mat, look, kind = THING) {
    this.box(x0, y0, x1, y1, (x, y, i, ix, iy) => {
      const v = typeof look === 'number' ? look : look(x, y, ix, iy);
      if (v === null || v === undefined) return;
      if (Array.isArray(v)) this.put(i, v[0], v[1], kind); else this.put(i, mat, v, kind);
    });
  }
  rect(x, y, w, h, mat, look, kind) { this.paint(x, y, x + w, y + h, mat, look, kind); }
  poly(points, mat, look, kind) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), f = typeof look === 'number' ? () => look : look;
    this.paint(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), mat, (x, y, ix, iy) => (within(points, x, y) ? f(x, y, ix, iy) : null), kind);
  }
  // Rounded shape lit from (lx, ly). `amp` is how strongly it turns.
  ball(cx, cy, rx, ry, mat, { v = 0, amp = 2, lx = -0.5, ly = -0.7, kind = THING, keep } = {}) {
    this.paint(cx - rx, cy - ry, cx + rx, cy + ry, mat, (x, y, ix, iy) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny;
      return d > 1 || (keep && !keep(x, y)) ? null : v + amp * (nx * lx + ny * ly) + amp * 0.35 * (Math.sqrt(1 - d) - 0.5);
    }, kind);
  }
  // Thick line through points. look(d, t) gets the distance across (-1 to 1) and along (0 to 1).
  stroke(points, r, mat, look, kind) {
    const f = typeof look === 'number' ? () => look : look, r1 = Array.isArray(r) ? r[0] : r, r2 = Array.isArray(r) ? r[1] : r, R = Math.max(r1, r2);
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), n = points.length - 1;
    this.paint(Math.min(...xs) - R, Math.min(...ys) - R, Math.max(...xs) + R, Math.max(...ys) + R, mat, (x, y, ix, iy) => {
      let best = Infinity, side = 0, at = 0;
      for (let k = 0; k < n; k++) {
        const [ax, ay] = points[k], [bx, by] = points[k + 1], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / len), qx = x - ax - dx * t, qy = y - ay - dy * t, d = Math.hypot(qx, qy);
        if (d < best) { best = d; at = (k + t) / n; side = dx * qy - dy * qx < 0 ? -1 : 1; }
      }
      const width = r1 + (r2 - r1) * at;
      return best <= width ? f((side * best) / width, at, ix, iy) : null;
    }, kind);
  }
  // A line exactly one art pixel wide.
  line(x1, y1, x2, y2, mat, v, kind = THING) {
    const s = this.s, ax = Math.floor(x1 * s), ay = Math.floor(y1 * s), bx = Math.floor(x2 * s), by = Math.floor(y2 * s), n = Math.max(1, Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 0; k <= n; k++) this.at(Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n), mat, typeof v === 'number' ? v : v(k / n), kind);
  }
  path(points, mat, v, kind) { for (let k = 0; k + 1 < points.length; k++) this.line(...points[k], ...points[k + 1], mat, v, kind); }
  at(ix, iy, mat, v, kind = THING) {
    const x = ix - this.ox, y = iy - this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h || v === null) return;
    this.touch(ix, iy, ix + 1, iy + 1); this.put(y * this.w + x, mat, v, kind);
  }
  dot(x, y, mat, v, kind) { this.at(Math.floor(x * this.s), Math.floor(y * this.s), mat, v, kind); }

  // Changes what is already there: `tone` is part of the surface, `shade` is a shadow or a patch of light.
  tone(x0, y0, x1, y1, fn) { this.box(x0, y0, x1, y1, (x, y, i, ix, iy) => { const v = typeof fn === 'number' ? fn : fn(x, y, ix, iy); if (v) this.val[i] += v; }); }
  shade(x0, y0, x1, y1, fn, only) { this.box(x0, y0, x1, y1, (x, y, i, ix, iy) => { if (only !== undefined && this.kind[i] !== only) return; const v = fn(x, y, ix, iy); if (v) this.dim[i] += v; }); }
  // Pixels that make their own light, such as the sky and the lamp shade.
  shine(x0, y0, x1, y1, fn) { this.box(x0, y0, x1, y1, (x, y, i, ix, iy) => { const c = fn(x, y, ix, iy); if (c !== null && c !== undefined) { this.put(i, 0, 0, THING); this.own[i] = c; } }); }

  // Draws a thing and gives it an outline one art pixel wide, in a dark version of its own colour.
  thing(draw, outline = -2.6) {
    const before = this.id, wider = this.reach; this.id = ++this.last; this.reach = [1e9, 1e9, -1, -1]; draw();
    const { w, h, group, ox, oy, reach } = this, me = this.id, rim = [], x1 = Math.min(w, reach[2] - ox + 1), y1 = Math.min(h, reach[3] - oy + 1);
    if (outline !== null) for (let y = Math.max(0, reach[1] - oy - 1); y < y1; y++) for (let x = Math.max(0, reach[0] - ox - 1); x < x1; x++) {
      const i = y * w + x; if (group[i] === me) continue;
      const near = x > 0 && group[i - 1] === me ? i - 1 : x + 1 < w && group[i + 1] === me ? i + 1 : y > 0 && group[i - w] === me ? i - w : y + 1 < h && group[i + w] === me ? i + w : -1;
      if (near >= 0) rim.push([i, this.mat[near]]);
    }
    for (const [i, mat] of rim) this.put(i, mat, outline, THING);
    this.id = before; this.reach = wider; if (reach[2] >= 0) this.touch(...reach); return me;
  }

  // Copies another drawing into this one. `draw` uses its own places, `box` says which part of it to take, and (x, y) is
  // where that part begins here. With `zoom` it is drawn larger with more detail, never with larger pixels.
  stamp(draw, box, x, y, zoom = 1) {
    const from = new Scene(W, 956, zoom, box); from.id = from.last = 1; from.kind.fill(TOP); draw(from); const dx = Math.round(x - box[0] * zoom), dy = Math.round(y - box[1] * zoom);
    for (let j = 0; j < from.h; j++) for (let i = 0; i < from.w; i++) {
      const k = j * from.w + i, ix = i + from.ox + dx - this.ox, iy = j + from.oy + dy - this.oy; if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) continue; const n = iy * this.w + ix;
      if (!from.group[k]) { this.dim[n] += from.dim[k]; continue; } this.mat[n] = from.mat[k]; this.val[n] = from.val[k]; this.kind[n] = from.kind[k]; this.dim[n] = from.dim[k]; this.own[n] = from.own[k]; this.group[n] = this.id;
    }
  }

  // light(x, y, kind) is how many steps of light reach a point. `bare` leaves everything that was not drawn see-through.
  // The picture remembers where its corner belongs in the whole room, as ox and oy.
  develop(light, { bare = false } = {}) {
    const [l, t, r, b] = this.part, { s, w, ox, oy } = this, out = new Canvas(Math.min(r, ox + w) - l, Math.min(b, oy + this.h) - t); out.ox = l; out.oy = t;
    for (let iy = t; iy < t + out.h; iy++) for (let ix = l; ix < l + out.w; ix++) {
      const i = (iy - oy) * w + ix - ox, o = (iy - t) * out.w + ix - l; if (bare && !this.group[i]) continue;
      if (this.own[i] >= 0) { out.data[o] = this.own[i]; continue; }
      const k = this.kind[i], v = this.val[i] + this.dim[i] + light((ix + 0.5) / s, (iy + 0.5) / s, k);
      out.data[o] = rampOf(this.mat[i])[clamp(Math.floor(v + 0.5 + grid(ix, iy) * ROUGH[k]), 0, 9)];
    }
    return out;
  }
}

export function within(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Picks a colour from a list by a number that can fall between two of them.
export const pick = (list, v, ix, iy, rough = 0.7) => list[clamp(Math.floor(v + 0.5 + grid(ix, iy) * rough), 0, list.length - 1)];

// Lays light in the air over a finished picture, in a few clear steps.
export function haze(canvas, s, x0, y0, x1, y1, color, strength, { steps = 6, most = 0.3 } = {}) {
  const { ox = 0, oy = 0, w, h, data } = canvas, ends = [Math.min(ox + w, Math.round(x1 * s)), Math.min(oy + h, Math.round(y1 * s))];
  for (let iy = Math.max(oy, Math.round(y0 * s)); iy < ends[1]; iy++) for (let ix = Math.max(ox, Math.round(x0 * s)); ix < ends[0]; ix++) {
    const v = Math.floor(clamp(strength((ix + 0.5) / s, (iy + 0.5) / s)) * steps + 0.5 + grid(ix, iy) * 0.8), i = (iy - oy) * w + ix - ox;
    if (v > 0 && data[i] >= 0) data[i] = mix(data[i], color, (Math.min(v, steps) / steps) * most);
  }
}
