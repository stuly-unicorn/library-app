// What is outside the window: the colours of each season and time of day, the light they send into the room, and the weather.
// `season` is winter, spring, summer, autumn, or null for the quiet garden. `time` is morning, day, evening or night.
import { noise, hex, ramp, mix } from './pixel.js';
import { SKY } from './colors.js';
import { clamp } from './scene.js';

export const QUIET = { season: null, time: 'evening' }; // the evening from the first picture
export const SEASONS = ['winter', 'spring', 'summer', 'autumn'], TIMES = ['morning', 'day', 'evening', 'night'];

export const SKIES = {
  morning: ramp('#7f92b4', '#94a3be', '#abb5c5', '#c3c4c6', '#d9cfc2', '#ecd6b8', '#f7deb0', '#fde7b8', '#fff1cd', '#fff9e6'),
  day: ramp('#5a8bb9', '#6b9ac3', '#7ea9cc', '#92b8d3', '#a7c6d9', '#bcd3dd', '#cfdedf', '#e0e8e2', '#eeefe2', '#faf7ea'),
  evening: SKY,
  night: ramp('#0c1124', '#11182f', '#171f3b', '#1f2947', '#283454', '#334062', '#414e6f', '#525e7b', '#667089', '#7d849a'),
};
// How strongly the window lights the room, and the colour of the air in front of it.
export const DAYLIGHT = {
  morning: { glow: 1.25, base: 0.05, floor: 3.4, table: 2.4, edge: 2.6, air: '#ffd9b0', airMost: 0.14, shaft: '#ffe2bd', shaftMost: 0.13, dust: 0.9 },
  day: { glow: 1.9, base: 0.3, floor: 3.9, table: 2.8, edge: 2.3, air: '#fff0d4', airMost: 0.17, shaft: '#fff1d6', shaftMost: 0.12, dust: 0.7 },
  evening: { glow: 1.3, base: 0, floor: 4.2, table: 2.9, edge: 3, air: '#ffb879', airMost: 0.15, shaft: '#ffc98a', shaftMost: 0.13, dust: 1 },
  night: { glow: 0.1, base: -0.3, floor: 1.2, table: 0.6, edge: 0.3, air: '#7f97d6', airMost: 0.14, shaft: '#9db2ea', shaftMost: 0.11, dust: 0.35 },
};

// ---- colours of the garden ----------------------------------------------------------

const DARK = { morning: '#2b2a3c', day: '#1c2a30', evening: '#2a1520', night: '#060a18' }, LIGHT = { morning: '#ffe9cc', day: '#fffbe0', evening: '#ffd08a', night: '#a9bce8' };
export function tint(color, time) {
  const c = typeof color === 'string' ? hex(color) : color;
  return time === 'day' ? c : time === 'morning' ? mix(c, 0xf3c9a6, 0.18) : time === 'evening' ? mix(mix(c, 0x6a3220, 0.34), 0xffb055, 0.1) : mix(c, 0x0e1630, 0.68);
}
// Six steps of one colour, from deep shadow to full light, at a time of day.
export function tones(color, time) { const c = tint(color, time), d = hex(DARK[time]), l = hex(LIGHT[time]); return [mix(c, d, 0.62), mix(c, d, 0.38), mix(c, d, 0.17), c, mix(c, l, 0.27), mix(c, l, 0.55)]; }

const LAND = { // far hills, near hills, trees, hedge, lawn
  quiet: ['#9db39b', '#7f9f74', '#5b8450', '#43693a', '#7a9c4e'], winter: ['#c3ced8', '#b2c0cc', '#8d9ba8', '#5f776e', '#e6edf2'], spring: ['#a6c0a2', '#8cb07c', '#6b9a5a', '#4f7f43', '#8fb757'],
  summer: ['#93b096', '#74996a', '#4d7a43', '#38632f', '#6f9a42'], autumn: ['#c2a888', '#b58a5a', '#a5642f', '#86552a', '#b39a4e'],
};
const LEAVES = { quiet: '#5c8a43', winter: '#6b6058', spring: '#eab0bd', summer: '#4d8038', autumn: '#cf7a30' }, FLOWERS = {
  quiet: ['#e79a86', '#f3dcae', '#c96a74', '#e9ab5c'], winter: [], spring: ['#f0a3b4', '#fbe3a0', '#d8779a', '#fff3e4'], summer: ['#b99be0', '#fff1c4', '#f2b04e', '#e57f8c'], autumn: ['#d98438', '#b9542c', '#e8b04a', '#9c4030'],
};
export const land = ({ season, time }) => LAND[season ?? 'quiet'].map((c) => tones(c, time));
export const leaves = ({ season, time }) => tones(LEAVES[season ?? 'quiet'], time);
export const flowers = ({ season, time }) => FLOWERS[season ?? 'quiet'].map((c) => tones(c, time));
export const bark = ({ season, time }) => tones(season === 'winter' ? '#5b4a40' : '#6a4a33', time);
export const snow = ({ time }) => tones('#e9f0f5', time);

// ---- weather ------------------------------------------------------------------------

