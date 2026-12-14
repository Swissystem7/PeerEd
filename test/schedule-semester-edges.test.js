'use strict';
// Edge cases for schedule.js and semester.js: empty input, boundary values, invalid types,
// Hebrew/unicode text and duplicates. Pure functions only; no personal data is used.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSchedule, findConflicts, suggestAlternatives, sortSlots } = require('../src/lib/schedule.js');
const { makeSemester, isTeachingDay, expandSessions, cancelSession, planMakeup, addDays, diffDays, parseDate } = require('../src/lib/semester.js');

const pair = (s, p, slots, subs) => ({ studentIndex: s, pupilIndex: p, sharedSlots: slots || ['SUN_8'], sharedSubjects: subs || ['MATH'] });

// ---------- schedule.js ----------

test('sortSlots: non-array input gives an empty list', () => {
  for (const v of [undefined, null, 'SUN_8', 42, {}, true]) assert.deepEqual(sortSlots(v), []);
});

test('sortSlots: drops invalid/Hebrew slots, canonicalises and de-duplicates', () => {
  const out = sortSlots(['MON_9', 'SUN_08', 'SUN_8', 'ראשון_8', 'sun_8', 'FRI_23', 'SAT_7', null, 7, 'TUE_22', 'MON_9']);
  assert.deepEqual(out, ['SUN_8', 'MON_9', 'TUE_22']);
});

test('sortSlots: orders by day first, then numeric hour (not string order)', () => {
  assert.deepEqual(sortSlots(['SUN_10', 'SUN_9', 'SAT_8', 'SUN_22', 'SUN_8']), ['SUN_8', 'SUN_9', 'SUN_10', 'SUN_22', 'SAT_8']);
});

test('buildSchedule: empty / missing pairs return empty frozen result', () => {
  for (const v of [undefined, null, [], 'x', {}]) {
    const r = buildSchedule(v);
    assert.deepEqual([r.sessions.length, r.unscheduled.length, r.waitlist.length, r.conflicts.length], [0, 0, 0, 0]);
    assert.ok(Object.isFrozen(r) && Object.isFrozen(r.sessions));
  }
});

test('buildSchedule: invalid pair shapes are INVALID_PAIR and not waitlisted', () => {
  const r = buildSchedule([null, {}, { studentIndex: '0', pupilIndex: 0 }, { studentIndex: 0, pupilIndex: 1.5 }]);
  assert.equal(r.sessions.length, 0);
  assert.deepEqual(r.unscheduled.map((u) => [u.pairIndex, u.reason]), [[0, 'INVALID_PAIR'], [1, 'INVALID_PAIR'], [2, 'INVALID_PAIR'], [3, 'INVALID_PAIR']]);
  assert.equal(r.waitlist.length, 0);
});

test('buildSchedule: unknown or Hebrew subjects count as no shared subject', () => {
  const r = buildSchedule([pair(0, 0, ['SUN_8'], ['מתמטיקה', 'math', 'ART'])]);
  assert.equal(r.sessions.length, 0);
  assert.equal(r.waitlist[0].reason, 'NO_SHARED_SLOT_OR_SUBJECT');
});

test('buildSchedule: only invalid slots count as no shared slot', () => {
  const r = buildSchedule([pair(0, 0, ['SUN_7', 'SUN_23', 'יום_8'])]);
  assert.equal(r.unscheduled[0].reason, 'NO_SHARED_SLOT_OR_SUBJECT');
});

test('buildSchedule: out-of-range options fall back to defaults', () => {
  const p = [pair(0, 0, ['SUN_8', 'MON_8'])];
  for (const bad of [{ weeks: 0 }, { weeks: 53 }, { weeks: 1.5 }, { weeks: 'two' }, { weeks: -1 }]) {
    assert.equal(buildSchedule(p, bad).sessions.length, 1, JSON.stringify(bad));
  }
  const d = buildSchedule(p, { durationMinutes: 14 }).sessions[0];
  assert.equal(d.durationMinutes, 60);
  assert.equal(buildSchedule(p, { durationMinutes: 181 }).sessions[0].durationMinutes, 60);
});

