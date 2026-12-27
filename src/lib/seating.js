'use strict';
// PeerEd - who sits with whom on the class map (the opening screen). Pure: no DOM, no clock, no storage.
// The pairs are matchPairs() over the same roster every other screen reads, so the map cannot show a pair
// the match screen and the lessons screen do not have. On top of them come the pairs from two regions that
// the coordinator accepted: matchAcrossRegions() only suggests, a person decides, and that decision is all
// that is kept - two list positions, { student, pupil }, nothing about who they are.

const { matchPairs, matchAcrossRegions, explainUnmatched, hasParentConsent, shared } = require('./match.js');
const { DAYS, normalizeSlot } = require('./profile.js');

function slotKey(slot) {
  const parts = String(slot).split('_');
  return DAYS.indexOf(parts[0]) * 100 + Number(parts[1]);
}

// By weekday and hour, the way schedule.js puts a pair on its first free hour.
function byTime(slots) {
  return slots.slice().sort((a, b) => slotKey(a) - slotKey(b));
}

// Positions among students / among pupils, translated from and to the place in the list.
function split(people) {
  const students = [];
  const pupils = [];
  (Array.isArray(people) ? people : []).forEach((person, id) => {
    if (person) (person.role === 'student' ? students : pupils).push({ id: id, person: person });
  });
  return { students: students, pupils: pupils, S: students.map((e) => e.person), P: pupils.map((e) => e.person) };
}

function acrossPair(r, si, pi) {
  const s = r.students[si];
  const p = r.pupils[pi];
  if (!s || !p || !hasParentConsent(p.person)) return null;
  const slots = shared(s.person.availability, p.person.availability);
  const subjects = shared(s.person.subjects, p.person.subjects);
  if (!slots.length || !subjects.length) return null;
  return { studentIndex: si, pupilIndex: pi, studentRegion: s.person.region, pupilRegion: p.person.region,
    sharedSlots: slots, sharedSubjects: subjects };
}

// The accepted pairs that hold for this list, and what the emergency pass still suggests for everyone else.
// A local pair always comes first: a person who got one is not seated twice.
function seatAcross(people, pairs, accepted) {
  const r = split(people);
  const usedS = new Set(pairs.map((p) => p.studentIndex));
  const usedP = new Set(pairs.map((p) => p.pupilIndex));
  const seated = [];
  (Array.isArray(accepted) ? accepted : []).forEach((a) => {
    const si = r.students.findIndex((e) => e.id === a.student);
    const pi = r.pupils.findIndex((e) => e.id === a.pupil);
    const pair = usedS.has(si) || usedP.has(pi) ? null : acrossPair(r, si, pi);
    if (!pair) return;
    usedS.add(si);
    usedP.add(pi);
    seated.push(pair);
  });
  return { seated: seated, offers: matchAcrossRegions(r.S, r.P, pairs.concat(seated)) };
}

// One hour away, same region: the closest person who would really sit with this one after the move.
function nearestShift(people, id, waiting) {
  const me = people[id];
  let best = null;
  waiting.forEach((u) => {
    const other = people[u.id];
    if (other.role === me.role || other.region !== me.region || !shared(me.subjects, other.subjects).length) return;
    if (!hasParentConsent(me.role === 'pupil' ? me : other)) return;
    me.availability.map(normalizeSlot).forEach((from) => {
      other.availability.map(normalizeSlot).forEach((to) => {
        if (from.slice(0, 3) !== to.slice(0, 3) || Math.abs(slotKey(from) - slotKey(to)) !== 1) return;
        if (!best || slotKey(to) < slotKey(best.to)) best = { id: u.id, from: from, to: to };
      });
    });
  });
  return best;
}

// { pairs, wait }: a pair is { a, b } (list positions of the student and the pupil), its shared subjects and
// hours, its region or two, and n, its place in matchPairs() - the number the lessons log goes by. Someone
// waiting has the engine's reason, and the ways out that exist: near (an hour to move), far (an offer from
// another region), needs (a pupil who fits and waits only for a parent's consent).
function seating(people, accepted) {
  const list = Array.isArray(people) ? people : [];
  const r = split(list);
  const local = matchPairs(r.S, r.P);
  const across = seatAcross(list, local, accepted);
  const desk = (c, n) => ({ a: r.students[c.studentIndex].id, b: r.pupils[c.pupilIndex].id, n: n,
    subjects: c.sharedSubjects, slots: byTime(c.sharedSlots),
    regions: c.region ? [c.region] : [c.studentRegion, c.pupilRegion] });
  const pairs = local.map((c, n) => desk(c, n)).concat(across.seated.map((c) => desk(c, -1))).sort((x, y) => x.b - y.b);
  const used = new Set(pairs.flatMap((d) => [d.a, d.b]));
  const left = explainUnmatched(r.S, r.P, local);
  const wait = left.pupils.map((u) => ({ id: r.pupils[u.index].id, why: u.reason }))
    .concat(left.students.map((u) => ({ id: r.students[u.index].id, why: u.reason })))
    .filter((u) => !used.has(u.id));
  wait.forEach((u) => {
    const me = list[u.id];
    const offer = across.offers.find((o) => r[me.role === 'student' ? 'students' : 'pupils'][o[me.role + 'Index']].id === u.id);
    if (offer) u.far = me.role === 'student' ? r.pupils[offer.pupilIndex].id : r.students[offer.studentIndex].id;
    if (u.why === 'NO_SHARED_HOUR') u.near = nearestShift(list, u.id, wait);
    if (me.role === 'student') {
      const noConsent = r.pupils.filter((p) => p.person.region === me.region && !hasParentConsent(p.person));
      u.gated = noConsent.length > 0;
      const fits = noConsent.find((p) => shared(p.person.availability, me.availability).length && shared(p.person.subjects, me.subjects).length);
      if (fits) u.needs = fits.id;
    }
  });
  return { pairs: pairs, wait: wait };
}

// Add an accepted pair; a person sits at one desk, so an older pair with either of them goes.
function accept(accepted, student, pupil) {
  return dropPair(accepted, student, pupil).concat([{ student: student, pupil: pupil }]);
}
function dropPair(accepted, student, pupil) {
  return accepted.filter((a) => a.student !== student && a.pupil !== pupil);
}
// Someone left the list: their pair goes, and everyone after them moves up a place, as the list does.
function dropPerson(accepted, id) {
  const up = (n) => (n > id ? n - 1 : n);
  return accepted.filter((a) => a.student !== id && a.pupil !== id)
    .map((a) => ({ student: up(a.student), pupil: up(a.pupil) }));
}

module.exports = { byTime, split, seatAcross, seating, accept, dropPair, dropPerson };
