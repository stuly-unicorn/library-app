// The moment the library grows. Each size has its own: what changes first, and where we look while it happens.
// Heights are measured in the first room, as in art/shelf.js. Times run from 0 to 1 over the whole moment.
import { noise } from '../art/pixel.js';
import { clamp, ease } from '../art/scene.js';

const part = (p, a, b) => ease(clamp((p - a) / (b - a)));
const speck = (x, y) => noise(x >> 1, y >> 1, 6); // changes come in small blocks, like the art
const onLadder = (x, y) => { const left = 206 + (28 * (690 - y)) / 464; return y > 218 && x > left - 5 && x < left + 29; };
export const REVEALS = {
  // 10 books: shelves rise in the bookcase, the ladder comes down, the rug rolls out.
  1: { seconds: 3.2, look: () => 0, glow: 0.8, when: (x, y) => (y > 738 ? 0.42 + 0.3 * (x / 440) : onLadder(x, y) ? 0.3 + 0.38 * ((y - 200) / 500) : 0.12 + 0.42 * clamp((640 - y) / 520)) + speck(x, y) * 0.06 },
  // 25 books: we step back and look a little higher while the ceiling lifts and the balcony is built, from the floor up.
  2: { seconds: 4, look: () => 0, glow: 0.82, when: (x, y) => (y > 200 ? 0.12 + speck(x, y) * 0.22 : 0.2 + 0.5 * ((200 - y) / 284) + 0.06 * noise(x >> 4, 1, 7)) + speck(x, y) * 0.05 },
  // 50 books: the ceiling opens, we follow the glass up to the top, stay with the stars, and come back down.
  3: { seconds: 6.6, look: (p) => part(p, 0.16, 0.5) - part(p, 0.8, 1), glow: 0.58, when: (x, y) => (y > 60 ? 0.05 + speck(x, y) * 0.14 : 0.08 + 0.42 * ((60 - y) / 460) + 0.03 * Math.abs(x - 220) / 220) + speck(x, y) * 0.05 },
  // 100 books: the wall opens onto the aisles, the floor turns to stone, and the chandelier comes on above us.
  4: { seconds: 7.4, look: (p) => part(p, 0.42, 0.6) - part(p, 0.84, 1), glow: 0.66, when: (x, y) => (y < 190 ? 0.5 + 0.1 * clamp(Math.hypot(x - 220, y + 10) / 260) : y > 640 ? 0.26 + 0.2 * (Math.abs(x - 220) / 220) : 0.06 + 0.28 * clamp(Math.abs(x - 324) / 100)) + speck(x, y) * 0.05 },
};

// Mixes two pictures of the same size: `now` starts as the old one and turns into `next`. Returns a function of the time.
export function change(now, next, width, high, when) {
  const a = new Uint32Array(now.data.buffer), b = new Uint32Array(next.data.buffer), spots = [], times = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { spots.push(i); times.push(when(i % width, Math.floor(i / width) - high)); }
  return (p) => { for (let k = 0; k < spots.length; k++) if (p >= 1 || times[k] <= p) a[spots[k]] = b[spots[k]]; };
}
