'use strict';
// PeerEd - the approval flow (MVP item 5): nothing reaches a pupil until the approver has read it.
// The approver is a role, not a person: the owner's decision (7.9.2026) is that Aviran approves every
// unit in the MVP, and the queue records only that the role decided, never who. The queue is a plain,
// frozen, JSON-serializable value and every operation returns a new queue: no clock, no randomness, no
// network, no personal data. Order is a submission counter, so a list of pending units is the same on
// every device that replays the same submissions.

const { PERSONAL_DATA_ERROR } = require('./profile.js');
const { makeUnit } = require('./unit.js');
const { assertCleanText, PROFANITY_ERROR } = require('./validator.js');
const { computeScholarshipMilestones, recordPairHoursConfirmation } = require('./attendance.js');

const STATUSES = Object.freeze(['pending', 'approved', 'rejected']);
// The keys a stored entry may carry. The unit inside has its own gate (assertUnit, through makeUnit);
// this list is the gate for the record around it, so a teacher name or a note written next to a unit on
// disk is refused with the same message as everywhere else - and as one written inside the unit - not
// dropped on the way in.
const ENTRY_FIELDS = Object.freeze(['unit', 'status', 'revision', 'seq', 'decidedBy', 'reason']);
// the queue itself is only ever written with these two keys
const QUEUE_FIELDS = Object.freeze(['nextSeq', 'entries']);
const APPROVER_ROLE = 'owner';
const REASON_MAX_LENGTH = 300;
const NOT_PENDING_ERROR = 'unit is not pending: only a pending unit can be approved or rejected';
// The largest seq an entry may carry, the same bound as the session log: one below the last safe
// integer, so nextSeq (seq + 1) is still exact. Past 2^53 adding 1 no longer changes the number, the
// next unit would share a seq with the last one and loadQueue would refuse the saved queue - and with
// it the whole stored state. A stored seq or nextSeq beyond this is a value the app never wrote.
const MAX_SEQ = Number.MAX_SAFE_INTEGER - 1;

function emptyQueue() {
  return Object.freeze({ nextSeq: 1, entries: Object.freeze({}) });
}

function assertQueue(queue) {
  if (queue === null || typeof queue !== 'object' || Array.isArray(queue)
    || !Number.isInteger(queue.nextSeq) || queue.nextSeq < 1 || queue.nextSeq > MAX_SEQ + 1
    || queue.entries === null || typeof queue.entries !== 'object' || Array.isArray(queue.entries)) {
    throw new Error('invalid queue: expected a value from emptyQueue() or loadQueue()');
  }
}

// A unit is accepted only if it is exactly what makeUnit produces for its own fields: the privacy
// gate and the id rule are re-applied here, so a hand-built record with an extra key, a forged id or
// an uncleaned body cannot enter the queue through a stale copy.
// makeUnit sees the whole record, less the id it wrote itself, so its own gate is the one that refuses
// a key it does not know - a teacher name, a school - with the message that rule has everywhere. Until
// this only the four fields were handed to it and the extra key was caught by the shape check below,
// as 'invalid unit': a name written inside a stored unit was the one key on disk refused under another
// name, while the same name beside the unit (ENTRY_FIELDS), on a stored person or on a session row is
// personal data, and the card said "the stored queue entry is invalid" about a record that held a name.
function assertUnit(unit) {
  if (unit === null || typeof unit !== 'object' || Array.isArray(unit)) {
    throw new Error('invalid unit: expected a record from makeUnit');
  }
  const input = Object.assign({}, unit);
  delete input.id;
  const rebuilt = makeUnit(input);
  const keys = Object.keys(unit).sort();
  if (keys.join(',') !== 'body,durationMinutes,id,subject,title' || rebuilt.id !== unit.id
    || rebuilt.title !== unit.title || rebuilt.body !== unit.body) {
    throw new Error('invalid unit: expected a record from makeUnit');
  }
  return rebuilt;
}

function withEntry(queue, id, entry, nextSeq) {
  const entries = Object.assign({}, queue.entries);
  entries[id] = Object.freeze(entry);
  return Object.freeze({ nextSeq: nextSeq, entries: Object.freeze(entries) });
}

