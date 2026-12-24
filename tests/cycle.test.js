import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, between, daysOf, problem, gaps, question, estimate, phaseOn, now, mark, clock, timeOfDay, tell, sayRange, PHASES } from '../js/cycle.js';

// Invented dates only.
const log = (...starts) => starts.map((s, i) => (Array.isArray(s) ? { id: `p${i}`, start: s[0], end: s[1], at: 0, answer: null } : { id: `p${i}`, start: s, end: null, at: 0, answer: null }));
const from = (first, ...lengths) => { const s = [first]; for (const n of lengths) s.push(addDays(s.at(-1), n)); return log(...s); };
const range = (periods) => { const e = estimate(periods); return [e.from, e.to]; };

test('days are counted right over month ends, leap years and clock changes', () => {
  assert.equal(addDays('2025-01-31', 1), '2025-02-01'); assert.equal(addDays('2024-02-28', 1), '2024-02-29'); assert.equal(addDays('2025-02-28', 1), '2025-03-01'); assert.equal(addDays('2024-12-31', 1), '2025-01-01'); assert.equal(addDays('2025-03-01', -1), '2025-02-28');
  assert.equal(between('2024-02-01', '2024-03-01'), 29); assert.equal(between('2025-02-01', '2025-03-01'), 28); assert.equal(between('2025-03-20', '2025-04-20'), 31); assert.equal(between('2025-10-20', '2025-11-10'), 21); assert.equal(between('1999-12-31', '2000-03-01'), 61);
});

test('with fewer than 3 complete cycles the next start is 28 to 30 days after the last one', () => {
  assert.equal(estimate([]), null); assert.deepEqual(range(log('2025-01-31')), ['2025-02-28', '2025-03-02']); assert.deepEqual(range(log('2024-01-31')), ['2024-02-28', '2024-03-01']); // leap year
  assert.deepEqual(range(from('2025-01-01', 35, 35)), [addDays('2025-03-12', 28), addDays('2025-03-12', 30)], 'two cycles are too few, whatever their length');
});

test('with 3 or more cycles it is their average, give or take their usual variation', () => {
  const even = from('2025-01-01', 29, 29, 29), last = even.at(-1).start; assert.deepEqual(range(even), [addDays(last, 28), addDays(last, 30)], 'at least 1 day either side');
  const varied = from('2025-01-01', 26, 30, 34), end = varied.at(-1).start; assert.deepEqual(range(varied), [addDays(end, 26), addDays(end, 34)], 'average 30, variation 4');
  assert.equal(estimate(varied).average, 30);
});

test('only the last 6 cycles are used', () => {
  const p = from('2024-01-01', 45, 45, 45, 28, 28, 28, 28, 28, 28), last = p.at(-1).start; assert.equal(estimate(p).cycles, 6); assert.deepEqual(range(p), [addDays(last, 27), addDays(last, 29)]);
});

test('the next period is always a range of at least 3 days, and never starts during the last one', () => {
  for (let k = 0; k < 400; k++) { const p = from('2023-05-17', ...Array.from({ length: k % 9 }, (_, i) => 15 + ((k * 13 + i * 29) % 46))), e = estimate(p); assert.ok(between(e.from, e.to) >= 2); assert.ok(e.from > daysOf(p.at(-1)).to); }
});

test('a gap under 15 or over 60 days is asked about and left out until it is answered', () => {
  assert.deepEqual([14, 15, 60, 61].map((n) => gaps(from('2025-01-01', n))[0].odd), [true, false, false, true]);
  const p = from('2025-01-01', 28, 28, 63, 28); assert.equal(question(p).days, 63); assert.equal(estimate(p).average, 28, 'left out while unanswered');
  const say = (counts) => p.map((q, i) => (i === 3 ? { ...q, answer: { gap: 63, counts } } : q)); assert.equal(question(say(false)), null); assert.equal(estimate(say(false)).average, 28, 'one was missed, so it stays out'); assert.equal(question(say(true)), null); assert.equal(estimate(say(true)).average, (28 * 3 + 63) / 4, 'it was right, so it counts');
  const moved = say(true).map((q, i) => (i === 3 ? { ...q, start: addDays(q.start, 1) } : q)); assert.equal(question(moved).days, 64, 'asked again once a date changed');
});

