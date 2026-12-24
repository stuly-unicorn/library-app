// Makes the look test: one still picture of the starting room, exactly as big as the phone's screen.
// Run: npm run look
// For another iPhone, give its screen size in points: npm run look -- 402x874
import { drawRoom, W, H, SCALE } from '../art/room.js';
import { Canvas } from '../art/pixel.js';
import { savePng } from './png.js';

const [wide, tall] = (process.argv[2] ?? '393x852').split('x').map(Number), dir = new URL('.', import.meta.url).pathname;
if (!(wide > 300 && wide <= W && tall > 600 && tall <= H)) throw new Error(`Use a size such as 393x852, at most ${W}x${H}`);

// art pixels per point, and screen pixels per art pixel on a 3x iPhone
for (const [scale, px] of [[SCALE, 3 / SCALE]]) {
  const room = drawRoom({ scale }), w = Math.ceil((wide * 3) / px), h = Math.ceil((tall * 3) / px), x0 = Math.floor((room.w - w) / 2), y0 = Math.floor((room.h - h) / 2), view = new Canvas(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) view.data[y * w + x] = room.get(x0 + x, y0 + y);
  savePng(`${dir}look-${px}px.png`, view, px, wide * 3, tall * 3);
  console.log(`look-${px}px.png: ${w} x ${h} art pixels, ${wide * 3} x ${tall * 3} on screen`);
}
