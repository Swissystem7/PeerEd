'use strict';
// P1 pair challenge: both members of a matched pair answer the same mini-challenge and see the results
// side by side. The module is pure and the screen is replayed in the fake DOM against the real app.html.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pc = require('../src/lib/pair-challenge.js');
const { SUBJECTS } = require('../src/lib/profile.js');
const { openApp, addPerson, text } = require('../test-support/fake-dom.js');

const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'app-shell.html'), 'utf8');

test('every subject a pair can share has a three-question challenge with a valid answer', () => {
  for (const s of SUBJECTS) {
    const ch = pc.challengeFor(s);
    assert.ok(ch, s);
    assert.equal(ch.questions.length, 3, s);
    for (const q of ch.questions) {
      assert.ok(q.prompt.trim().length > 5);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4, 'options are distinct: ' + q.prompt);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    }
  }
  assert.equal(pc.challengeFor('ASTROLOGY'), null);
});

test('challengeFor returns a copy: changing it does not change the bank', () => {
  const ch = pc.challengeFor('MATH');
  ch.questions[0].options[0] = 'X';
  assert.notEqual(pc.challengeFor('MATH').questions[0].options[0], 'X');
});

test('score counts right answers and treats blank or junk as not answered', () => {
  const ch = pc.challengeFor('MATH');
  assert.deepEqual(pc.score(ch, [1, '1', 2]), { correct: 3, total: 3, perQuestion: [true, true, true] });
  assert.deepEqual(pc.score(ch, ['', null, 'x']).perQuestion, [false, false, false]);
  assert.equal(pc.score(ch, undefined).correct, 0);
  assert.equal(pc.score(ch, ['0', '1']).correct, 1);
});

test('compare puts the two sides next to each other and names what to go over together', () => {
  const ch = pc.challengeFor('CS');
  const res = pc.compare(ch, ['1', '2', '1'], ['1', '0', '']);
  assert.deepEqual(res.rows.map((r) => [r.n, r.student, r.pupil]), [[1, true, true], [2, true, false], [3, true, false]]);
  assert.equal(res.rows[1].answer, '101');
  assert.equal(res.both, 1);
  assert.deepEqual(res.together, [2, 3]);
  assert.equal(res.summaryHe, 'סטודנט: 3 מתוך 3 · תלמיד: 1 מתוך 3. שניכם צדקתם בשאלה אחת. כדאי לעבור יחד על שאלות 2, 3.');
  const all = pc.compare(ch, [1, 2, 1], [1, 2, 1]);
  assert.match(all.summaryHe, /שניכם צדקתם ב-3 שאלות\. כל הכבוד/);
  assert.match(pc.compare(ch, [], []).summaryHe, /אין שאלה ששניכם ענו עליה נכון\. כדאי לעבור יחד על שאלות 1, 2, 3\./);
  assert.throws(() => pc.compare(null, [], []), /challengeFor/);
});

test('no personal detail: the module knows only the two roles', () => {
  assert.deepEqual(pc.SIDES, ['student', 'pupil']);
  assert.equal(/name|email|phone/i.test(JSON.stringify(pc.compare(pc.challengeFor('MATH'), [], []))), false);
});

test('shell: the card has labelled controls, a status line and a live result region', () => {
  for (const id of ['pairChallengeCard', 'pairChallengePair', 'pairChallengeSubject', 'pairChallengeStart',
    'pairChallengeCompare', 'pairChallengeQuestions', 'pairChallengeResult', 'pairChallengeStatus']) {
    assert.ok(shell.includes('id="' + id + '"'), id);
  }
  assert.ok(shell.includes('<label for="pairChallengePair">'));
  assert.ok(shell.includes('<label for="pairChallengeSubject">'));
  assert.match(shell, /id="pairChallengeResult" aria-live="polite"/);
  assert.match(shell, /id="pairChallengeStatus" role="status"/);
});

test('screen: a pair takes the challenge and sees both results side by side, nothing is stored or logged', () => {
  const $ = openApp();
  addPerson($, 'student', 'CENTER', ['MATH', 'CS'], ['SUN_16']);
  addPerson($, 'pupil', 'CENTER', ['MATH'], ['SUN_16']);
  $('nav-sessions').fire('click');
  assert.match($('pairChallengePair').innerHTML, /זוג 1 · סטודנט מלמד #\d+ עם תלמיד #\d+/);
  assert.match($('pairChallengeSubject').innerHTML, /value="MATH">מתמטיקה/);
  assert.equal($('pairChallengeSubject').innerHTML.includes('CS'), false, 'only subjects the pair shares');
  $('pairChallengeSubject').value = 'MATH';
  $('pairChallengeStart').fire('click');
  assert.equal($('pairChallengeCompare').hidden, false);
  const qs = $('pairChallengeQuestions').innerHTML;
  assert.equal((qs.match(/<fieldset/g) || []).length, 3);
  assert.ok(qs.includes('<label for="pc-student-0">סטודנט מלמד</label><select id="pc-student-0">'));
  assert.ok(qs.includes('<label for="pc-pupil-2">תלמיד</label><select id="pc-pupil-2">'));
  ['1', '1', '2'].forEach((v, i) => { $('pc-student-' + i).value = v; });
  ['1', '0', '2'].forEach((v, i) => { $('pc-pupil-' + i).value = v; });
  const logBefore = JSON.stringify($.store);
  $('pairChallengeCompare').fire('click');
  const result = $('pairChallengeResult').innerHTML;
  assert.ok(result.includes('<caption>תוצאות זו לצד זו</caption>'));
  assert.ok(result.includes('<th scope="col">סטודנט מלמד</th><th scope="col">תלמיד</th>'));
  assert.ok(result.includes('<td>3/3</td><td>2/3</td>'));
  assert.equal($('pairChallengeStatus').textContent, 'סטודנט: 3 מתוך 3 · תלמיד: 2 מתוך 3. שניכם צדקתם ב-2 שאלות. כדאי לעבור יחד על שאלה 2.');
  assert.equal(JSON.stringify($.store), logBefore, 'the challenge writes nothing');
  assert.match(text($('sessionList').innerHTML), /היומן ריק/);
});

test('screen: with no pair the start button is off and says why', () => {
  const $ = openApp();
  $('nav-sessions').fire('click');
  assert.equal($('pairChallengeStart').disabled, true);
  $('pairChallengeStart').fire('click');
  assert.match($('pairChallengeStatus').textContent, /אין זוג/);
  assert.equal($('pairChallengeCompare').hidden, true);
});
