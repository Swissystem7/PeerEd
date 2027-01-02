'use strict';
// The AI lesson pages: every lesson of the plan has a complete kit, a child's page asks for nothing and leads
// only to other pages for children, and the pages open and close over the app by their address.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ALL_LESSONS, TRACKS } = require('../src/lib/curriculum.js');
const { KITS, parseHash, listHtml, teachHtml, kidHtml } = require('../src/lib/ai-lessons.js');
const { SOURCES, TOOL_RULES, BEFORE_FIRST } = require('../src/lib/ai-sources.js');
const { findPersonalData, findProfanity } = require('../src/lib/validator.js');
const { openClass } = require('../test-support/class-dom.js');

const strings = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);

test('every lesson has a full kit for the student and for the child', () => {
  assert.deepEqual(Object.keys(KITS).sort(), ALL_LESSONS.map((l) => l.id).sort());
  for (const l of ALL_LESSONS) {
    const k = KITS[l.id];
    assert.ok(k.idea && k.easier && k.harder, l.id);
    assert.ok(k.cards.length >= 4, l.id + ' cards');
    assert.equal(k.say.length, 3, l.id + ' say');
    assert.ok(k.ask.length >= 2 && k.slips.length >= 2, l.id);
    assert.equal(k.wrap.length, l.wrapUpHe.length, l.id + ': every closing question has its answer');
    assert.ok(k.kid.steps.length >= 3 && k.kid.think.endsWith('?'), l.id + ' kid');
    assert.equal(k.kid.quiz.length, 3, l.id);
    for (const [q, options, right, why] of k.kid.quiz) {
      assert.ok(q && why && options.length === 3 && new Set(options).size === 3, l.id + ': ' + q);
      assert.ok(Number.isInteger(right) && right >= 0 && right < 3, l.id + ': ' + q);
    }
  }
});

test('the right answer is not always in the same place', () => {
  const at = [0, 0, 0];
  Object.values(KITS).forEach((k) => k.kid.quiz.forEach((q) => { at[q[2]] += 1; }));
  assert.ok(Math.min(...at) >= 30, at.join());
});

test('the text of the kits passes the same gate as everything else: no personal detail, no bad word', () => {
  for (const [id, k] of Object.entries(KITS)) {
    for (const s of strings(k)) {
      assert.deepEqual(findPersonalData(s), [], id + ': ' + s);
      assert.deepEqual(findProfanity(s), [], id + ': ' + s);
      assert.ok(!/[<>\u2014\u2013]/.test(s), id + ': ' + s);
    }
  }
});

test('the numbers of the exercises are right', () => {
  const mean = (w) => [[2, 10], [3, 15], [4, 20]].reduce((n, [x, y]) => n + Math.abs(w * x - y), 0) / 3;
  assert.deepEqual([2, 3, 4, 5, 6].map(mean), [9, 6, 3, 0, 3], 'ice cream: 2 and 6 are what a step of 4 jumps between');
  assert.deepEqual([40 / 50, Math.round((40 / 60) * 100), (40 + 930) / 1000], [0.8, 67, 0.97], 'spam filter');
  assert.equal(40 + 20 + 10 + 930, 1000);
  assert.deepEqual([(80 + 10) / 200, (25 + 5) / 100, 80 / 100, 25 / 50], [0.45, 0.3, 0.8, 0.5], 'scholarships');
  assert.equal((5 + 24) / 200, 0.145, 'speech recognition');
  const words = 'הכלב רץ לגינה. הכלב רץ הביתה. הכלב ישן בגינה. החתול רץ הביתה. החתול ישן.'.split('.').map((s) => s.trim().split(' '));
  const after = (w) => words.flatMap((s) => s.flatMap((x, i) => (x === w && s[i + 1] ? [s[i + 1]] : []))).sort().join();
  assert.equal(after('הכלב'), 'ישן,רץ,רץ'); assert.equal(after('רץ'), 'הביתה,הביתה,לגינה'); assert.equal(after('החתול'), 'ישן,רץ');
  const rows = ['יצכ', 'יצכ', 'ידת', 'אצש', 'אצכ', 'אדכ', 'אדכ', 'ידכ'];
  assert.equal(rows.filter((r) => rows.filter((x) => x === r).length === 1).length, 4, 'rows that are one of a kind');
});