test('an odd gap does not count as a complete cycle', () => { const p = from('2025-01-01', 28, 28, 90), last = p.at(-1).start; assert.deepEqual(range(p), [addDays(last, 28), addDays(last, 30)]); });

test('later than expected begins the day after the range, and not before', () => {
  const p = log('2025-04-01'), at = (d) => now(p, d); assert.equal(at('2025-04-01').day, 1); assert.ok(!at('2025-04-28').inRange); assert.ok(at('2025-04-29').inRange); assert.ok(at('2025-05-01').inRange); assert.ok(!at('2025-05-01').late); assert.ok(at('2025-05-02').late); assert.ok(!at('2025-05-02').inRange);
  assert.equal(at('2025-05-20').phase, 'luteal', 'until the next period'); assert.ok(!at('2025-05-31').quiet); assert.ok(at('2025-06-01').quiet); assert.equal(at('2025-06-01').phase, null, 'after 60 days there is nothing to go by');
});

test('the four phases follow each other without a gap', () => {
  const p = log(['2025-04-01', '2025-04-04']), days = Array.from({ length: 30 }, (_, i) => phaseOn(p, addDays('2025-04-01', i), '2025-04-02')); // next estimated 29 April to 1 May
  assert.deepEqual(days, [...Array(4).fill('period'), ...Array(10).fill('follicular'), ...Array(3).fill('ovulation'), ...Array(13).fill('luteal')]); assert.equal(phaseOn(p, '2025-05-01', '2025-04-02'), 'luteal'); assert.equal(phaseOn(p, '2025-05-02', '2025-04-02'), null, 'nothing is estimated beyond the next period'); assert.equal(phaseOn(p, '2025-03-31', '2025-04-02'), null);
  assert.deepEqual(Object.values(PHASES).map((x) => x.season), ['winter', 'spring', 'summer', 'autumn']);
});

test('without a last day the first 5 days are the period, and they are marked as a guess', () => {
  const p = log('2025-02-26'); assert.deepEqual(daysOf(p[0]), { from: '2025-02-26', to: '2025-03-02', sure: false }); assert.equal(phaseOn(p, '2025-03-02', '2025-03-02'), 'period'); assert.equal(phaseOn(p, '2025-03-03', '2025-03-03'), 'follicular');
  assert.equal(mark(p, '2025-02-26').kind, 'logged'); assert.equal(mark(p, '2025-02-27').kind, 'guess'); assert.equal(mark(p, '2025-02-27', false), null);
});

test('in a short cycle the period wins', () => { const p = from('2025-01-01', 17, 17, 17).map((q) => ({ ...q, end: addDays(q.start, 6) })), last = p.at(-1).start; assert.equal(estimate(p).from, addDays(last, 16)); for (let i = 0; i < 7; i++) assert.equal(phaseOn(p, addDays(last, i), last), 'period'); assert.equal(phaseOn(p, addDays(last, 7), last), 'luteal'); });

test('logged and estimated days never look alike, and never fall on the same day', () => {
  const p = log(['2025-04-01', '2025-04-05'], '2025-04-29'); for (let i = 0; i < 80; i++) { const d = addDays('2025-03-25', i), m = mark(p, d); if (m) assert.ok(['logged', 'guess'].includes(m.kind)); }
  assert.deepEqual(['2025-04-01', '2025-04-05', '2025-04-06', '2025-04-29', '2025-04-30', '2025-05-27', '2025-05-29', '2025-05-30'].map((d) => mark(p, d)?.kind ?? null), ['logged', 'logged', null, 'logged', 'guess', 'guess', 'guess', null]);
  assert.equal(mark(p, '2025-05-27', false), null, 'no estimates when they are switched off');
});

