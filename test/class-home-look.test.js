'use strict';
// The class map's stylesheet: nothing in it reaches the screens behind the map or the network, and its
// text can be read. scripts/contrast.js does the arithmetic; the colours are read from the file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { contrast } = require('../scripts/contrast.js');

const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'class-home.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const colour = (name) => new RegExp(`--${name}:(#[0-9a-f]+)`).exec(css)[1];

test('every rule is scoped to the map or to the shell around the other screens', () => {
  const rules = css.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]*\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const s of selectors.trim().split(/,(?![^(]*\))/)) {
      assert.match(s.trim(), /^(\.kl[ {.:]|\.kl$|:lang\(ru\) \.kl |body\.kl-on|#tools|#toolTabs|#klass)/, s);
    }
  }
  assert.doesNotMatch(css, /url\(|@import|https?:/);
});

test('text on the map meets WCAG AA', () => {
  const [ink, board, floor, floor2, st, pu, paper, mute] = ['ink', 'board', 'floor', 'floor2', 'st', 'pu', 'paper', 'mute'].map(colour);
  for (const [what, fg, bg] of [
    ['the board', '#f6fbe9', board], ['the board, yellow', '#ffd23f', board], ['a desk', ink, paper], ['a desk, second line', mute, paper],
    ['a day', ink, floor], ['a chosen day', '#fff', ink], ['the main button', '#fff', pu], ['the student', st, paper], ['the pupil', pu, paper],
    ['the free desk', pu, '#fff3c9'], ['a desk of another day', '#6a5926', '#fbe7ae'], ['a heading on the floor', ink, floor2],
    ['a right answer', '#fff', '#1b7a50'], ['the next step', ink, '#e3f1df'], ['a missed answer', pu, '#fde7ed'], ['the notice', '#7d0f32', '#fde7ed'],
    ['the foot', '#e9f2dd', ink], ['the foot, second line', '#bcd0bd', ink]
  ]) {
    assert.ok(css.includes(fg) && css.includes(bg), what + ': the colours are the ones in the file');
    assert.ok(contrast(fg, bg) >= 4.5, what + ' ' + contrast(fg, bg).toFixed(2));
  }
});