test('buildSchedule: boundary option values are accepted', () => {
  const p = [pair(0, 0, ['SUN_8'])];
  assert.equal(buildSchedule(p, { durationMinutes: 15 }).sessions[0].durationMinutes, 15);
  assert.equal(buildSchedule(p, { durationMinutes: 180 }).sessions[0].durationMinutes, 180);
  assert.equal(buildSchedule(p, { weeks: 52 }).sessions.length, 52);
  assert.equal(buildSchedule(p, { weeks: '3' }).sessions.length, 3); // numeric string is a valid integer
});

test('buildSchedule: sessionsPerWeek is capped by the number of shared slots', () => {
  const r = buildSchedule([pair(0, 0, ['SUN_8', 'MON_8'])], { sessionsPerWeek: 7, maxSessionsPerPupilWeek: 14 });
  assert.equal(r.sessions.length, 2);
  assert.deepEqual(findConflicts(r.sessions, { maxSessionsPerPupilWeek: 14 }), []);
});

test('buildSchedule: duplicate pair is blocked, not double-booked', () => {
  const r = buildSchedule([pair(0, 0, ['SUN_8']), pair(0, 0, ['SUN_8'])]);
  assert.equal(r.sessions.length, 1);
  assert.equal(r.waitlist[0].pairIndex, 1);
  assert.equal(r.waitlist[0].reason, 'STUDENT_DOUBLE_BOOKED');
});

test('buildSchedule: subjects rotate across sessions and weeks', () => {
  const r = buildSchedule([pair(0, 0, ['SUN_8'], ['MATH', 'CS'])], { weeks: 3 });
  assert.deepEqual(r.sessions.map((s) => s.subject), ['MATH', 'CS', 'MATH']);
});

test('findConflicts: tolerates non-array and null entries', () => {
  assert.deepEqual(findConflicts(null), []);
  assert.deepEqual(findConflicts([null, undefined]), []);
});

test('findConflicts: over-cap is reported once per pupil-week', () => {
  const s = (i, slot) => ({ studentIndex: i, pupilIndex: 0, slot, week: 0 });
  const out = findConflicts([s(0, 'SUN_8'), s(1, 'SUN_9'), s(2, 'SUN_10'), s(3, 'SUN_11')], { maxSessionsPerPupilWeek: 1 });
  assert.equal(out.filter((c) => c.type === 'PUPIL_OVER_CAP').length, 1);
  assert.equal(out[0].maxSessionsPerPupilWeek, 1);
});

test('suggestAlternatives: falsy pair or no shared slots gives []', () => {
  assert.deepEqual(suggestAlternatives(null, []), []);
  assert.deepEqual(suggestAlternatives(pair(0, 0, []), []), []);
  assert.deepEqual(suggestAlternatives(pair(0, 0, ['bad']), null), []);
});

test('suggestAlternatives: never more than 3, skips taken slots, null subject when none', () => {
  const p = { studentIndex: 0, pupilIndex: 0, sharedSlots: ['SUN_8', 'SUN_9', 'SUN_10', 'SUN_11', 'SUN_12'] };
  const taken = [{ studentIndex: 0, pupilIndex: 9, slot: 'SUN_8', week: 0 }];
  const alts = suggestAlternatives(p, taken, { weeks: 4 });
  assert.equal(alts.length, 3);
  assert.ok(alts.every((a) => a.slot !== 'SUN_8' && a.subject === null));
});

// ---------- semester.js ----------

test('parseDate: rejects invalid types, formats, impossible dates and Hebrew text', () => {
  for (const v of [undefined, null, 20260101, '', '2026-1-01', '2026/01/01', '2026-02-30', '2026-13-01', '2027-02-29', 'ראשון', '2026-01-01T00:00:00Z', ' 2026-01-01']) {
    assert.throws(() => parseDate(v), /invalid date/, String(v));
  }
});

