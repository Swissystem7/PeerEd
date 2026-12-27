'use strict';
// The opening screen, pressed the way a coordinator presses it, on the real app.html: what is seen, what is
// kept, and that a pair made here is the pair on every other screen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openClass } = require('../test-support/class-dom.js');
const { serialize, emptyState } = require('../src/lib/store.js');
const { makeProfile } = require('../src/lib/profile.js');
const { makeUnit } = require('../src/lib/unit.js');
const approval = require('../src/lib/approval.js');
const { MORE } = require('../src/lib/class-home.js');

const person = (role, region, availability, subjects, parentConsent) =>
  makeProfile(Object.assign({ role, region, availability, subjects }, role === 'pupil' ? { parentConsent: parentConsent !== false } : {}));
const kept = (people, more) => ({ peered_app_v1: serialize(Object.assign({}, emptyState(), { people }, more)) });
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const visible = ($) => ['klView-class', 'klView-seat', 'klView-add', 'klView-more', 'tools'].filter((id) => !$(id).hidden && (id === 'tools' || !$('klMain').hidden));
const LONG = 20000;

test('with nobody saved the room holds an example group, called an example, and saves none of it', () => {
  const $ = openClass();
  assert.deepEqual(visible($), ['klView-class']);
  assert.equal($('klExample').hidden, false);
  assert.match(text($('klFoot')), /אף אחד כאן אינו אדם אמיתי/);
  assert.match(text($('klSub')), /^18 בחדר/, 'first everyone stands in the room');
  assert.equal($.all('.desk').length, 0);
  $.wait(1000);
  assert.equal($.all('.desk').length, 1, 'then the pairs sit down one after the other');
  $.wait(LONG);
  assert.equal(text($('klSub')), '6 זוגות יושבים ללמוד, 6 עוד מחכים');
  assert.equal($.all('.pp.sit').length, 12);
  assert.equal($.all('.pp.wait').length, 6);
  assert.deepEqual($.store, {});
});

test('a person who asked for less motion gets the seated room at once', () => {
  const $ = openClass({ calm: true });
  assert.equal($.all('.desk').length, 6);
});

test('every one of the example group who waits has a reason and a way out, and trying it saves nothing', () => {
  const $ = openClass({ calm: true });
  for (const el of $.all('.pp.wait')) {
    el.click();
    assert.equal($('klSheet').hidden, false);
    assert.ok(text($.one('#klSheet .rs')).length > 10);
    assert.ok($.all('#klSheet .go').length === 1);
    $.win.fire('keydown', { key: 'Escape' });
    assert.equal($('klSheet').hidden, true);
    assert.equal($.doc.activeElement, el, 'the focus is back on the person');
  }
  $.press('.pp[data-p="17"]');
  $.press('[data-k="far"]');
  assert.equal(text($('klSub')), '7 זוגות יושבים ללמוד, 4 עוד מחכים');
  assert.equal($.all('.desk.far').length, 1);
  $.press('.pp[data-p="13"]');
  $.press('[data-k="near"]');
  $.press('.pp[data-p="6"]');
  $.press('[data-k="consent"]');
  assert.match(text($('klSub')), /^8 זוגות/);
  assert.deepEqual($.store, {});
});

