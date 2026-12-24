// The shelves from close by: every book is wide enough to tap. Swipe sideways to go along the shelves.
import { closeShelf, drawCloseShelf, loneBook, NEAR, DOT } from '../art/closeup.js';
import { roomAt, rowsOf } from '../art/shelf.js';
import { byDate, spine, label, sayDate } from './library.js';
import { $, blit, play, stepped, calm } from './ui.js';

const near = $('near'); let rows = [], watcher;

export const isOpen = () => !near.hidden;
export function build(books, stage, onPick) {
  watcher?.disconnect(); const order = byDate(books), wide = near.clientWidth || $('hall').clientWidth, tall = $('hall').clientHeight; let i = 0; near.replaceChildren();
  watcher = new IntersectionObserver((seen) => { // shelves are drawn when they come near, and let go when they are far away
    for (const s of seen) { const r = rows[s.target.dataset.n]; if (s.isIntersecting && !r.drawn) { r.drawn = true; blit(r.canvas, drawCloseShelf(r.plan, r.n), DOT); } else if (!s.isIntersecting && r.drawn) { r.drawn = false; r.canvas.width = r.canvas.height = 0; } }
  }, { root: near, rootMargin: '0px 100%' });
  const all = rowsOf(order.map(spine), roomAt(stage));
  rows = (all.length ? all : [[]]).map((row, n) => {
    const plan = closeShelf(row, wide, tall), el = document.createElement('div'), canvas = document.createElement('canvas'); el.className = 'row'; el.dataset.n = n; el.style.width = `${Math.round(plan.w * NEAR) * DOT}px`; canvas.setAttribute('aria-hidden', 'true'); canvas.width = canvas.height = 0; el.append(canvas);
    const spots = plan.items.map((item, k) => {
      const book = order[i++], b = document.createElement('button'), box = plan.boxes[k]; b.type = 'button'; b.setAttribute('aria-label', `${label(book)}, ${sayDate(book.date)}`);
      for (const [s, v] of Object.entries({ left: box.x, top: box.y - 12, width: box.w, height: box.h + 24 })) b.style[s] = `${v}px`; b.onclick = () => onPick(book.id); el.append(b); return { id: book.id, el: b, item, box };
    });
    near.append(el); watcher.observe(el); return { n, el, canvas, plan, spots, drawn: false };
  });
}
export function show(row = 0) { near.hidden = false; rows[Math.min(row, rows.length - 1)]?.el.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' }); }
export function hide() { near.hidden = true; }
const spot = (id) => rows.flatMap((r) => r.spots).find((s) => s.id === id);
export function reveal(id) { spot(id)?.el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); }

// A book slides up out of the shelf and comes toward us, or goes back the same way.
export async function slide(id, out) {
  const s = spot(id); if (!s || calm() || near.hidden) return; const { b, lean } = s.item, el = $('sprite'), pic = loneBook(b, NEAR), box = s.el.getBoundingClientRect(), hall = $('hall').getBoundingClientRect(); blit(el, pic, DOT); el.hidden = false;
  const gap = document.createElement('div'); gap.className = 'gap'; if (!lean) { for (const [k, v] of Object.entries({ left: s.box.x, top: s.box.y, width: s.box.w, height: s.box.h })) gap.style[k] = `${v}px`; s.el.parentElement.append(gap); }
  const x0 = box.left - 2 * NEAR * DOT, y0 = box.top + 12 - 2 * NEAR * DOT, x1 = hall.left + hall.width / 2 - pic.w * DOT / 2, y1 = hall.top + hall.height * 0.42 - pic.h * DOT / 2;
  await play(0.42, (t) => { const p = out ? t : 1 - t, up = Math.min(1, p / 0.4), over = stepped(Math.max(0, (p - 0.4) / 0.6)); el.style.transform = `translate(${Math.round(x0 + (x1 - x0) * over)}px, ${Math.round(y0 - 46 * up * (1 - over) + (y1 - y0) * over)}px)`; });
  el.hidden = true; gap.remove();
}
