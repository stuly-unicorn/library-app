// The garden window on the screen: the garden with its weather, and the cycle calendar on a scroll.
import { garden as picture } from '../art/garden.js';
import { QUIET, weather, drift } from '../art/outside.js';
import { paper, roller, seal, outline, SIGNS, SIGN_COLOR, ROD } from '../art/scroll.js';
import { noise } from '../art/pixel.js';
import { clamp } from '../art/scene.js';
import { change } from './reveal.js';
import { addDays, between, byStart, phaseOn, mark, problem, question, tell, sayRange, PHASES } from './cycle.js';
import { sayDate, newId } from './library.js';
import { $, icon, toCanvas, calm, loop, play, stepped, star, open, ask, toast } from './ui.js';

const W = 440, H = 956, COUNT = { winter: 200, spring: 110, summer: 46, autumn: 84 }, SIZE = [1, 2, 3, 4, 3, 2, 1];
const box = $('garden'), view = $('garden-view'), air = $('garden-air'), stars = $('garden-stars'), vc = view.getContext('2d'), ac = air.getContext('2d'), sc = stars.getContext('2d'), grid = $('days');
let app, drawn = null, outside = QUIET, month = null, stop = null, unrolled = true, long = 0, sheet = '', written = '';

export const setup = (a) => { app = a; };
export const isOpen = () => box.open;

// ---- the garden ---------------------------------------------------------------------

const key = (o) => `${o.season} ${o.time}`, NAMES = { winter: 'in winter, with soft snow', spring: 'in spring, with falling blossoms', summer: 'in summer, with fireflies', autumn: 'in autumn, with falling leaves' }, HOURS = { morning: 'in the morning', day: 'by day', evening: 'at sunset', night: 'at night' };
function named(o) { outside = o; drawn = key(o); view.setAttribute('aria-label', `A garden ${o.season ? `${NAMES[o.season]}, ` : ''}${HOURS[o.time]}`); }
function paint(o) { if (drawn !== key(o)) vc.drawImage(toCanvas(picture(o)), 0, 0); named(o); }
function frame(_, t) {
  ac.clearRect(0, 0, W, H); if (!outside.season) return; const put = (x, y, color, alpha) => { ac.globalAlpha = Math.min(1, alpha); ac.fillStyle = color; ac.fillRect(x, y, 1, 1); };
  for (const bit of weather(outside.season, t + 20, [0, 0, W, 858], COUNT[outside.season], 2.4)) drift(bit, outside.time, put); ac.globalAlpha = 1;
}
// The garden turns into its next season or hour in small patches, from the sky down.
async function turn(next) {
  if (drawn === key(next)) return; if (calm() || !box.open) { paint(next); frame(0, 0); return; }
  const now = vc.getImageData(0, 0, W, H), c = toCanvas(picture(next)), step = change(now, c.getContext('2d').getImageData(0, 0, W, H), W, 0, (x, y) => 0.08 + 0.6 * (y / H) + 0.24 * noise(x >> 3, y >> 3, 350) + 0.06 * noise(x >> 1, y >> 1, 351)); named(next);
  await play(1.7, (p) => { step(p); vc.putImageData(now, 0, 0); });
}
// When an hour or a day has passed while the garden was open.
export function refresh() { if (!box.open) return; turn(app.outside()); if (written !== app.days().today && !$('log').open) write(); }

function centre() {
  const r = box.getBoundingClientRect(), dpr = devicePixelRatio || 1, snap = (v) => Math.round(v * dpr) / dpr; for (const el of [view, air, stars]) { el.style.left = `${snap((r.width - W) / 2)}px`; el.style.top = `${snap((r.height - H) / 2)}px`; }
}

// ---- the scroll ----------------------------------------------------------------------

function measure() {
  const r = $('scroll').getBoundingClientRect(), w = Math.floor(r.width), h = Math.floor(r.height) - ROD, size = `${w} ${h}`; long = h; if (sheet !== size && h > 100) { sheet = size; for (const [id, c] of [['paper', paper(w - 34, h)], ['rod-top', roller(w)], ['rod-low', roller(w)]]) { const el = $(id); el.width = c.w; el.height = c.h; el.style.width = `${c.w}px`; el.style.height = `${c.h}px`; el.getContext('2d').drawImage(toCanvas(c), 0, 0); } } pull(unrolled ? 1 : 0);
}
// 0 is rolled up, 1 is fully open. The lower roller goes down and the paper follows it.
function pull(p) { const h = Math.round(8 + (long - 8) * p); $('sheet').style.clipPath = `inset(0 0 ${long - h}px 0)`; $('rod-low').style.transform = `translateY(${h}px)`; }
async function roll(down) {
  unrolled = down; $('roll').textContent = down ? 'See the garden' : 'Calendar'; $('sheet').inert = !down; $('sheet').style.visibility = 'visible'; await play(0.75, (t) => { const p = stepped(t); pull(down ? p : 1 - p); }); if (unrolled === down) $('sheet').style.visibility = down ? 'visible' : 'hidden';
}
$('roll').onclick = () => roll(!unrolled); $('rod-top').onclick = $('rod-low').onclick = () => roll(!unrolled);

