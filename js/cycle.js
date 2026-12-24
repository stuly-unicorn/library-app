// The rules of the cycle calendar. Dates are plain calendar dates, "2025-03-09", with no time zone.
//
// A logged period is { id, start, end, at, answer }. `end` is null until the last day is logged.
// `answer` belongs to the gap before it: { gap, counts } says how a very short or very long gap was explained.
import { isDate, sayDate } from './library.js';

const DAY = 86400000, noon = (d) => Date.parse(`${d}T12:00:00Z`);
export const addDays = (date, n) => new Date(noon(date) + n * DAY).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((noon(b) - noon(a)) / DAY); // days from a to b
export const byStart = (periods) => [...periods].sort((a, b) => (a.start < b.start ? -1 : 1));

export const SHORT = 15, LONG = 60, ASSUMED = 5; // a gap outside 15 to 60 days is asked about; without a last day, 5 days are assumed
const LONGEST = 21; // a period of more than three weeks is almost surely a typing mistake

// The days of one period. `sure` is false when the last day is only assumed.
export function daysOf(period, next = null) {
  if (period.end) return { from: period.start, to: period.end, sure: true };
  let to = addDays(period.start, ASSUMED - 1); if (next && to >= next.start) to = addDays(next.start, -1); return { from: period.start, to, sure: false };
}

// ---- logging ------------------------------------------------------------------------

// Says what is wrong with a period before it is saved, or null when it is fine.
export function problem(periods, { id = null, start, end = null }, today) {
  if (!isDate(start)) return 'Pick a first day.'; if (start > today) return 'The first day cannot be in the future.';
  if (end !== null) { if (!isDate(end)) return 'Pick a last day, or leave it empty.'; if (end < start) return 'The last day is before the first day.'; if (end > today) return 'The last day cannot be in the future.'; if (between(start, end) >= LONGEST) return 'That is more than three weeks. Check the two dates.'; }
  for (const p of periods) if (p.id !== id && start <= (p.end ?? p.start) && (end ?? start) >= p.start) return `These days overlap with the period from ${sayDate(p.start)}.`;
  return null;
}

// ---- cycles -------------------------------------------------------------------------

// The days from each start to the next. Odd ones count only after they were confirmed.
export function gaps(periods) {
  const list = byStart(periods); return list.slice(1).map((p, i) => {
    const days = between(list[i].start, p.start), odd = days < SHORT || days > LONG, answer = odd && p.answer?.gap === days ? p.answer : null; // an answer is forgotten once a date changed
    return { id: p.id, from: list[i].start, to: p.start, days, odd, answered: Boolean(answer), counts: !odd || answer?.counts === true };
  });
}
export const question = (periods) => gaps(periods).filter((g) => g.odd && !g.answered).at(-1) ?? null; // the most recent one first

// When the next period may start: always a range of days, never one date.
export function estimate(periods) {
  const last = byStart(periods).at(-1); if (!last) return null; const cycles = gaps(periods).filter((g) => g.counts).map((g) => g.days).slice(-6);
  if (cycles.length < 3) return { from: addDays(last.start, 28), to: addDays(last.start, 30), cycles: cycles.length, average: null };
  const average = cycles.reduce((a, b) => a + b, 0) / cycles.length, usual = Math.sqrt(cycles.reduce((a, b) => a + (b - average) ** 2, 0) / (cycles.length - 1)), spread = Math.max(1, usual);
  const soonest = between(last.start, daysOf(last).to) + 1, first = Math.max(soonest, Math.round(average - spread)), end = Math.max(first + 2, Math.round(average + spread));
  return { from: addDays(last.start, first), to: addDays(last.start, end), cycles: cycles.length, average };
}

// ---- phases -------------------------------------------------------------------------

export const PHASES = { period: { name: 'period', season: 'winter' }, follicular: { name: 'follicular', season: 'spring' }, ovulation: { name: 'ovulation', season: 'summer' }, luteal: { name: 'luteal', season: 'autumn' } };