test('parseDate: accepts leap day and year boundaries', () => {
  assert.equal(parseDate('2028-02-29').toISOString().slice(0, 10), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(diffDays('2026-12-31', '2027-01-01'), 1);
  assert.equal(diffDays('2027-01-01', '2026-12-31'), -1);
});

test('makeSemester: missing input and reversed range throw', () => {
  assert.throws(() => makeSemester(), /invalid date/);
  assert.throws(() => makeSemester({ startDate: '2026-01-05', endDate: '2026-01-04' }), /endDate is before startDate/);
});

test('makeSemester: single-day semester on Friday has no teaching days', () => {
  const s = makeSemester({ startDate: '2026-01-02', endDate: '2026-01-02', holidays: [] }); // Friday
  assert.deepEqual(s.teachingDays, []);
  const sun = makeSemester({ startDate: '2026-01-04', endDate: '2026-01-04', holidays: [] }); // Sunday
  assert.deepEqual(sun.teachingDays, ['2026-01-04']);
});

test('makeSemester: holiday entries are validated (code charset, date)', () => {
  const base = { startDate: '2026-01-04', endDate: '2026-01-08' };
  assert.throws(() => makeSemester(Object.assign({ holidays: [{ date: '2026-01-05', code: 'חנוכה' }] }, base)), /invalid holiday entry/);
  assert.throws(() => makeSemester(Object.assign({ holidays: [{ date: '2026-01-05', code: 'lower' }] }, base)), /invalid holiday entry/);
  assert.throws(() => makeSemester(Object.assign({ holidays: [{ date: '2026-01-05' }] }, base)), /invalid holiday entry/);
  assert.throws(() => makeSemester(Object.assign({ holidays: [null] }, base)), /invalid date/);
  assert.throws(() => makeSemester(Object.assign({ holidays: [{ date: 'bad', code: 'X' }] }, base)), /invalid date/);
});

test('makeSemester: duplicate holiday dates are harmless', () => {
  const s = makeSemester({ startDate: '2026-01-04', endDate: '2026-01-08', holidays: [{ date: '2026-01-05', code: 'A' }, { date: '2026-01-05', code: 'B' }] });
  assert.deepEqual(s.teachingDays, ['2026-01-04', '2026-01-06', '2026-01-07', '2026-01-08']);
  assert.ok(Object.isFrozen(s.holidays[0]));
});

test('makeSemester: default calendar expands Pesach break into every day', () => {
  const s = makeSemester({ startDate: '2026-03-22', endDate: '2026-04-12' });
  for (const d of ['2026-03-25', '2026-03-31', '2026-04-08']) assert.equal(isTeachingDay(s, d), false, d);
  assert.equal(isTeachingDay(s, '2026-04-09'), true);
  assert.throws(() => isTeachingDay(s, 'not-a-date'), /invalid date/);
});

test('expandSessions: invalid sessions and out-of-semester weeks are skipped', () => {
  const sem = makeSemester({ startDate: '2026-01-04', endDate: '2026-01-10', holidays: [] });
  const r = expandSessions([null, { slot: 'XYZ_8', week: 0 }, { slot: 'SUN_8', week: '0' }, { slot: 'SUN_8', week: 1 }, { slot: 'FRI_8', week: 0 }, { slot: 'MON_8', week: 0 }], sem);
  assert.deepEqual(r.skipped.map((x) => x.reason), ['INVALID_SESSION', 'INVALID_SESSION', 'INVALID_SESSION', 'OUT_OF_SEMESTER', 'NON_TEACHING_DAY']);
  assert.deepEqual(r.sessions.map((s) => s.date), ['2026-01-05']);
  assert.deepEqual(expandSessions(undefined, sem).sessions, []);
});

test('cancelSession / planMakeup: invalid input and limit bounds', () => {
  assert.throws(() => cancelSession(null), /invalid session/);
  assert.throws(() => cancelSession({ slot: 'SUN_8' }), /invalid session/);
  const sem = makeSemester({ startDate: '2026-01-04', endDate: '2026-03-01', holidays: [] });
  const c = cancelSession({ date: '2026-01-04' }, sem);
  assert.equal(c.needsMakeup, true);
  assert.equal(cancelSession({ date: '2026-01-04' }).needsMakeup, true); // no semester: cannot know it is a holiday, so makeup stays owed
  assert.deepEqual(planMakeup(null, sem), []);
  assert.deepEqual(planMakeup(c, sem, { limit: 0 }), []);
  assert.equal(planMakeup(c, sem, { limit: -5 }).length, 0);
  assert.equal(planMakeup(c, sem, { limit: 99 }).length, 3);
  assert.equal(planMakeup(c, sem, { limit: 1.5 }).length, 3);
  assert.deepEqual(planMakeup(c, sem, { limit: 2 }), ['2026-01-11', '2026-01-18']);
});

test('planMakeup: no dates past semester end', () => {
  const sem = makeSemester({ startDate: '2026-01-04', endDate: '2026-01-12', holidays: [] });
  assert.deepEqual(planMakeup({ date: '2026-01-04' }, sem), ['2026-01-11']);
});