test('the first person added takes the place of the example, is saved, and has no field for a name', () => {
  const $ = openClass({ calm: true });
  $.go('add');
  assert.match(text($('klForm')), /יחליף את הקבוצה לדוגמה/);
  assert.equal($.all('#klForm input').length, 0, 'nothing to type in');
  $.press('#klForm [data-r="pupil"]');
  $.press('#klForm .go');
  assert.match(text($.one('.err')), /חסר מקצוע/);
  $.press('#klForm [data-s="MATH"]');
  $.press('#klForm .go');
  assert.match(text($.one('.err')), /חסרה שעה/);
  $.press('[data-d="MON"][data-k="afternoon"]');
  $.press('#klForm .go');
  assert.equal($.hash(), '#class');
  assert.equal($('klExample').hidden, true);
  assert.equal(text($('klSub')), 'עוד אין זוג, אחד עוד מחכה');
  $.wait(LONG);
  assert.match(text($('klSheet')), /תלמיד #1.*חסר אישור הורה/, 'consent was not ticked, so it is asked for');
  const saved = $.saved().people;
  assert.equal(saved.length, 1);
  assert.deepEqual(Object.keys(saved[0]).sort(), ['availability', 'parentConsent', 'region', 'retention', 'role', 'subjects']);
  assert.equal(saved[0].parentConsent, false);
});

test('a pair made on the map is on the match screen, in the lessons log form, in the schedule and in the report', () => {
  const $ = openClass({ calm: true, store: kept([person('pupil', 'CENTER', ['MON_16', 'MON_17'], ['MATH', 'CS'], false)]) });
  $.press('.pp[data-p="0"]');
  $.press('[data-k="consent"]');
  assert.equal($.saved().people[0].parentConsent, true);
  $.press('.desk.free');
  assert.equal($.hash(), '#add');
  assert.equal($.one('#klForm [data-r="student"]').getAttribute('aria-pressed'), 'true', 'the missing role is chosen already');
  $.press('#klForm [data-s="CS"]');
  $.press('#klForm .go');
  assert.equal(text($('klSub')), 'זוג אחד יושב ללמוד. לכולם יש זוג');
  $.go('match');
  assert.match(text($('pairs')), /זוג 1 · מרכז.*סטודנט מלמד #2 עם תלמיד #1/);
  $.go('go-runSchedule');
  $('runSchedule').click();
  assert.match(text($('scheduleOut')), /מפגשים בלוח: 1/);
  $.go('go-runReport');
  $('reportFrom').value = '2027-01-03';
  $('runReport').click();
  assert.match(text($('reportOut')), /מפגשים מתוכננים: 1/);
  $.go('sessions');
  assert.match(text($('sessionPair')), /סטודנט מלמד #2 עם תלמיד #1/);
});

test('a report made before the list changed is not kept: the next one counts the new pair', () => {
  const two = [person('student', 'CENTER', ['SUN_9'], ['MATH']), person('pupil', 'CENTER', ['SUN_9'], ['MATH'])];
  const $ = openClass({ calm: true, store: kept(two.concat(person('pupil', 'HAIFA', ['MON_9'], ['CS']))) });
  $.go('reports');
  $('reportFrom').value = '2027-01-03';
  $('runReport').click();
  assert.match(text($('reportOut')), /מפגשים מתוכננים: 1/);
  $.go('add');
  $.press('#klForm [data-g="HAIFA"]');
  $.press('#klForm [data-s="CS"]');
  $.press('[data-d="MON"][data-k="morning"]');
  $.press('#klForm .go');
  $.go('reports');
  assert.equal(text($('reportOut')), '', 'the old report is off the screen');
  $('runReport').click();
  assert.match(text($('reportOut')), /מפגשים מתוכננים: 2/);
});

test('an accepted pair from two regions is kept, shown on the match screen and its file, and can be undone', () => {
  const people = [person('student', 'NORTH', ['SUN_9'], ['MATH']), person('student', 'SOUTH', ['SUN_9'], ['MATH']),
    person('pupil', 'HAIFA', ['SUN_9'], ['MATH'])];
  const $ = openClass({ calm: true, store: kept(people) });
  $.press('.pp[data-p="2"]');
  assert.match(text($('klSheet')), /באזור אחר יש התאמה/);
  $.press('[data-k="far"]');
  assert.deepEqual($.saved().across, [{ student: 0, pupil: 2 }]);
  $.go('match');
  assert.match(text($('across')), /תלמיד #3 \(חיפה\) עם סטודנט מלמד #1 \(צפון\) שובץ במפת הכיתה/);
  assert.doesNotMatch(text($('unmatched')), /תלמיד #3/, 'the pupil is not listed as left out');
  assert.match(text($('summary')), /זוג אחד בין אזורים שובץ/);
  $('exportCsv').click();
  assert.match($.downloads.at(-1), /ששובצו במפת הכיתה/);
  $('exportMatchSummary').click();
  assert.match($.downloads.at(-1), /cross_region_pairs,,1/);

  const again = openClass({ calm: true, store: $.store });
  assert.equal(again.all('.desk.far').length, 1, 'it is there on the next visit');
  again.go('people');
  again('peopleList').fire('click', { target: again('delBtn-1') });
  assert.deepEqual(again.saved().across, [{ student: 0, pupil: 1 }], 'the places move with the list');
  again.go('seat-0');
  again.press('[data-un]');
  assert.equal(again.saved().across, undefined);
  assert.equal(again.all('.desk.far').length, 0);
});

test('an hour that is one away: the hour is added to the person and the two sit down', () => {
  const $ = openClass({ calm: true, store: kept([person('student', 'SOUTH', ['SUN_9'], ['MATH']), person('pupil', 'SOUTH', ['SUN_10'], ['MATH'])]) });
  $.press('.pp[data-p="1"]');
  assert.match(text($('klSheet')), /חסרה רק שעה אחת/);
  $.press('[data-k="near"]');
  assert.deepEqual($.saved().people[1].availability, ['SUN_10', 'SUN_9'], 'the hour they had stays');
  assert.equal($.all('.desk').length, 1);
});

function answer($, student, pupil) {
  $.press('.ans [data-o="' + student + '"]');
  assert.match(text($.one('.turn')), /תור התלמיד/);
  assert.doesNotMatch($('klStage').innerHTML, /class="(ok|no)"/, 'the first answer is not given away');
  $.press('.ans [data-o="' + pupil + '"]');
}

test('a desk: both answer, the result says what to work on, and the lesson goes on to the log form filled in', () => {
  const people = [person('student', 'CENTER', ['MON_16', 'SUN_9'], ['CS', 'MATH']), person('pupil', 'CENTER', ['MON_16', 'SUN_9'], ['CS', 'MATH'])];
  const unit = makeUnit({ title: 'שברים', subject: 'MATH', durationMinutes: 20, body: 'שלושה תרגילים על שברים פשוטים' });
  const queue = approval.approve(approval.submit(approval.emptyQueue(), unit), unit.id);
  const $ = openClass({ calm: true, store: kept(people, { queue }) });
  $.press('.desk');
  assert.equal($.hash(), '#seat-0');
  assert.match(text($('klSub')), /יום ראשון ב־9:00, מרכז/, 'the earliest shared hour of the week');
  $.press('#klPaper [data-s="MATH"]');
  assert.equal(text($('klTitle')), 'מתמטיקה');
  answer($, 1, 0);
  assert.match(text($('klPaper')), /על זה כדאי לדבר/);
  $.press('[data-n]');
  answer($, 1, 1);
  assert.match(text($('klPaper')), /שניכם צדקתם/);
  $.press('[data-n]');
  answer($, 2, 2);
  $.press('[data-n]');
  assert.equal($.all('.cmp li').length, 3);
  assert.equal($.all('.cmp em').length, 1, 'one question to go over together');
  $.press('[data-e="cut_short"]');
  assert.match(text($.one('.nx')), /^הצעד הבא: להשלים/);
  $.press('[data-log]');
  assert.deepEqual(visible($), ['tools']);
  assert.equal($('tab-sessions').hidden, false);
  assert.deepEqual(['sessionPair', 'sessionSlot', 'sessionSubject', 'sessionOutcome'].map((id) => $(id).value), ['0', 'SUN_9', 'MATH', 'cut_short']);
  assert.equal($.saved().log.entries.length, 0, 'nothing is logged until the coordinator says so');
  $('logSession').click();
  assert.equal($.saved().log.entries.length, 1);
});

test('held lessons already in the log count in the next step', () => {
  const people = [person('student', 'CENTER', ['MON_16'], ['MATH']), person('pupil', 'CENTER', ['MON_16'], ['MATH'])];
  const held = (date) => ({ pairIndex: 0, date, status: 'held' });
  const $ = openClass({ calm: true, hash: '#seat-0', store: kept(people, { attendance: [held('2026-12-01'), held('2026-12-08')] }) });
  for (let i = 0; i < 3; i += 1) { $.press('.ans [data-o="0"]'); $.press('.ans [data-o="0"]'); $.press('[data-n]'); }
  $.press('[data-e="held"]');
  assert.match(text($.one('.nx')), /יחידה מאושרת חדשה/, 'the third lesson');
});

test('the days show who sits when, weekend included', () => {
  const $ = openClass({ calm: true, store: kept([person('student', 'CENTER', ['FRI_10'], ['MATH']), person('pupil', 'CENTER', ['FRI_10'], ['MATH']),
    person('student', 'HAIFA', ['SUN_10'], ['CS']), person('pupil', 'HAIFA', ['SUN_10'], ['CS'])]) });
  $.press('#klWeek [data-d="FRI"]');
  assert.deepEqual($.all('.desk').map((d) => [d.getAttribute('data-day'), d.classList.contains('off')]), [['FRI', false], ['SUN', true]]);
  assert.equal($.one('#klWeek [data-d="FRI"]').getAttribute('aria-pressed'), 'true');
  $.press('#klWeek .re');
  assert.equal($.all('.desk.off').length, 0);
});

test('a room of seventy: everyone has a place inside the screen', () => {
  const people = Array.from({ length: 70 }, (_, i) => person(i % 3 ? 'pupil' : 'student', i % 2 ? 'CENTER' : 'NORTH', ['SUN_' + (8 + i % 9)], ['MATH']));
  for (const width of [360, 600, 1280]) {
    const $ = openClass({ calm: true, width, store: kept(people) });
    for (const el of $.all('.pp')) {
      const x = parseFloat(el.style.left);
      assert.ok(x > 20 && x < width - 20, width + ': ' + x);
    }
    assert.equal($.all('.pp.sit').length + $.all('.pp.wait').length, 70);
  }
});

test('the page "more" opens every screen at the right card, and the way back is there', () => {
  const $ = openClass({ calm: true });
  $.press('#klView-class button');
  $.go('more');
  const links = $.all('#klMore a').map((a) => a.getAttribute('href'));
  assert.equal(links.length, MORE.reduce((n, group) => n + group[1].length, 0));
  for (const href of links) {
    $.go('more');
    $.go(href);
    assert.deepEqual(visible($), ['tools'], href);
    assert.equal($('toolTabs').hidden, false);
    const el = $(href.slice(4));
    assert.ok(!el.path().some((up) => up.hidden), href + ' is on a hidden screen');
    assert.equal($.doc.inView, el.closest('.card') || el, href);
  }
  $.press('#nav-units');
  assert.equal($.hash(), '#units', 'the address follows a tab');
  $.go('contactNote');
  assert.deepEqual(visible($), ['tools'], 'a link inside a screen does not close it');
  $.go('class');
  assert.deepEqual(visible($), ['klView-class']);
  assert.equal($('toolTabs').hidden, true);
});

test('addresses: a screen can be opened straight from its own, and an unknown one is the class', () => {
  assert.equal(openClass({ hash: '#guide' })('tab-guide').hidden, false);
  assert.deepEqual(visible(openClass({ hash: '#seat-99' })), ['klView-class']);
  assert.deepEqual(visible(openClass({ hash: '#nothing' })), ['klView-class']);
  assert.deepEqual(visible(openClass({ hash: '#more' })), ['klView-more']);
});

test('the full form takes over what was chosen in the short one', () => {
  const $ = openClass({ calm: true, hash: '#add' });
  $.press('#klForm [data-r="pupil"]');
  $.press('#klForm [data-s="CHEMISTRY"]');
  $.press('#klForm [data-g="JERUSALEM"]');
  $.press('[data-d="WED"][data-k="noon"]');
  $('klOk').checked = true;
  $('klOk').fire('change');
  $.press('[data-full]');
  assert.deepEqual([$('role').value, $('region').value, $('consent').checked, $('consentRow').hidden], ['pupil', 'JERUSALEM', true, false]);
  $('addPerson').click();
  assert.deepEqual($.saved().people[0].availability, ['WED_13', 'WED_14']);
  assert.deepEqual($.saved().people[0].subjects, ['CHEMISTRY']);
  $.go('class');
  assert.equal($.all('.pp').length, 1, 'the map has the new list');
});

test('Arabic and Russian: the map changes with the language of the other screens, and Hebrew comes back', () => {
  const $ = openClass({ calm: true });
  $.press('[data-lang="ru"]');
  assert.equal($.doc.documentElement.dir, 'ltr');
  assert.equal(text($('klTitle')), 'Кто с кем учится');
  assert.equal(text($('klSub')), 'Пар за партами: 6, ждут: 6');
  $.press('.pp.wait');
  assert.doesNotMatch(text($('klSheet')), /[\u0590-\u05ff]/);
  $.go('people');
  assert.equal($('langSelect').value, 'ru');
  $('langSelect').value = 'ar';
  $('langSelect').fire('change');
  assert.deepEqual(visible($), ['tools']);
  $.go('add');
  assert.equal(text($('klTitle')), 'طالب جديد');
  assert.doesNotMatch(text($('klForm')), /[\u0590-\u05ff]{2}/, 'only the letter drawn on the book');
  $.press('[data-lang="he"]');
  assert.equal(text($('klTitle')), 'סטודנט חדש');
  assert.equal(text($('klLangs')), 'עבריתالعربيةРусский', 'each language keeps its own name');
});

test('a saved list that was refused, and a save the browser refuses, are said on the opening screen', () => {
  const $ = openClass({ calm: true, store: { peered_app_v1: '{"schema":"peered/1","people":[],"teacher":"x"}' } });
  assert.equal($('klNote').hidden, false);
  assert.match(text($('klNoteText')), /הנתונים השמורים נדחו/);
  const full = openClass({ calm: true, saveFails: true, store: kept([person('pupil', 'CENTER', ['MON_16'], ['MATH'], false)]) });
  assert.equal(full('klNote').hidden, true);
  full.press('.pp');
  full.press('[data-k="consent"]');
  assert.equal(full('klNote').hidden, false);
  assert.match(text(full('klNoteText')), /נשמר בזיכרון בלבד/);
});

test('wiping the device brings the example back', () => {
  const $ = openClass({ calm: true, store: kept([person('student', 'CENTER', ['MON_16'], ['MATH'])]) });
  assert.equal($('klExample').hidden, true);
  $.go('go-wipeBtn');
  $('wipeBtn').click();
  $('wipeBtn').click();
  $.go('class');
  assert.equal($('klExample').hidden, false);
  assert.deepEqual($.store, {});
});

test('the typefaces come from the file itself', () => {
  const $ = openClass();
  assert.deepEqual($.fonts.map((f) => f.family), ['Assistant', 'Assistant', 'Suez One', 'Suez One']);
  for (const f of $.fonts) assert.equal(Buffer.from(f.bytes.slice(0, 4)).toString('latin1'), 'wOF2');
});

test('a resized window is drawn again for its width', () => {
  const $ = openClass({ calm: true });
  const before = $.one('.desk').style.width;
  $.doc.width = 1280;
  $.win.fire('resize');
  assert.notEqual($.one('.desk').style.width, before);
  $.win.fire('resize');
});
