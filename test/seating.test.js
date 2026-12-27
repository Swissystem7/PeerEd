'use strict';
// The class map's logic without a screen: the same pairs as match.js, the accepted pairs from two regions,
// and the ways out for whoever waits. And what store.js and profile.js keep for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { seating, seatAcross, accept, dropPair, dropPerson, byTime } = require('../src/lib/seating.js');
const { matchPairs, matchAcrossRegions } = require('../src/lib/match.js');
const { makeProfile, addHour, PERSONAL_DATA_ERROR } = require('../src/lib/profile.js');
const { serialize, deserialize, emptyState } = require('../src/lib/store.js');
const example = require('../src/lib/class-example.js');
const { openApp, press } = require('../test-support/fake-dom.js');

const student = (region, availability, subjects) => makeProfile({ role: 'student', region, availability, subjects });
const pupil = (region, availability, subjects, parentConsent = true) => makeProfile({ role: 'pupil', region, availability, subjects, parentConsent });

test('seating: the desks are matchPairs(), in list positions, each with its place in that result', () => {
  const people = example.people();
  const S = people.filter((p) => p.role === 'student');
  const P = people.filter((p) => p.role === 'pupil');
  const pairs = matchPairs(S, P);
  const plan = seating(people, []);
  assert.equal(plan.pairs.length, pairs.length);
  plan.pairs.forEach((d) => {
    assert.equal(people[d.a], S[pairs[d.n].studentIndex]);
    assert.equal(people[d.b], P[pairs[d.n].pupilIndex]);
    assert.deepEqual(d.regions, [people[d.a].region]);
  });
  const placed = plan.pairs.flatMap((d) => [d.a, d.b]).concat(plan.wait.map((w) => w.id)).sort((a, b) => a - b);
  assert.deepEqual(placed, people.map((_, i) => i), 'everyone sits or waits, once');
  assert.deepEqual(seating([], []), { pairs: [], wait: [] });
  assert.deepEqual(seating(undefined, undefined), { pairs: [], wait: [] });
});

test('seating: hours go by the week, Sunday first', () => {
  assert.deepEqual(byTime(['MON_9', 'SUN_16', 'SAT_8', 'SUN_9']), ['SUN_9', 'SUN_16', 'MON_9', 'SAT_8']);
});

test('seating: with nothing accepted the offers are matchAcrossRegions()', () => {
  const people = [student('NORTH', ['SUN_9'], ['MATH']), pupil('SOUTH', ['SUN_9'], ['MATH'])];
  assert.deepEqual(seatAcross(people, [], []), { seated: [], offers: matchAcrossRegions([people[0]], [people[1]], []) });
  assert.deepEqual(seating(people, []).wait.map((w) => w.far), [0, 1]);
});

test('seating: an accepted pair holds only while it is a good one', () => {
  const s = student('NORTH', ['SUN_9'], ['MATH']);
  const across = accept([], 0, 1);
  assert.equal(seating([s, pupil('SOUTH', ['SUN_9'], ['MATH'])], across).pairs[0].regions.length, 2);
  assert.equal(seating([s, pupil('SOUTH', ['SUN_9'], ['MATH'], false)], across).pairs.length, 0, 'no consent, no pair');
  assert.equal(seating([s, pupil('SOUTH', ['SUN_10'], ['MATH'])], across).pairs.length, 0, 'no shared hour');
  assert.equal(seating([s, pupil('SOUTH', ['SUN_9'], ['CS'])], across).pairs.length, 0, 'no shared subject');
  assert.equal(seating([s, student('SOUTH', ['SUN_9'], ['CS'])], across).pairs.length, 0, 'not a pupil');
  const local = seating([s, pupil('SOUTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_9'], ['MATH'])], across);
  assert.deepEqual(local.pairs.map((d) => [d.a, d.b, d.n]), [[0, 2, 0]], 'a pair in the region comes first');
});

test('accepted pairs: one desk each, and the places follow the list', () => {
  const two = accept(accept([], 0, 3), 1, 4);
  assert.deepEqual(accept(two, 0, 4), [{ student: 0, pupil: 4 }]);
  assert.deepEqual(dropPair(two, 1, 4), [{ student: 0, pupil: 3 }]);
  assert.deepEqual(dropPerson(two, 2), [{ student: 0, pupil: 2 }, { student: 1, pupil: 3 }]);
  assert.deepEqual(dropPerson(two, 3), [{ student: 1, pupil: 3 }]);
});