test('impossible dates are refused with a clear reason', () => {
  const p = log(['2025-04-01', '2025-04-05']), at = (o) => problem(p, o, '2025-05-10'); assert.equal(at({ start: '2025-05-10' }), null); assert.equal(at({ start: '2025-04-06' }), null); assert.match(at({ start: '2025-05-11' }), /future/); assert.match(at({ start: '2025-05-01', end: '2025-04-30' }), /before/); assert.match(at({ start: '2025-05-01', end: '2025-05-12' }), /future/);
  assert.match(at({ start: '2025-04-03' }), /overlap/); assert.match(at({ start: '2025-03-30', end: '2025-04-01' }), /overlap/); assert.equal(at({ id: 'p0', start: '2025-04-02', end: '2025-04-05' }), null, 'a period may be corrected'); assert.match(at({ start: '2025-02-30' }), /first day/); assert.match(at({ start: '2025-04-10', end: '2025-05-05' }), /three weeks/);
});

test('an open period stops where the next one starts', () => { const p = log('2025-04-01', '2025-04-04'); assert.equal(daysOf(p[0], p[1]).to, '2025-04-03'); assert.equal(mark(p, '2025-04-04').first, true); });

test('the date and the hour are right in any time zone', () => {
  const at = new Date('2025-06-30T22:30:00Z'); assert.deepEqual(clock('Pacific/Auckland', at), { date: '2025-07-01', hour: 10.5 }); assert.deepEqual(clock('America/Phoenix', at), { date: '2025-06-30', hour: 15.5 }); assert.equal(clock('Not/AZone', at).date, clock(null, at).date);
  assert.equal(clock('UTC', new Date('2025-06-30T00:05:00Z')).hour, 5 / 60); assert.deepEqual([0, 4.9, 5, 8.9, 9, 16.9, 17, 20.4, 20.5, 23.9].map(timeOfDay), ['night', 'night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night']);
});

test('nothing breaks when today is still the day before in another time zone', () => { const s = now(log('2025-04-02'), '2025-04-01'); assert.equal(s.day, 1); assert.equal(s.phase, 'period'); });

test('ranges are written out clearly', () => {
  assert.equal(sayRange('2025-01-03', '2025-01-06'), '3 to 6 January'); assert.equal(sayRange('2025-01-30', '2025-02-02'), '30 January to 2 February'); assert.equal(sayRange('2024-12-30', '2025-01-02'), '30 December to 2 January'); assert.equal(sayRange('2025-01-03', '2025-01-03'), '3 January');
});

test('the words call every prediction an estimate, give a range, and never guess why', () => {
  const p = log(['2025-04-01', '2025-04-04']), say = (d, on = true) => tell(p, d, on); assert.deepEqual(say('2025-04-02'), { title: 'Day 2 of this cycle', lines: ['Next period, estimated: 29 April to 1 May.', 'Winter: period.'] }); assert.equal(say('2025-04-08').lines[1], 'Spring: follicular phase, estimated.'); assert.equal(say('2025-04-16').lines[1], 'Summer: ovulation, estimated.'); assert.equal(say('2025-04-20').lines[1], 'Autumn: luteal phase, estimated.');
  assert.equal(say('2025-05-02').lines[0], 'Later than expected. The estimate was 29 April to 1 May.'); assert.equal(say('2025-08-02').lines.length, 1); assert.equal(tell(log('2025-04-01'), '2025-04-03').lines[1], 'Winter: period, estimated.', 'an assumed day is an estimate too');
  assert.deepEqual(say('2025-04-20', false), { title: 'Last logged period', lines: ['1 to 4 April 2025.'] }); assert.equal(tell([], '2025-04-20').title, 'Nothing logged yet');
  for (let i = 0; i < 100; i++) { const all = JSON.stringify(say(addDays('2025-04-01', i))); assert.doesNotMatch(all, /mood|pms|pregnan|sorry|careful|will /i); assert.doesNotMatch(JSON.stringify(say(addDays('2025-04-01', i), false)), /estimat|expected|garden|cycle/i, 'nothing is predicted when it is switched off'); }
});