export async function show() {
  paint(app.outside()); month = app.days().today.slice(0, 7); write(); box.showModal(); centre(); unrolled = true; measure(); pull(0); if (calm()) frame(0, 0); else stop ??= loop(frame, 8);
  $('month').focus({ preventScroll: true }); await roll(true);
}
$('garden-back').onclick = () => box.close();
box.onclose = () => { stop?.(); stop = null; app.closed(); };
addEventListener('resize', () => { if (box.open) { centre(); measure(); } });

// ---- the calendar --------------------------------------------------------------------

const kept = new Map(); // each seal is drawn once and then copied
function stamped(kind, n, first) {
  const name = `${kind} ${n} ${first}`; if (!kept.has(name)) kept.set(name, toCanvas(kind === 'logged' ? seal(n, first) : outline(n))); const from = kept.get(name), el = document.createElement('canvas'); el.width = from.width; el.height = from.height; el.getContext('2d').drawImage(from, 0, 0); el.className = 'seal'; return el;
}
const nextMonth = (m, by) => { const [y, k] = m.split('-').map(Number), d = y * 12 + k - 1 + by; return `${Math.floor(d / 12)}-${String((d % 12) + 1).padStart(2, '0')}`; };

function write() {
  const { today, latest } = app.days(), { periods, phases } = app.store, first = `${month}-01`, lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7, total = between(first, `${nextMonth(month, 1)}-01`), cells = []; written = today;
  $('month').textContent = sayDate(first, { month: 'long', year: 'numeric' }); $('month-on').disabled = month >= addDays(latest, 62).slice(0, 7); $('month-back').disabled = month <= '1970-01';
  for (let i = 0; i < total; i++) {
    const date = addDays(first, i), day = document.createElement('button'), number = document.createElement('span'), m = mark(periods, date, phases), phase = phases && !m ? phaseOn(periods, date, today) : null; day.type = 'button'; day.dataset.date = date; number.textContent = i + 1; day.append(number); if (!i) day.style.gridColumnStart = lead + 1;
    const about = [sayDate(date)]; if (date === today) { day.className = 'today'; about.push('today'); day.setAttribute('aria-current', 'date'); }
    if (m) { day.classList.add(m.kind); day.prepend(stamped(m.kind, (i + 1) % 5, Boolean(m.first))); about.push(m.kind === 'logged' ? `logged, day ${m.day} of a period` : m.why === 'next' ? 'next period, estimated' : 'period, estimated'); }
    else if (phase && phase !== 'period') { const { season } = PHASES[phase]; icon(day, SIGNS[season], 2, SIGN_COLOR[season]).className = 'sign'; about.push(`${season}, estimated`); }
    day.setAttribute('aria-label', about.join(', ')); day.disabled = date > latest; day.onclick = () => log(mark(periods, date, true)?.period ?? null, date); cells.push(day);
  }
  grid.replaceChildren(...cells); grid.style.setProperty('--rows', Math.ceil((lead + total) / 7)); say();
}

function say() {
  const { today } = app.days(), { periods, phases } = app.store, { title, lines } = tell(periods, today, phases), odd = phases ? question(periods) : null, last = byStart(periods).at(-1), open = last && !last.end && between(last.start, today) < 14;
  $('cycle-title').textContent = odd ? 'Is this right?' : title; $('cycle-lines').replaceChildren(...(odd ? [`${odd.days < 15 ? 'Only ' : ''}${odd.days} days between the periods from ${sayDate(odd.from, { day: 'numeric', month: 'long' })} and ${sayDate(odd.to, { day: 'numeric', month: 'long' })}. ${odd.days < 15 ? 'Is something wrong in the log?' : 'Was one missed in the log?'}`] : lines).map((line) => { const p = document.createElement('p'); p.textContent = line; return p; }));
  const yes = $('cycle-main'), no = $('cycle-other'); no.hidden = !odd; yes.classList.toggle('main', !odd);
  if (odd) { yes.textContent = 'Yes'; no.textContent = 'No'; yes.onclick = () => answer(odd, false); no.onclick = () => answer(odd, true); }
  else { yes.textContent = open ? 'Log the last day' : 'Log a period'; yes.onclick = () => (open ? log(last, null, true) : log(null, today)); }
}
function answer(odd, counts) {
  if (!app.keep(app.store.periods.map((p) => (p.id === odd.id ? { ...p, answer: { gap: odd.days, counts } } : p)))) return; write(); turn(app.outside()); $('cycle-title').focus();
  toast(counts ? 'Counted in the estimates.' : 'Left out of the estimates. Tap a day to add or change a period.', null, 6);
}

