'use strict';
// P1 next step: after a lesson is logged, one short prompt says what to do next for the pair. The module is
// pure; the screen is replayed in the fake DOM against the real app.html.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ns = require('../src/lib/next-step.js');
const session = require('../src/lib/session.js');
const { openApp, addPerson } = require('../test-support/fake-dom.js');

const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'app-shell.html'), 'utf8');

test('the outcomes are the ones a lesson can be logged with', () => {
  assert.deepEqual([...ns.OUTCOMES], [...session.OUTCOMES]);
});

test('a missed or cut-short lesson asks for a make-up on the sessions screen', () => {
  assert.deepEqual(ns.nextStep({ outcome: 'missed', heldCount: 4 }).screen, 'sessions');
  assert.match(ns.nextStep({ outcome: 'missed' }).textHe, /^השיעור לא התקיים\. הצעד הבא: לקבוע לזוג מועד חלופי/);
  assert.match(ns.nextStep({ outcome: 'cut_short', heldCount: 2 }).textHe, /נקטע באמצע\. הצעד הבא: להשלים את אותה יחידה/);
});

test('held lessons: a second lesson after the first, a new unit every third, otherwise the next lesson', () => {
  assert.match(ns.nextStep({ outcome: 'held', heldCount: 1 }).textHe, /השיעור הראשון של הזוג התקיים!/);
  assert.match(ns.nextStep({ outcome: 'held', heldCount: 0 }).textHe, /הראשון/, 'no attendance yet reads as the first');
  const third = ns.nextStep({ outcome: 'held', heldCount: 3 });
  assert.equal(third.screen, 'units');
  assert.equal(third.textHe, '3 שיעורים התקיימו לזוג. הצעד הבא: לבחור יחידה מאושרת חדשה במסך "יחידות".');
  assert.equal(ns.nextStep({ outcome: 'held', heldCount: 6 }).screen, 'units');
  assert.deepEqual(ns.nextStep({ outcome: 'held', heldCount: 2 }),
    { screen: 'sessions', textHe: 'השיעור התקיים (2 עד עכשיו). הצעד הבא: לקבוע את השיעור הבא באותה שעה משותפת.' });
  assert.equal(ns.nextStep({ outcome: 'held', heldCount: -5 }).textHe, ns.nextStep({ outcome: 'held', heldCount: 0 }).textHe);
});

test('every answer names a known screen and the prompt is Hebrew only', () => {
  for (const outcome of ns.OUTCOMES) {
    for (const heldCount of [0, 1, 2, 3, 4, 9]) {
      const step = ns.nextStep({ outcome, heldCount });
      assert.ok(ns.SCREENS.includes(step.screen));
      assert.doesNotMatch(step.textHe, /[A-Za-z]/);
    }
  }
  assert.throws(() => ns.nextStep({ outcome: 'great' }), /invalid outcome/);
  assert.throws(() => ns.nextStep(), /invalid outcome/);
});

test('heldCountFor counts only held lessons of that pair', () => {
  const entries = [
    { pairIndex: 0, status: 'held' }, { pairIndex: 0, status: 'missed' }, { pairIndex: 1, status: 'held' },
    { pairIndex: 0, status: 'held' }, null
  ];
  assert.equal(ns.heldCountFor(entries, 0), 2);
  assert.equal(ns.heldCountFor(entries, 1), 1);
  assert.equal(ns.heldCountFor(entries, 2), 0);
  assert.equal(ns.heldCountFor(undefined, 0), 0);
});

test('shell: the prompt is a hidden live region under the log form with a keyboard button', () => {
  assert.match(shell, /<section id="sessionNextStep" class="next-step" aria-live="polite" aria-label="הצעד הבא" hidden>/);
  assert.ok(shell.includes('<button type="button" class="ghost" id="sessionNextStepGo" hidden>למסך היחידות</button>'));
});

function logOne($, outcome) {
  $('sessionSlot').value = 'SUN_16';
  $('sessionSubject').value = 'MATH';
  $('sessionUnit').value = $.unitId;
  $('sessionOutcome').value = outcome;
  $('logSession').fire('click');
  assert.ok(!$('sessionStatus').className.includes('bad'), $('sessionStatus').textContent);
}

function setUp(store) {
  const $ = openApp(store ? { store } : undefined);
  if (!store) {
    addPerson($, 'student', 'CENTER', ['MATH'], ['SUN_16']);
    addPerson($, 'pupil', 'CENTER', ['MATH'], ['SUN_16']);
    $('unitTitle').value = 'שברים';
    $('unitSubject').value = 'MATH';
    $('unitDuration').value = '20';
    $('unitBody').value = 'תרגילים על שברים פשוטים';
    $('submitUnit').fire('click');
    const id = $('unitStatus').textContent.match(/מזהה: (\S+)/)[1];
    $('pendingList').fire('click', { target: { getAttribute: () => id } });
  }
  $.unitId = JSON.parse($.store.peered_app_v1 || '{}').queue
    ? Object.keys(JSON.parse($.store.peered_app_v1).queue.entries || {})[0] : undefined;
  $('nav-sessions').fire('click');
  $('sessionPair').value = '0';
  return $;
}

// The stored document with `past` earlier held lessons of pair 0 (attendance keeps one row per pair per day).
function withPastLessons($, past) {
  const doc = JSON.parse($.store.peered_app_v1);
  doc.attendance = past.map((date) => ({ pairIndex: 0, date, status: 'held', durationHours: 1, aiTopic: null }));
  return { peered_app_v1: JSON.stringify(doc) };
}

test('screen: after each logged lesson the next step follows the outcome and the pair count', () => {
  const $ = setUp();
  assert.ok($.unitId, 'an approved unit is stored');
  assert.equal($('sessionNextStep').hidden, true, 'nothing before a lesson is logged');
  logOne($, 'held');
  assert.equal($('sessionNextStep').hidden, false);
  assert.match($('sessionNextStepText').textContent, /השיעור הראשון של הזוג התקיים/);
  assert.equal($('sessionNextStepGo').hidden, true);
  logOne($, 'missed');
  assert.match($('sessionNextStepText').textContent, /מועד חלופי/);
  logOne($, 'cut_short');
  assert.match($('sessionNextStepText').textContent, /להשלים את אותה יחידה/);

  const second = setUp(withPastLessons($, ['2026-12-01']));
  logOne(second, 'held');
  assert.match(second('sessionNextStepText').textContent, /\(2 עד עכשיו\)/);

  const third = setUp(withPastLessons($, ['2026-12-01', '2026-12-08']));
  logOne(third, 'held');
  assert.match(third('sessionNextStepText').textContent, /^3 שיעורים התקיימו לזוג/);
  assert.equal(third('sessionNextStepGo').hidden, false);
  const before = third('nav-units').clicked;
  third('sessionNextStepGo').fire('click');
  assert.equal(third('nav-units').clicked, before + 1, 'the button opens the units tab');
});

test('screen: a refused lesson shows no next step', () => {
  const $ = openApp();
  $('nav-sessions').fire('click');
  $('logSession').fire('click');
  assert.ok($('sessionStatus').className.includes('bad'));
  assert.equal($('sessionNextStep').hidden, true);
});