// A teacher submits a unit. A new id becomes pending. The same id with the same text is a repeat and
// changes nothing, not even the counter. The same id with a different body is a revision: it goes back
// to pending with the revision number raised, whatever the previous decision was, because the approver
// has not read the new text. A rejection reason is dropped with the text it was about.
// The same id already says the title is the same to a reader: unit.js hashes the title as a reader
// compares it (case, spacing, the marks nobody sees - an RLM a WhatsApp paste leaves in a Hebrew title),
// so only the body is compared here. Until this the stored title was compared character by character
// as well, and a unit pasted back with that RLM, or an English title retyped in another case, was a
// "revision" of nothing: it pulled an approved unit from every pupil's screen and put it back in the
// queue as a second version the approver could not tell from the first. A repeat keeps the title
// spelling the entry was approved with; a real revision takes the new text, title and body both.
function submit(queue, unit) {
  assertQueue(queue);
  const clean = assertUnit(unit);
  const existing = queue.entries[clean.id];
  if (existing && existing.unit.body === clean.body) return queue;
  if (existing) {
    return withEntry(queue, clean.id, {
      unit: clean, status: 'pending', revision: existing.revision + 1, seq: existing.seq
    }, queue.nextSeq);
  }
  if (queue.nextSeq > MAX_SEQ) throw new Error('approval queue is full: no sequence number left');
  return withEntry(queue, clean.id, { unit: clean, status: 'pending', revision: 1, seq: queue.nextSeq },
    queue.nextSeq + 1);
}

function pendingEntry(queue, id) {
  assertQueue(queue);
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(queue.entries, id)) {
    throw new Error('unknown unit id: ' + String(id));
  }
  const entry = queue.entries[id];
  if (entry.status !== 'pending') throw new Error(NOT_PENDING_ERROR);
  return entry;
}

function approve(queue, id) {
  const entry = pendingEntry(queue, id);
  return withEntry(queue, id, {
    unit: entry.unit, status: 'approved', revision: entry.revision, seq: entry.seq, decidedBy: APPROVER_ROLE
  }, queue.nextSeq);
}

// The reason is shown to the teacher, so it passes the same free-text gate as a unit: no personal data,
// no profanity, bounded length. An empty reason is refused - a rejection without a reason is not a decision.
// The gate's length errors name no field, so they are re-thrown naming the reason (the approver saw
// 'text too short' on an empty box); personal-data and profanity errors pass through unchanged.
function reject(queue, id, reason) {
  const entry = pendingEntry(queue, id);
  if (typeof reason !== 'string') throw new Error('invalid reason: expected a string');
  let clean;
  try {
    clean = assertCleanText(reason, { maxLength: REASON_MAX_LENGTH });
  } catch (err) {
    if (err.message === 'text too short') throw new Error('invalid reason: text too short, it is empty');
    if (err.message === 'text too long') {
      throw new Error('invalid reason: text too long, at most ' + REASON_MAX_LENGTH + ' characters');
    }
    throw err;
  }
  return withEntry(queue, id, {
    unit: entry.unit, status: 'rejected', revision: entry.revision, seq: entry.seq,
    decidedBy: APPROVER_ROLE, reason: clean
  }, queue.nextSeq);
}

function entriesByStatus(queue, status) {
  assertQueue(queue);
  const ids = Object.keys(queue.entries);
  const out = [];
  for (let i = 0; i < ids.length; i += 1) {
    const entry = queue.entries[ids[i]];
    if (entry.status === status) out.push(entry);
  }
  out.sort((a, b) => a.seq - b.seq);
  return out;
}

function listPending(queue) {
  return entriesByStatus(queue, 'pending');
}

// What a pupil or a student may see: approved units only, oldest submission first.
function approvedUnits(queue) {
  return entriesByStatus(queue, 'approved').map((entry) => entry.unit);
}

function statusOf(queue, id) {
  assertQueue(queue);
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(queue.entries, id)) return null;
  return queue.entries[id].status;
}

// A stored unit and a stored reason go through the same gates as a live submission and a live
// rejection - makeUnit, through assertUnit, and the text gate - and those word a refusal for the
// teacher or the approver who just typed the text: 'invalid title: text too long', 'text too short'.
// On load nobody typed anything, so a stored entry those gates refuse is refused as a stored entry,
// named like a bad status or seq below and the way loadLog names a stored row. Until this the
// participants card reported a saved queue whose unit carried an over-long title as "the saved list
// was refused: the title is too long", and one whose rejection reason was blank as "no text to
// check" - the check-text demo's line - sentences about a form nobody filled, while the screen's line
// for a stored queue entry went unused. The gate's own personal-data and profanity refusals pass
// through unchanged: they read the same on every screen, on load too.
function storedGate(id, what, check) {
  try {
    return check();
  } catch (err) {
    if (err.message === PERSONAL_DATA_ERROR || err.message === PROFANITY_ERROR) throw err;
    throw new Error('invalid stored entry: bad ' + what + ' for ' + id + ': ' + err.message);
  }
}

// Rebuild a queue from stored JSON (localStorage, a file). Every unit goes through makeUnit again and
// every reason through the text gate, so a record edited on disk cannot bring personal data or a
// forged status into the app. Anything that does not fit is an error, not a silent drop.
function assertStoredQueueShape(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)
    || data.entries === null || typeof data.entries !== 'object' || Array.isArray(data.entries)) {
    throw new Error('invalid stored queue');
  }
}

