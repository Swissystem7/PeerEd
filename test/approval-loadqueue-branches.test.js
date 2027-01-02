'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  emptyQueue, submit, approve, reject, loadQueue, APPROVER_ROLE
} = require('../src/lib/approval.js');
const { makeUnit } = require('../src/lib/unit.js');
const { PERSONAL_DATA_ERROR } = require('../src/lib/validator.js');

const A = makeUnit({ title: 'משוואות ריבועיות', subject: 'MATH', durationMinutes: 20, body: 'פותרים שלוש משוואות.' });
const B = makeUnit({ title: 'חוק ניוטון השני', subject: 'PHYSICS', durationMinutes: 15, body: 'כוח שווה מסה כפול תאוצה.' });
const C = makeUnit({ title: 'משפט פיתגורס', subject: 'MATH', durationMinutes: 10, body: 'שלוש דוגמאות.' });

const stored = (queue) => JSON.parse(JSON.stringify(queue));
const edit = (queue, fn) => { const copy = stored(queue); fn(copy); return copy; };

test('loadQueue branches: a foreign key next to the entries is refused like one inside an entry', () => {
  const q = submit(emptyQueue(), A);
  for (const key of ['coordinator', 'school', 'teacher']) {
    assert.throws(() => loadQueue(edit(q, (s) => { s[key] = 'x'; })), { message: PERSONAL_DATA_ERROR });
  }
});

test('loadQueue branches: an entry that is not an object is refused with its id', () => {
  const q = submit(emptyQueue(), A);
  for (const bad of ['x', null, 7]) {
    assert.throws(() => loadQueue(edit(q, (s) => { s.entries[A.id] = bad; })),
      { message: 'invalid stored entry: ' + A.id });
  }
});

test('loadQueue branches: revision and seq must be integers inside their bounds', () => {
  const q = submit(emptyQueue(), A);
  for (const patch of [{ revision: 0 }, { revision: 1.5 }, { revision: '1' }, { seq: 1.5 }, { seq: '1' }, { seq: Number.MAX_SAFE_INTEGER }]) {
    assert.throws(() => loadQueue(edit(q, (s) => { Object.assign(s.entries[A.id], patch); })), /bad revision or seq/);
  }
});

test('loadQueue branches: a stored reason the gate would rewrite is refused, not cleaned on the way in', () => {
  const q = reject(submit(emptyQueue(), A), A.id, 'חסר הסבר');
  for (const text of ['חסר  הסבר', ' חסר הסבר', 'חסר הסבר ']) {
    assert.throws(() => loadQueue(edit(q, (s) => { s.entries[A.id].reason = text; })), /not the text reject\(\) wrote/);
  }
});

test('loadQueue branches: a reason on an approved unit is refused like one on a pending unit', () => {
  const q = approve(submit(emptyQueue(), A), A.id);
  assert.throws(() => loadQueue(edit(q, (s) => { s.entries[A.id].reason = 'חסר'; })),
    /reason on a unit that was not rejected/);
});

test('loadQueue branches: two entries cannot share a seq', () => {
  const q = submit(submit(emptyQueue(), A), B);
  assert.throws(() => loadQueue(edit(q, (s) => { s.entries[B.id].seq = s.entries[A.id].seq; })), /seq already used/);
});

test('loadQueue branches: a stored nextSeq is honoured only when it is ahead of every entry', () => {
  let q = emptyQueue();
  q = submit(q, A); q = submit(q, B); q = submit(q, C);
  assert.equal(loadQueue(edit(q, (s) => { s.nextSeq = 10; })).nextSeq, 10);
  assert.equal(loadQueue(edit(q, (s) => { s.nextSeq = 2; })).nextSeq, 4);
  assert.equal(loadQueue(edit(q, (s) => { s.nextSeq = '10'; })).nextSeq, 4);
  assert.equal(loadQueue(edit(q, (s) => { s.nextSeq = Number.MAX_SAFE_INTEGER + 5; })).nextSeq, 4);
});

test('loadQueue branches: a unit the gate refuses for a non-personal reason is wrapped with its id', () => {
  const q = submit(emptyQueue(), A);
  assert.throws(() => loadQueue(edit(q, (s) => { s.entries[A.id].unit.body = '  טקסט לא נקי  '; })),
    new RegExp('invalid stored entry: bad unit for ' + A.id));
});

test('loadQueue branches: a mixed queue loads with each decision shape intact', () => {
  let q = emptyQueue();
  q = submit(q, A); q = submit(q, B); q = submit(q, C);
  q = approve(q, B.id);
  q = reject(q, C.id, 'חסר הסבר');
  const loaded = loadQueue(stored(q));
  assert.deepEqual(loaded, q);
  assert.equal(loaded.entries[B.id].decidedBy, APPROVER_ROLE);
  assert.equal('reason' in loaded.entries[B.id], false);
  assert.equal(loaded.entries[C.id].reason, 'חסר הסבר');
  assert.equal('decidedBy' in loaded.entries[A.id], false);
});