// The phase of a day, or null when there is nothing to go by. Only the current cycle has estimated phases.
export function phaseOn(periods, date, today) {
  const list = byStart(periods), i = list.findLastIndex((p) => p.start <= date); if (i < 0) return null;
  const period = list[i], next = list[i + 1] ?? null; if (date <= daysOf(period, next).to) return 'period'; if (next) return null; // the period always wins
  const e = estimate(periods), day = between(period.start, date); if (day > LONG || (date > e.to && date > today)) return null;
  return date < addDays(e.from, -14) ? 'follicular' : date <= addDays(e.to, -14) ? 'ovulation' : 'luteal';
}

// Everything the calendar says about today.
export function now(periods, today) {
  const last = byStart(periods).at(-1); if (!last) return { day: null, estimate: null, late: false, quiet: false, phase: null };
  const date = today < last.start ? last.start : today, e = estimate(periods), day = between(last.start, date) + 1; // in another time zone it can still be the day before
  return { last, day, estimate: e, late: date > e.to, inRange: date >= e.from && date <= e.to, quiet: day - 1 > LONG, phase: phaseOn(periods, date, date) };
}

// How one day looks in the calendar: 'logged' gets the red seal, 'guess' only a pale outline. They are never the same.
export function mark(periods, date, estimates = true) {
  const list = byStart(periods), i = list.findLastIndex((p) => p.start <= date);
  if (i >= 0) { const p = list[i], d = daysOf(p, list[i + 1]); if (date <= d.to) { const first = date === p.start; return first || d.sure ? { kind: 'logged', period: p, first, day: between(p.start, date) + 1 } : estimates ? { kind: 'guess', why: 'days', period: p } : null; } }
  if (!estimates) return null; const e = estimate(periods); return e && date >= e.from && date <= e.to ? { kind: 'guess', why: 'next', period: null } : null;
}

// ---- wording --------------------------------------------------------------------------

// "3 to 6 January", "30 January to 2 February".
export function sayRange(from, to) {
  const full = { day: 'numeric', month: 'long' }; return from === to ? sayDate(from, full) : `${sayDate(from, from.slice(0, 7) === to.slice(0, 7) ? { day: 'numeric' } : full)} to ${sayDate(to, full)}`;
}
const PLAIN = { period: 'Winter: period', follicular: 'Spring: follicular phase', ovulation: 'Summer: ovulation', luteal: 'Autumn: luteal phase' };
// What the scroll says under the days. Every prediction is called an estimate, and nothing else is guessed.
export function tell(periods, today, estimates = true) {
  const s = now(periods, today); if (!s.last) return { title: 'Nothing logged yet', lines: [estimates ? 'Log the first day of a period, and the calendar can estimate the next one.' : 'Log the first day of a period, or tap any day.'] };
  if (!estimates) return { title: 'Last logged period', lines: [s.last.end ? `${sayRange(s.last.start, s.last.end)} ${s.last.end.slice(0, 4)}.` : `It began on ${sayDate(s.last.start)}.`] };
  const range = sayRange(s.estimate.from, s.estimate.to), lines = [s.late ? `Later than expected. The estimate was ${range}.` : `Next period, estimated: ${range}.`]; if (s.phase) lines.push(`${PLAIN[s.phase]}${s.phase === 'period' && mark(periods, today < s.last.start ? s.last.start : today)?.kind === 'logged' ? '' : ', estimated'}.`);
  return { title: `Day ${s.day} of this cycle`, lines };
}

// ---- time ----------------------------------------------------------------------------

// The date and the hour in a time zone. Without one, the phone's own is used.
export function clock(zone = null, at = new Date()) {
  const parts = (timeZone) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at).map((p) => [p.type, p.value]));
  let p; try { p = parts(zone ?? undefined); } catch { p = parts(undefined); } // a zone this phone does not know
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) + Number(p.minute) / 60 };
}
export const timeOfDay = (hour) => (hour >= 5 && hour < 9 ? 'morning' : hour >= 9 && hour < 17 ? 'day' : hour >= 17 && hour < 20.5 ? 'evening' : 'night');
