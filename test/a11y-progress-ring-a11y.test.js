'use strict';
// The lesson progress ring is an SVG with role="img". Its accessible name must carry the current
// count; a fixed "progress ring" name tells a screen-reader user nothing (WCAG 1.1.1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openApp } = require('../test-support/fake-dom.js');

const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'app-shell.html'), 'utf8');

test('progress ring markup: role="img" with an id and a Hebrew name that states the count', () => {
  const tag = shell.match(/<svg\b[^>]*\bid="ringImg"[^>]*>/);
  assert.ok(tag, 'ring svg must have id="ringImg"');
  assert.match(tag[0], /role="img"/);
  assert.match(tag[0], /aria-label="טבעת התקדמות שיעורים: 0 מתוך 12 הועברו"/);
});

test('progress ring name follows the delivered count, in Hebrew, with no personal data', () => {
  const $ = openApp();
  $('goToday').fire('click');
  assert.equal($('ringImg').getAttribute('aria-label'), 'טבעת התקדמות שיעורים: 0 מתוך 12 הועברו');

  $('todayDelivered').checked = true;
  $('todayDelivered').fire('change');
  const label = $('ringImg').getAttribute('aria-label');
  assert.equal(label, 'טבעת התקדמות שיעורים: 1 מתוך 12 הועברו');
  assert.equal($('ringText').textContent, '1/12 הועברו', 'visible text and accessible name agree');
  assert.equal(/[A-Za-z@]/.test(label), false);

  $('todayDelivered').checked = false;
  $('todayDelivered').fire('change');
  assert.equal($('ringImg').getAttribute('aria-label'), 'טבעת התקדמות שיעורים: 0 מתוך 12 הועברו');
});
