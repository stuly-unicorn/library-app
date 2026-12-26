// Small helpers for everything on the screen: pictures, steps of movement, questions, the keyboard.
import { rampOf } from '../art/colors.js';

export const $ = (id) => document.getElementById(id);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FPS = 14; // chunky on purpose, like the art

// ---- pictures ---------------------------------------------------------------------

function pixels(ctx, c) {
  const img = ctx.createImageData(c.w, c.h), out = new Uint32Array(img.data.buffer);
  for (let i = 0; i < out.length; i++) { const v = c.data[i]; if (v >= 0) out[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16); }
  return img;
}
// Puts a picture on a canvas. `dot` is the size of one art pixel in points.
export function blit(el, c, dot = 1) {
  if (el.width !== c.w || el.height !== c.h) { el.width = c.w; el.height = c.h; }
  el.style.width = `${c.w * dot}px`; el.style.height = `${c.h * dot}px`; const ctx = el.getContext('2d'); ctx.putImageData(pixels(ctx, c), 0, 0); return el;
}
export function toCanvas(c) { const el = document.createElement('canvas'); el.width = c.w; el.height = c.h; const ctx = el.getContext('2d'); ctx.putImageData(pixels(ctx, c), 0, 0); el.ox = c.ox ?? 0; el.oy = c.oy ?? 0; return el; }
export const cssColor = (ramp, step) => `#${rampOf(ramp)[step].toString(16).padStart(6, '0')}`;

const ICONS = {
  plus: ['....##....', '....##....', '....##....', '....##....', '##########', '##########', '....##....', '....##....', '....##....', '....##....'],
  find: ['..####....', '.#....#...', '#......#..', '#......#..', '#......#..', '#......#..', '.#....##..', '..####.##.', '.......###', '........##'],
  gear: ['...####...', '.#.####.#.', '##########', '.###..###.', '###....###', '###....###', '.###..###.', '##########', '.#.####.#.', '...####...'],
  info: ['...##...', '...##...', '........', '.####...', '...##...', '...##...', '...##...', '...##...', '.######.'],
  back: ['...#......', '..##......', '.###......', '##########', '##########', '.###......', '..##......', '...#......'],
  left: ['....##', '...##.', '..##..', '.##...', '##....', '.##...', '..##..', '...##.', '....##'], right: ['##....', '.##...', '..##..', '...##.', '....##', '...##.', '..##..', '.##...', '##....'],
};
// Draws an icon from its dots, in the colour of the text around it.
export function icon(el, name, dot = 3, color) {
  const rows = Array.isArray(name) ? name : ICONS[name], c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; c.style.width = `${c.width * dot}px`; c.style.height = `${c.height * dot}px`; c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d'); ctx.fillStyle = color ?? getComputedStyle(el).color; rows.forEach((r, y) => [...r].forEach((p, x) => { if (p === '#') ctx.fillRect(x, y, 1, 1); })); el.prepend(c); return c;
}

// A star of one to four pixels, for twinkles.
const GOLD = ['#fffbe9', '#ffe9b8', '#e9b968'];
export function star(ctx, x, y, size, colors = GOLD) {
  const dot = (i, j, c) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(x) + i, Math.floor(y) + j, 1, 1); }; dot(0, 0, colors[0]);
  for (let k = 1; k < size; k++) for (const [i, j] of [[k, 0], [-k, 0], [0, k], [0, -k]]) dot(i, j, colors[k === 1 ? 1 : 2]);
}

// ---- movement ---------------------------------------------------------------------

// Calls fn(frame, seconds) a fixed number of times a second, until it returns false or the returned function is called.
export function loop(fn, fps = FPS) {
  let id, last = -1, start;
  const tick = (now) => { start ??= now; const frame = Math.floor(((now - start) / 1000) * fps); if (frame !== last) { last = frame; if (fn(frame, (now - start) / 1000) === false) return; } id = requestAnimationFrame(tick); };
  id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
}

// Plays something that lasts a moment: fn(p) with p from 0 to 1, in steps. A tap anywhere skips to the end.
const playing = new Set();
export const skip = () => { for (const end of [...playing]) end(); };
addEventListener('pointerdown', skip, true);
export function play(seconds, fn) {
  return new Promise((done) => {
    if (calm() || document.hidden) { fn(1); done(); return; }
    let stop; const end = () => { if (!playing.delete(end)) return; stop?.(); fn(1); done(); };
    playing.add(end); fn(0); stop = loop((_, t) => { if (t >= seconds) { end(); return false; } fn(t / seconds); return true; });
    setTimeout(end, seconds * 1000 + 400); // in case the phone pauses the drawing
  });
}
export const stepped = (p) => p * p * (3 - 2 * p);