function go(by) { if (by > 0 && $('month-on').disabled) return; month = nextMonth(month, by); write(); }
$('month-back').onclick = () => go(-1); $('month-on').onclick = () => go(1);
let from = null; grid.addEventListener('pointerdown', (e) => { from = e.isPrimary ? e.clientX : null; }); // a swipe turns the month, and is not a tap on a day
grid.addEventListener('pointerup', (e) => { if (from === null) return; const by = e.clientX - from; from = null; if (Math.abs(by) < 48) return; const no = (c) => { c.stopPropagation(); c.preventDefault(); }; grid.addEventListener('click', no, true); setTimeout(() => { grid.removeEventListener('click', no, true); go(by < 0 ? 1 : -1); }, 30); });

// ---- logging -------------------------------------------------------------------------

let editing = null;
function log(period, date, ending = false) {
  editing = period; const { today, latest } = app.days(), start = $('log-start'), end = $('log-end'); $('log-title').textContent = ending ? 'Log the last day' : period ? 'Change this period' : 'Log a period'; start.max = end.max = latest; start.value = period ? period.start : date; end.value = period?.end ?? (ending ? today : ''); if (ending && end.value < start.value) end.value = start.value;
  $('log-note').textContent = app.store.phases ? 'The last day can wait. Until it is logged, 5 days are assumed.' : 'The last day can wait.'; $('log-problem').textContent = ''; $('log-delete').hidden = !period || ending; open('log');
}
$('log-cancel').onclick = () => $('log').close();
$('log-save').onclick = async () => { // saved first. The seals come after.
  const { periods } = app.store, was = new Set(), next = { id: editing?.id ?? newId(), start: $('log-start').value, end: $('log-end').value || null, at: editing?.at ?? Date.now(), answer: editing?.answer ?? null }, wrong = problem(periods, next, app.days().latest); $('log-problem').textContent = wrong ?? ''; if (wrong) return;
  const ended = editing && editing.start === next.start && editing.end !== next.end; for (let d = editing?.start; d && d <= (editing.end ?? editing.start); d = addDays(d, 1)) was.add(d);
  if (!app.keep(editing ? periods.map((p) => (p.id === editing.id ? next : p)) : [...periods, next])) return;
  $('log').close(); month = (ended && next.end ? next.end : next.start).slice(0, 7); write(); const days = []; for (let d = next.start; d <= (next.end ?? next.start); d = addDays(d, 1)) if (!was.has(d)) days.push(d);
  grid.querySelector(`[data-date="${ended && next.end ? next.end : next.start}"]`)?.focus({ preventScroll: true }); await press(days); turn(app.outside());
};
$('log-delete').onclick = () => {
  const gone = editing, { periods } = app.store; if (!app.keep(periods.filter((p) => p.id !== gone.id))) return; $('log').close(); write(); turn(app.outside()); $('month').focus({ preventScroll: true });
  toast('Period deleted.', () => { if (problem(app.store.periods, gone, gone.end ?? gone.start)) { ask({ title: 'Not put back', text: `Another period now covers ${sayRange(gone.start, gone.end ?? gone.start)}.` }); return; } if (!app.keep([...app.store.periods, gone])) return; if (box.open) { write(); turn(app.outside()); } });
};

// The seals are pressed into the paper one after another. Then one soft glow that fades, and a few twinkles.
async function press(days) {
  const seals = days.map((d) => grid.querySelector(`[data-date="${d}"] .seal`)).filter(Boolean); if (!seals.length || calm()) return; const lag = Math.min(0.12, 0.7 / seals.length), one = 0.45, all = 0.15 + one + lag * (seals.length - 1);
  await play(all, (t) => seals.forEach((el, i) => { const p = clamp((t * all - 0.15 - i * lag) / one); el.style.opacity = p > 0 ? 1 : 0; el.parentElement?.classList.toggle('bare', p <= 0); el.style.transform = `scale(${p < 0.25 ? 2 : p < 0.5 ? 1.5 : p < 0.75 ? 0.9 : 1})`; }));
  const at = view.getBoundingClientRect(), spots = seals.slice(0, 12).map((el) => { el.style.opacity = el.style.transform = ''; el.parentElement.classList.add('warm'); const r = el.getBoundingClientRect(); return [r.left - at.left + r.width / 2, r.top - at.top + 18]; });
  await play(1.3, (t) => { sc.clearRect(0, 0, W, H); if (t < 1) spots.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) { const beat = Math.floor(t * 18) - i - k * 4; if (beat >= 0 && beat < SIZE.length) star(sc, x + (noise(i, k, 352) - 0.5) * 40, y + (noise(i, k, 353) - 0.5) * 36, SIZE[beat]); } }); }); for (const el of seals) el.parentElement?.classList.remove('warm');
}

// ---- what everything means ---------------------------------------------------------------

$('open-about').onclick = () => { const put = (id, el) => $(id).childElementCount || $(id).append(el); put('about-seal', stamped('logged', 1, false)); put('about-outline', stamped('guess', 1, false)); for (const s of Object.keys(SIGNS)) if (!$(`about-${s}`).childElementCount) icon($(`about-${s}`), SIGNS[s], 3, SIGN_COLOR[s]); open('about-cycle'); };
icon($('garden-back'), 'back', 3); icon($('month-back'), 'left', 3); icon($('month-on'), 'right', 3); icon($('open-about'), 'info', 3);