// One gate for both levels of the stored queue: a key the flow never writes is refused with the
// personal-data message, at the top level and inside an entry alike.
function assertKnownKeys(obj, fields) {
  const keys = Object.keys(obj);
  for (let k = 0; k < keys.length; k += 1) {
    if (fields.indexOf(keys[k]) === -1) throw new Error(PERSONAL_DATA_ERROR);
  }
}

function storedEntryDecidedBy(entry, raw, id) {
  if (raw.status !== 'pending') {
    // the flow records only that the role decided; a name written there on disk (or the role
    // missing) is a record it never wrote, refused like any other, not quietly repaired to the role
    if (raw.decidedBy !== APPROVER_ROLE) {
      throw new Error('invalid stored entry: decidedBy is not the approver role: ' + id);
    }
    entry.decidedBy = APPROVER_ROLE;
  } else if (raw.decidedBy !== undefined) {
    // nobody has decided a pending unit; a decider on one is a record the flow never writes, refused
    // like a reason on it, so a forged half-decision does not load as an ordinary pending unit
    throw new Error('invalid stored entry: decidedBy on a unit that is still pending: ' + id);
  }
}

function storedEntryReason(entry, raw, id) {
  if (raw.status === 'rejected') {
    if (typeof raw.reason !== 'string') {
      throw new Error('invalid stored entry: rejected without a reason: ' + id);
    }
    // the same rule as the unit: reject() wrote the text the gate returns, so a stored reason is that
    // text exactly, and one the gate would change (padding, doubled spaces) is a record the flow never
    // wrote - refused, not quietly cleaned on the way in
    const reason = storedGate(id, 'reason', () => assertCleanText(raw.reason, { maxLength: REASON_MAX_LENGTH }));
    if (reason !== raw.reason) {
      throw new Error('invalid stored entry: bad reason for ' + id + ': not the text reject() wrote');
    }
    entry.reason = reason;
  } else if (raw.reason !== undefined) {
    // a reason belongs to a rejection only; one on a pending or approved unit is not a record the
    // flow could have written, so it is refused rather than dropped
    throw new Error('invalid stored entry: reason on a unit that was not rejected: ' + id);
  }
}

// One stored entry, revalidated field by field exactly as the flow wrote it, or refused.
function loadStoredEntry(id, raw) {
  if (raw === null || typeof raw !== 'object') throw new Error('invalid stored entry: ' + id);
  assertKnownKeys(raw, ENTRY_FIELDS);
  const unit = storedGate(id, 'unit', () => assertUnit(raw.unit));
  if (unit.id !== id) throw new Error('invalid stored entry: id mismatch for ' + id);
  if (STATUSES.indexOf(raw.status) === -1) throw new Error('invalid stored entry: bad status for ' + id);
  if (!Number.isInteger(raw.revision) || raw.revision < 1 || !Number.isInteger(raw.seq) || raw.seq < 1
    || raw.seq > MAX_SEQ) {
    throw new Error('invalid stored entry: bad revision or seq for ' + id);
  }
  const entry = { unit: unit, status: raw.status, revision: raw.revision, seq: raw.seq };
  storedEntryDecidedBy(entry, raw, id);
  storedEntryReason(entry, raw, id);
  return Object.freeze(entry);
}

function loadQueue(data) {
  assertStoredQueueShape(data);
  // a key next to the entries (a coordinator name, a school) is refused like one inside an entry
  assertKnownKeys(data, QUEUE_FIELDS);
  const ids = Object.keys(data.entries);
  const entries = {};
  const seen = new Set();
  let maxSeq = 0;
  for (let i = 0; i < ids.length; i += 1) {
    const entry = loadStoredEntry(ids[i], data.entries[ids[i]]);
    // the counter is the order every device shows the queue in, so two entries cannot share a number
    if (seen.has(entry.seq)) throw new Error('invalid stored entry: seq already used: ' + ids[i]);
    seen.add(entry.seq);
    entries[entry.unit.id] = entry;
    if (entry.seq > maxSeq) maxSeq = entry.seq;
  }
  const nextSeq = Number.isInteger(data.nextSeq) && data.nextSeq > maxSeq && data.nextSeq <= MAX_SEQ + 1
    ? data.nextSeq : maxSeq + 1;
  return Object.freeze({ nextSeq: nextSeq, entries: Object.freeze(entries) });
}
module.exports = {
  APPROVER_ROLE,
  REASON_MAX_LENGTH,
  NOT_PENDING_ERROR,
  emptyQueue,
  submit,
  approve,
  reject,
  listPending,
  approvedUnits,
  statusOf,
  loadQueue,
  computeScholarshipMilestones,
  recordPairHoursConfirmation
};
