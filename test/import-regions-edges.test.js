'use strict';
// Edge cases for import-availability.js and regions.js: empty input, boundaries, invalid types,
// Hebrew/unicode text and duplicate rows. All fixtures are synthetic; no personal data.
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAvailabilityCsv } = require('../src/lib/import-availability.js');
const { REGIONS, isRegion, getValidRegions, normalizeRegion } = require('../src/lib/regions.js');

const HEADER = 'role,region,subjects,availability';
const csv = (...rows) => [HEADER, ...rows].join('\n');

// ---------- regions.js ----------

test('regions: list is frozen and getValidRegions returns the same list', () => {
  assert.ok(Object.isFrozen(REGIONS));
  assert.equal(getValidRegions(), REGIONS);
  assert.throws(() => { 'use strict'; REGIONS.push('MARS'); });
});

test('isRegion: only exact upper-case codes', () => {
  assert.equal(isRegion('CENTER'), true);
  for (const v of ['center', ' CENTER', '', 'מרכז', 'צפון', null, undefined, 0, ['CENTER'], { toString: () => 'CENTER' }]) {
    assert.equal(isRegion(v), false, String(v));
  }
});

test('normalizeRegion: trims and upper-cases, rejects Hebrew and non-strings', () => {
  assert.equal(normalizeRegion('  tel_aviv \t'), 'TEL_AVIV');
  assert.equal(normalizeRegion('\nJerusalem\n'), 'JERUSALEM');
  for (const v of ['', '   ', 'tel aviv', 'TEL-AVIV', 'ירושלים', 'НORTH' /* Cyrillic Н */, null, 5, {}]) {
    assert.equal(normalizeRegion(v), null, String(v));
  }
});

// ---------- import-availability.js ----------

test('import: invalid types throw before any parsing', () => {
  for (const v of [undefined, null, 1, [], {}, Buffer.from(HEADER)]) {
    assert.throws(() => parseAvailabilityCsv(v), /invalid import: expected text/);
  }
});

test('import: empty and whitespace-only text gives empty frozen result', () => {
  for (const v of ['', '   ', '\n\n\r\n', '\t']) {
    const r = parseAvailabilityCsv(v);
    assert.deepEqual([r.profiles.length, r.errors.length], [0, 0]);
    assert.ok(Object.isFrozen(r));
  }
});

test('import: header only gives no profiles and no errors', () => {
  const r = parseAvailabilityCsv(HEADER + '\n');
  assert.deepEqual([r.profiles.length, r.errors.length], [0, 0]);
});

test('import: header is case/space tolerant but order and count are strict', () => {
  assert.equal(parseAvailabilityCsv(' Role , REGION,subjects ,Availability\nstudent,CENTER,MATH,SUN_8').profiles.length, 1);
  assert.throws(() => parseAvailabilityCsv('region,role,subjects,availability'), /invalid import header/);
  assert.throws(() => parseAvailabilityCsv('role,region,subjects'), /invalid import header/);
  assert.throws(() => parseAvailabilityCsv(HEADER + ',extra'), /invalid import header/);
  assert.throws(() => parseAvailabilityCsv('תפקיד,אזור,מקצועות,זמינות'), /invalid import header/);
});

test('import: Hebrew values are rejected per row with a reason, not stored', () => {
  const r = parseAvailabilityCsv(csv(
    'סטודנט,CENTER,MATH,SUN_8',
    'student,מרכז,MATH,SUN_8',
    'student,CENTER,מתמטיקה,SUN_8',
    'student,CENTER,MATH,ראשון_8'
  ));
  assert.equal(r.profiles.length, 0);
  assert.deepEqual(r.errors.map((e) => e.reason), ['INVALID_ROLE', 'INVALID_REGION', 'INVALID_SUBJECT', 'INVALID_SLOT']);
  assert.ok(!JSON.stringify(r).includes('מרכז'), 'rejected raw text is not echoed back');
});

test('import: personal data inside Hebrew free text refuses the whole paste', () => {
  const text = csv('student,CENTER,MATH,SUN_8', 'pupil,CENTER,MATH,SUN_8 # טלפון 050-1234567');
  assert.throws(() => parseAvailabilityCsv(text), (e) => e.message === 'personal data is not accepted');
});

test('import: CRLF / CR line endings and blank lines keep physical line numbers', () => {
  const r = parseAvailabilityCsv('\r\n' + HEADER + '\r\n\r\nstudent,CENTER,MATH\rpupil,NORTH,CS,MON_9');
  assert.equal(r.profiles.length, 1);
  assert.deepEqual(r.errors, [{ line: 4, reason: 'WRONG_COLUMNS' }]);
});

test('import: duplicates are detected regardless of order, case and slot spelling', () => {
  const r = parseAvailabilityCsv(csv(
    'student,CENTER,MATH;CS,SUN_8;MON_9',
    'STUDENT,center,cs;math,mon_9;SUN_08',
    'pupil,CENTER,MATH;CS,SUN_8;MON_9'
  ));
  assert.equal(r.profiles.length, 2, 'same data with another role is not a duplicate');
  assert.deepEqual(r.errors, [{ line: 3, reason: 'DUPLICATE_ROW' }]);
});

test('import: slot hour boundaries 8 and 22 are accepted, 7 and 23 rejected', () => {
  const ok = parseAvailabilityCsv(csv('student,CENTER,MATH,SUN_8;SAT_22'));
  assert.equal(ok.profiles.length, 1);
  const bad = parseAvailabilityCsv(csv('student,CENTER,MATH,SUN_7', 'student,CENTER,MATH,SAT_23', 'student,CENTER,MATH,SUN_8;SUN_7'));
  assert.deepEqual(bad.errors.map((e) => e.reason), ['INVALID_SLOT', 'INVALID_SLOT', 'INVALID_SLOT']);
});

test('import: empty subject/slot cells and trailing separators', () => {
  const r = parseAvailabilityCsv(csv('student,CENTER,,SUN_8', 'student,CENTER,MATH,', 'student,CENTER,MATH;,SUN_8;'));
  assert.deepEqual(r.errors.map((e) => e.reason), ['INVALID_SUBJECT', 'INVALID_SLOT']);
  assert.equal(r.profiles.length, 1);
});

test('import: a pasted parentConsent column is never read', () => {
  const r = parseAvailabilityCsv(csv('pupil,CENTER,MATH,SUN_8,true'));
  assert.deepEqual(r.errors, [{ line: 2, reason: 'WRONG_COLUMNS' }]);
  const ok = parseAvailabilityCsv(csv('pupil,CENTER,MATH,SUN_8'));
  assert.notEqual(ok.profiles[0].parentConsent, true);
});