test('waiting: a move by one hour is offered only to someone who would then really be a pair', () => {
  const near = (a, b) => seating([a, b], []).wait.map((w) => w.near && w.near.id);
  assert.deepEqual(near(student('NORTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_10'], ['MATH'])), [0, 1]);
  assert.deepEqual(near(student('NORTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_10'], ['CS'])), [null, null], 'no shared subject');
  assert.deepEqual(near(student('NORTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_11'], ['MATH'])), [null, null], 'two hours');
  assert.deepEqual(near(student('NORTH', ['SUN_22'], ['MATH']), pupil('NORTH', ['MON_8'], ['MATH'])), [null, null], 'another day');
});

test('waiting: a student is told of a pupil who waits only for consent, and whether such pupils are not counted', () => {
  const fits = seating([student('NORTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_9'], ['MATH'], false)], []).wait.find((w) => w.id === 0);
  assert.deepEqual([fits.needs, fits.gated], [1, true]);
  const other = seating([student('NORTH', ['SUN_9'], ['MATH']), pupil('NORTH', ['SUN_12'], ['CS'], false)], []).wait.find((w) => w.id === 0);
  assert.deepEqual([other.needs, other.gated], [undefined, true]);
});

test('store: accepted pairs are two list positions and nothing else, and a document without them is as it was', () => {
  const people = [student('NORTH', ['SUN_9'], ['MATH']), pupil('SOUTH', ['SUN_9'], ['MATH'])];
  const plain = serialize({ ...emptyState(), people });
  assert.equal(plain.includes('across'), false);
  assert.equal(serialize({ ...emptyState(), people, across: [] }), plain);
  const text = serialize({ ...emptyState(), people, across: [{ student: 0, pupil: 1 }] });
  assert.deepEqual(deserialize(text).across, [{ student: 0, pupil: 1 }]);
  const swap = (to) => deserialize(text.replace('{"student":0,"pupil":1}', to));
  assert.throws(() => swap('{"student":0,"pupil":1,"name":"x"}'), new RegExp(PERSONAL_DATA_ERROR));
  for (const bad of ['{"student":1,"pupil":0}', '{"student":0,"pupil":7}', '{"student":"0","pupil":1}', 'null', '[0,1]']) {
    assert.throws(() => swap(bad), /invalid stored state: across/, bad);
  }
  assert.throws(() => deserialize(text.replace('[{"student":0,"pupil":1}]', '{}')), /invalid stored state: across/);
});

test('addHour: one more hour through the gate, everything else stays', () => {
  const p = makeProfile({ role: 'pupil', region: 'NORTH', availability: ['SUN_9'], subjects: ['MATH'], parentConsent: true, aiLevel: 'advanced' });
  const more = addHour(p, 'SUN_10');
  assert.deepEqual(more, { ...p, availability: ['SUN_9', 'SUN_10'] });
  assert.deepEqual(addHour(more, 'SUN_10').availability, more.availability);
  assert.throws(() => addHour(p, 'SUN_99'), /invalid availability slot/);
  assert.throws(() => addHour({ ...p, name: 'x' }, 'SUN_10'), new RegExp(PERSONAL_DATA_ERROR));
  assert.throws(() => addHour(null, 'SUN_10'), /profile must be an object/);
});

test('consent can be changed for a person who came from an imported list with an area', () => {
  const $ = openApp();
  $('pilotCsvInput').value = 'role,area,aiTopics,aiLevel,slots\npupil,NORTH,AI_CREATIVE,beginner,SUN_9';
  $('commitPilotCsvBtn').fire('click');
  const saved = () => JSON.parse($.store.peered_app_v1).people[0];
  const before = saved();
  press($('peopleList'), 'data-consent', '0');
  assert.doesNotMatch($('addStatus').className, /bad/, $('addStatus').textContent);
  assert.equal(saved().parentConsent, !before.parentConsent);
  assert.deepEqual({ ...saved(), parentConsent: 0 }, { ...before, parentConsent: 0 });
});