test('addresses: a list, a page to teach from, a page for a child, and nothing else', () => {
  assert.deepEqual(parseHash('#ai'), { page: 'list', track: 'elementary' });
  assert.deepEqual(parseHash('#ai-high'), { page: 'list', track: 'high' });
  assert.deepEqual(parseHash('#kid-middle-what-is-ai'), { page: 'kid', id: 'middle-what-is-ai', track: 'middle' });
  for (const h of ['', '#class', '#ai-college', '#kid-nope', '#teach-', '#teach-__proto__', '#kid-constructor']) assert.equal(parseHash(h), null, h);
});

test('a child sees no answers in advance, no address outside, and no field to fill', () => {
  for (const l of ALL_LESSONS) {
    const html = kidHtml(l.id);
    assert.ok(!/<(input|textarea|select|form)\b/.test(html), l.id);
    assert.deepEqual([...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]).filter((h) => !/^#kid-/.test(h)), [], l.id);
    KITS[l.id].kid.quiz.forEach((q) => assert.ok(!html.includes(q[3]), l.id + ': ' + q[3]));
  }
});

test('the page to teach from has the script, the answers and the outline that was there before', () => {
  for (const l of ALL_LESSONS) {
    const text = teachHtml(l.id).replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    for (const s of [...KITS[l.id].say, ...KITS[l.id].wrap, ...KITS[l.id].cards, ...l.goalsHe, ...l.wrapUpHe, ...l.materialsHe]) assert.ok(text.includes(s), l.id + ': ' + s);
  }
  for (const t of TRACKS) assert.equal([...listHtml(t, 'he').matchAll(/href="#teach-/g)].length, 12);
  assert.match(listHtml('high', 'ru'), /Нейрон на листе бумаги/);
});

test('every source has its address in the docs, and every track says what a school allows', () => {
  const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'ai-lessons', 'SOURCES.md'), 'utf8');
  for (const s of SOURCES) { assert.ok(s.title && s.forWhat); assert.ok(doc.includes('[' + s.title + '](https://'), s.title); }
  assert.deepEqual(Object.keys(TOOL_RULES), TRACKS);
  assert.ok(BEFORE_FIRST.length >= 5);
});

test('in the app: the card opens the list, a lesson, the child page and a quiz, and the way back closes it', () => {
  const $ = openClass({ calm: true });
  const on = () => $.doc.body.classList.contains('ai-on');
  assert.equal(on(), false); assert.equal($('aiPage').hidden, true);
  $.go('ai-middle');
  assert.equal(on(), true); assert.equal($('aiPage').hidden, false);
  $.go('teach-middle-what-is-ai');
  assert.match($('aiBody').textContent, /מה שואלים, ומה התשובה/);
  assert.equal($('aiHome').getAttribute('href'), '#ai-middle');
  $.go('kid-middle-what-is-ai');
  assert.equal($('aiHome').hidden, true, 'a child is not led to the screens of the coordinator');
  const quiz = KITS['middle-what-is-ai'].kid.quiz;
  const wrong = (quiz[0][2] + 1) % 3;
  $.press('[data-q="0"][data-o="' + wrong + '"]');
  assert.match($.all('.ai-back')[0].textContent, /נסו תשובה אחרת/);
  $.press('[data-q="0"][data-o="' + quiz[0][2] + '"]');
  assert.ok($.all('.ai-back')[0].textContent.startsWith('נכון!'));
  $.go('class');
  assert.equal(on(), false); assert.equal($('aiPage').hidden, true);
});

test('today\'s lesson leads to its own full page, in every track', () => {
  const $ = openClass({ calm: true });
  assert.equal($('todayKit').href || $('todayKit').getAttribute('href'), '#teach-elementary-what-is-ai');
  $('todayTrack').value = 'high'; $('todayIndex').value = '4'; $('todayTrack').fire('change');
  assert.equal($('todayKit').href || $('todayKit').getAttribute('href'), '#teach-high-neural-net');
});

test('back from a lesson page, the class map is measured only after it is on the screen again', () => {
  const $ = openClass({ calm: true });
  const floor = $('klFloor');
  const wide = floor.clientWidth;
  assert.ok(wide > 0);
  let measuredHidden = null;
  Object.defineProperty(floor, 'clientWidth', { configurable: true, get() { measuredHidden = $.doc.body.classList.contains('ai-on'); return measuredHidden ? 0 : wide; } });
  for (const from of ['teach-middle-what-is-ai', 'kid-high-bias-audit', 'ai-elementary']) {
    $.go(from);
    measuredHidden = null;
    $.go('class');
    assert.equal(measuredHidden, false, from);
  }
});
