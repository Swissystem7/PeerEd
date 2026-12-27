'use strict';
// The cards at the top of the people screen lead somewhere: «הוסף משתתף» and «השיעור של היום» used to leave
// the coordinator at the same place, because the screen was scrolled back up or an unfocusable card got focus.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openApp } = require('../test-support/fake-dom.js');

for (const [button, field] of [['goAdd', 'role'], ['goToday', 'todayTrack']]) {
  test(`${button} shows the card of #${field} and focuses the field`, () => {
    const $ = openApp();
    const seen = [];
    $(field).closest = () => ({ scrollIntoView: () => seen.push('scrolled') });
    $(field).focus = (options) => seen.push(options.preventScroll ? 'focused in place' : 'focused');
    $(button).fire('click');
    assert.deepEqual(seen, ['scrolled', 'focused in place']);
  });
}