// Everything that drifts through the air right now, inside a box [left, top, right, bottom]. `size` is 1 for the small
// window and larger from close by. Returns [x, y, kind, step, size] with step choosing a shape or how bright it glows.
export function weather(season, t, [l, top, r, b], count, size = 1) {
  const w = r - l, h = b - top, out = [];
  for (let k = 0; k < count; k++) {
    const n = (i) => noise(k, i, 260), depth = 0.55 + n(1) * 0.45, big = size * depth, wrap = (v, m) => ((v % m) + m) % m;
    if (season === 'winter') { const y = wrap(n(2) * h + t * (5 + 7 * n(3)) * big, h); out.push([l + wrap(n(4) * w + Math.sin(t * (0.3 + n(5) * 0.4) + k) * 6 * big + t * 1.4 * size, w), top + y, 'snow', depth > 0.82 ? 1 : 0, big]); }
    else if (season === 'spring') { const y = wrap(n(2) * h + t * (4 + 5 * n(3)) * big, h); out.push([l + wrap(n(4) * w - t * (4 + 5 * n(5)) * size + Math.sin(t * 0.7 + k) * 7 * big, w), top + y, 'petal', Math.floor(t * 1.6 + k) & 3, big]); }
    else if (season === 'autumn') { const y = wrap(n(2) * h + t * (6 + 6 * n(3)) * big, h); out.push([l + wrap(n(4) * w + Math.sin(t * (0.6 + n(5) * 0.5) + k * 2) * 15 * big - t * 2 * size, w), top + y, 'leaf', (Math.floor(t * 1.9 + k) & 3) + (k % 3) * 4, big]); }
    else if (season === 'summer') { const glow = clamp(Math.sin(t * (0.5 + n(6) * 0.5) + k * 1.7) * 1.4 - 0.1); if (glow > 0.12) out.push([l + w * n(4) + Math.sin(t * 0.21 * (1 + n(5)) + k) * 12 * size, top + h * (0.35 + 0.62 * n(2)) + Math.sin(t * 0.33 * (1 + n(3)) + k * 3) * 8 * size, 'firefly', glow, big]); }
  }
  return out;
}
const LEAF = ['#c9661f', '#9e3d1f', '#e0a03a'], PETAL = ['#f9c3d0', '#ee9db1', '#fff0f1', '#e07f98'];
// Draws one of them with put(x, y, color, alpha), so the caller can keep it behind the window bars.
export function drift([x, y, kind, step, size], time, put) {
  const X = Math.floor(x), Y = Math.floor(y), dim = time === 'night' ? 0.62 : 1, big = size > 1.5;
  if (kind === 'snow') { // by day a cool shadow under each flake keeps it visible against a pale sky and white ground
    const shade = time === 'day' || time === 'morning' ? '#8fa6bf' : '#c3cde0'; put(X, Y, '#ffffff', dim); if (step || big) { put(X + 1, Y, '#f4f8fd', dim); put(X, Y + 1, '#e6eef7', dim); put(X + 1, Y + 1, shade, 0.85 * dim); if (big && step) { put(X - 1, Y, '#eef4fb', 0.7 * dim); put(X, Y - 1, '#ffffff', 0.7 * dim); put(X, Y + 2, shade, 0.7 * dim); } } else put(X, Y + 1, shade, 0.55 * dim);
  }
  else if (kind === 'petal') { const pale = time === 'day' || time === 'morning', c = PETAL[pale && !big ? 1 : step], d = pale ? '#dc7590' : PETAL[(step + 1) & 3]; put(X, Y, c, dim); if (size > 1.9) for (const [i, j] of step & 1 ? [[0, 2], [1, 2], [-1, 1]] : [[2, 0], [0, -1], [1, -1]]) put(X + i, Y + j, i + j > 1 ? d : c, dim); put(X + 1, Y + (step === 1 ? 1 : 0), d, dim); if (big) { put(X, Y + 1, d, dim); put(X + 1, Y + 1, c, dim); if (step > 1) put(X + 2, Y + 1, d, 0.9 * dim); else put(X + (step ? 2 : -1), Y, c, 0.9 * dim); } }
  else if (kind === 'leaf') { const c = LEAF[step >> 2], turn = step & 3; put(X, Y, c, dim); if (size > 1.9) for (const [i, j] of turn & 1 ? [[1, 2], [2, 2], [0, 2], [2, 1]] : [[-1, 0], [0, -1], [1, -1], [2, -1], [-1, 1]]) put(X + i, Y + j, i + j > 2 ? '#7a3a1c' : c, dim); put(X + 1, Y + (turn & 1), c, dim); if (!big && size > 0.8) put(X + (turn & 1), Y + 1, '#7a3a1c', 0.8 * dim); if (big) { put(X + (turn < 2 ? 2 : 0), Y + 1, c, dim); put(X + 1, Y + 1 - (turn & 1), '#7a3a1c', 0.8 * dim); if (turn === 2) put(X + 2, Y, c, dim); } }
  else { put(X, Y, '#fbffd0', step); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(X + i, Y + j, '#e3f27a', step * 0.5); if (big) for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) put(X + i, Y + j, '#cfe35a', step * 0.24); }
}
