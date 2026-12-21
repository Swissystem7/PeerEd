'use strict';
// PeerEd - the next step after a lesson is logged. Given how the lesson ended and how many lessons this pair
// has held so far (attendance), it answers one short Hebrew prompt and which screen to open for it. Pure:
// no DOM, no clock, no storage, and nothing about who the pair is.

const OUTCOMES = Object.freeze(['held', 'missed', 'cut_short']);
const SCREENS = Object.freeze(['sessions', 'units']);

function nextStep(input) {
  const o = input || {};
  if (OUTCOMES.indexOf(o.outcome) === -1) throw new Error('invalid outcome: expected one of ' + OUTCOMES.join(', '));
  const held = Number.isInteger(o.heldCount) && o.heldCount > 0 ? o.heldCount : 0;
  if (o.outcome === 'missed') {
    return { screen: 'sessions', textHe: 'השיעור לא התקיים. הצעד הבא: לקבוע לזוג מועד חלופי באחת השעות המשותפות ולרשום אותו כאן.' };
  }
  if (o.outcome === 'cut_short') {
    return { screen: 'sessions', textHe: 'השיעור נקטע באמצע. הצעד הבא: להשלים את אותה יחידה בשיעור הבא של הזוג.' };
  }
  if (held <= 1) {
    return { screen: 'sessions', textHe: 'השיעור הראשון של הזוג התקיים! הצעד הבא: לקבוע שיעור שני עוד השבוע כדי לבנות רצף.' };
  }
  if (held % 3 === 0) {
    return { screen: 'units', textHe: held + ' שיעורים התקיימו לזוג. הצעד הבא: לבחור יחידה מאושרת חדשה במסך "יחידות".' };
  }
  return { screen: 'sessions', textHe: 'השיעור התקיים (' + held + ' עד עכשיו). הצעד הבא: לקבוע את השיעור הבא באותה שעה משותפת.' };
}

// How many lessons a pair held, from the attendance entries (pairIndex + status) the sessions screen keeps.
function heldCountFor(entries, pairIndex) {
  return (Array.isArray(entries) ? entries : []).filter(function (e) {
    return e && e.pairIndex === pairIndex && e.status === 'held';
  }).length;
}

module.exports = { OUTCOMES, SCREENS, nextStep, heldCountFor };