// Puts a room of 440 x 956 in the middle of its dialog, on whole screen pixels. On very small screens it is made a little smaller.
export function fitWorld(box, world) {
  const r = box.getBoundingClientRect(), dpr = devicePixelRatio || 1, snap = (v) => Math.round(v * dpr) / dpr, size = Math.min(1, r.width / 372, r.height / 626);
  world.style.transform = size < 1 ? `scale(${size})` : ''; world.style.left = `${snap((r.width - 440 * size) / 2)}px`; world.style.top = `${snap((r.height - 956 * size) / 2)}px`; return { size, width: r.width, height: r.height };
}

// ---- questions and messages -------------------------------------------------------------

// Sheets close by their own button, by Escape, and tell whoever opened them.
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
export function open(id, focus) { const d = $(id); if (!d.open) d.showModal(); (focus ?? d.querySelector('h2'))?.focus(); return d; }

// Asks a question and answers true or false. With `pass`, asks for a passphrase and answers with it, or null: 'new' to choose one,
// 'old' to type it again, 'word' for a short password that also opens with the return key.
// `check` runs when Yes is tapped: it may take a moment, and an error it throws is shown instead of closing.
export function ask({ title, text = '', yes = 'OK', no = null, pass = null, check = null }) {
  const d = $('ask'), field = $('pass'), again = $('pass-again'), problem = $('pass-problem'); $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-text').hidden = !text; $('ask-yes').textContent = yes; $('ask-no').textContent = no ?? ''; $('ask-no').hidden = !no;
  $('ask-pass').hidden = !pass; again.hidden = pass !== 'new'; field.value = again.value = problem.textContent = ''; $('pass-show').checked = false; field.type = again.type = 'password'; field.autocomplete = again.autocomplete = pass === 'new' ? 'new-password' : pass === 'word' ? 'off' : 'current-password';
  field.placeholder = pass === 'word' ? 'Password' : 'Passphrase'; field.setAttribute('aria-label', field.placeholder); field.enterKeyHint = pass === 'word' ? 'go' : ''; field.onkeydown = (e) => { if (pass === 'word' && e.key === 'Enter') { e.preventDefault(); $('ask-yes').click(); } };
  return new Promise((answer) => {
    let result = pass ? null : false, busy = false;
    $('ask-no').onclick = () => { if (!busy) d.close(); };
    $('ask-yes').onclick = async () => {
      if (busy) return; problem.textContent = '';
      if (pass === 'new' && field.value !== again.value) { problem.textContent = 'These two are not the same.'; return; }
      if (check) { busy = true; $('ask-yes').disabled = true; try { result = await check(field.value); } catch (e) { problem.textContent = e.message; if (pass === 'word') { field.focus(); field.select(); } return; } finally { busy = false; $('ask-yes').disabled = false; } } else result = pass ? field.value : true;
      d.close();
    };
    d.oncancel = (e) => { if (busy) e.preventDefault(); }; d.onclose = () => { field.value = again.value = ''; answer(result); };
    d.showModal(); (pass ? field : $('ask-title')).focus();
  });
}
$('pass-show').onchange = (e) => { $('pass').type = $('pass-again').type = e.target.checked ? 'text' : 'password'; };

// A short message at the bottom, with Undo when there is something to undo.
let toastEnds;
const topmost = () => [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body; // an open sheet covers everything outside it, so the message moves into it
document.addEventListener('close', (e) => { if (e.target.contains($('toast'))) topmost().append($('toast')); }, true);
export function toast(text, undo = null, seconds = 9) {
  const el = $('toast'), b = el.querySelector('button'), hide = () => { clearTimeout(toastEnds); el.hidden = true; }; clearTimeout(toastEnds);
  topmost().append(el); el.querySelector('span').textContent = text; b.hidden = !undo; b.onclick = () => { hide(); undo(); }; el.hidden = false; toastEnds = setTimeout(hide, seconds * 1000);
}

// ---- the keyboard ------------------------------------------------------------------

// Keeps sheets inside the part of the screen that the keyboard leaves free.
const view = window.visualViewport;
function room() {
  const typing = view.height < innerHeight - 120 && document.activeElement?.matches('input, textarea'), root = document.documentElement;
  root.classList.toggle('typing', typing); if (typing) { root.style.setProperty('--tall', `${view.height}px`); root.style.setProperty('--shift', `${view.offsetTop}px`); } else { root.style.removeProperty('--tall'); root.style.removeProperty('--shift'); scrollTo(0, 0); }
}
if (view) { view.addEventListener('resize', room); view.addEventListener('scroll', room); document.addEventListener('focusout', () => setTimeout(room, 60)); }
