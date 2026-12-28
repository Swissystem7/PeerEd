'use strict';
// PeerEd - the AI lesson pages. Every lesson of curriculum.js has two pages made of its outline and its kit
// (ai-kits-*.js): one for the student who teaches and one for the child. The pages have addresses of their own:
//   #ai, #ai-middle        the list of one track
//   #teach-<lesson id>     what to say, what to ask, the answers, common mistakes
//   #kid-<lesson id>       a short text, something to do, three questions. Nothing else of the app is on it,
//                          so a student can send a child this address.
// Nothing is stored and nothing is sent: an answer lives on the screen until the page is left. The lessons are
// in Hebrew; the list also shows each title in the language of the app.

const curriculum = require('./curriculum.js');
const { tExtra } = require('./lang-extra.js');
const { SOURCES, TOOL_RULES, BEFORE_FIRST } = require('./ai-sources.js');

const KITS = Object.freeze(Object.assign({}, require('./ai-kits-elementary.js'), require('./ai-kits-middle.js'), require('./ai-kits-high.js')));
const TRACK_HE = Object.freeze({ elementary: 'יסודי, כיתות ג׳-ו׳', middle: 'חטיבה, כיתות ז׳-ט׳', high: 'תיכון, כיתות י׳-י״ב' });
const TRACK_TAB = Object.freeze({ elementary: 'כיתות ג׳-ו׳', middle: 'כיתות ז׳-ט׳', high: 'כיתות י׳-י״ב' });
const SAY_HE = ['פותחים', 'מסבירים', 'מפעילים'];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fullLesson(id) {
  const outline = curriculum.ALL_LESSONS.find((l) => l.id === id);
  return outline && KITS[id] ? { outline, kit: KITS[id] } : null;
}

// '#teach-middle-what-is-ai' -> { page: 'teach', id, track }. null for an address that is not one of these pages.
function parseHash(hash) {
  const h = String(hash || '').replace(/^#/, '');
  if (h === 'ai') return { page: 'list', track: 'elementary' };
  const m = /^(ai|teach|kid)-(.+)$/.exec(h);
  if (!m) return null;
  if (m[1] === 'ai') return curriculum.TRACKS.indexOf(m[2]) === -1 ? null : { page: 'list', track: m[2] };
  const found = fullLesson(m[2]);
  return found ? { page: m[1], id: m[2], track: found.outline.track } : null;
}

function neighbour(outline, step) {
  return curriculum.lessonsForTrack(outline.track)[outline.index + step] || null;
}
function pager(outline, page) {
  const link = (l, text) => (l ? '<a href="#' + page + '-' + l.id + '">' + text + '<b>' + esc(l.titleHe) + '</b></a>' : '<span></span>');
  return '<div class="ai-pager">' + link(neighbour(outline, -1), 'השיעור הקודם') + link(neighbour(outline, 1), 'השיעור הבא') + '</div>';
}
const list = (rows, cls) => '<ul' + (cls ? ' class="' + cls + '"' : '') + '>' + rows.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>';
const qa = (rows) => '<dl class="ai-qa">' + rows.map((r) => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') + '</dl>';
const block = (title, inner, cls) => '<section class="ai-block' + (cls ? ' ' + cls : '') + '"><h2>' + title + '</h2>' + inner + '</section>';

function listHtml(track, lang) {
  const lessons = curriculum.lessonsForTrack(track);
  return '<h1 tabindex="-1">שיעורי AI לילדים</h1>' +
    '<p class="ai-lead">36 שיעורים של 45 דקות, לסטודנטים שמלמדים. לכל שיעור יש מדריך מלא למי שמלמד ודף לילד. אפשר ללמד הכול בלי מחשב.</p>' +
    '<div class="ai-tracks" role="group" aria-label="בחירת כיתות">' + curriculum.TRACKS.map((t) =>
      '<a href="#ai-' + t + '"' + (t === track ? ' aria-current="page"' : '') + '>' + TRACK_TAB[t] + '</a>').join('') + '</div>' +
    '<ol class="ai-list">' + lessons.map((l) => '<li><div><h2>' + esc(l.titleHe) + '</h2>' +
      (lang && lang !== 'he' ? '<p class="ai-tr" lang="' + lang + '" dir="auto">' + esc(tExtra(l.titleKey, lang)) + '</p>' : '') +
      '<p>' + esc(KITS[l.id].idea) + '</p></div><div class="ai-go"><a class="ai-btn" href="#teach-' + l.id + '" aria-label="ללמד: ' + esc(l.titleHe) + '">ללמד</a>' +
      '<a class="ai-btn ai-second" href="#kid-' + l.id + '" aria-label="הדף לילד: ' + esc(l.titleHe) + '">הדף לילד</a></div></li>').join('') + '</ol>' +
    block('לפני השיעור הראשון', qa(BEFORE_FIRST)) +
    block('כלי AI בשיעור', '<p>' + esc(TOOL_RULES[track]) + '</p>') +
    '<details class="ai-src"><summary>המקורות של השיעורים (' + SOURCES.length + ')</summary><ul>' + SOURCES.map((s) =>
      '<li><b>' + esc(s.title) + '</b><br>' + esc(s.forWhat) + '</li>').join('') + '</ul></details>';
}

function teachHtml(id) {
  const { outline: l, kit: k } = fullLesson(id);
  const steps = curriculum.flowTimeline(l);
  return '<p class="ai-crumb"><a href="#ai-' + l.track + '">' + TRACK_HE[l.track] + '</a>, שיעור ' + (l.index + 1) + ' מתוך 12, 45 דקות</p>' +
    '<h1 tabindex="-1">' + esc(l.titleHe) + '</h1>' +
    '<p class="ai-idea">' + esc(k.idea) + '</p>' +
    '<div class="ai-tools"><a class="ai-btn" href="#kid-' + l.id + '">לפתוח את הדף לילד</a>' +
      '<button type="button" class="ai-btn ai-second" data-copy="kid-' + l.id + '">להעתיק קישור לילד</button>' +
      '<button type="button" class="ai-btn ai-second" data-print="1">להדפיס</button></div>' +
    '<p class="ai-status" role="status"></p>' +
    block('בסוף השיעור הילד יוכל', list(l.goalsHe)) +
    block('מה מכינים', '<p>' + esc(l.materialsHe.join(', ')) + '.</p><details open><summary>התוכן המוכן לפעילות</summary>' + list(k.cards, 'ai-cards') + '</details>') +
    block('מהלך השיעור', '<ol class="ai-flow">' + steps.map((s, i) => '<li><h3>' + esc(s.titleHe) + ' <span>' + s.minutes + ' דקות</span></h3><p>' + esc(s.bodyHe) + '</p>' +
      (k.say[i] ? '<p class="ai-say"><b>' + SAY_HE[i] + ':</b> ' + esc(k.say[i]) + '</p>' : '') + '</li>').join('') + '</ol>') +
    block('מה שואלים, ומה התשובה', qa(k.ask.concat(l.wrapUpHe.map((q, i) => [q, k.wrap[i]])))) +
    block('טעויות נפוצות ומה עושים', qa(k.slips)) +
    block('להתאים לילד', qa([['קשה לו', k.easier], ['קל לו', k.harder], ['אין מחשב', l.unpluggedHe.replace(/^בלי מחשב: /, '')]])) +
    block('כלי AI ופרטיות', '<p>' + esc(TOOL_RULES[l.track]) + '</p><p>לא רושמים שם, תמונה או פרט אחר על הילד, ולא מזינים אותם לשום כלי.</p>') +
    pager(l, 'teach');
}

function kidHtml(id) {
  const { outline: l, kit: k } = fullLesson(id);
  return '<p class="ai-crumb">שיעור ' + (l.index + 1) + ' מתוך 12</p><h1 tabindex="-1">' + esc(l.titleHe) + '</h1>' +
    '<p class="ai-read">' + esc(k.kid.read) + '</p>' +
    block('עכשיו אתם', '<ol class="ai-steps">' + k.kid.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>') +
    block('שלוש שאלות', k.kid.quiz.map((q, i) => '<div class="ai-q" role="group" aria-labelledby="aiq' + i + '"><h3 id="aiq' + i + '">' + (i + 1) + '. ' + esc(q[0]) + '</h3>' +
      '<div class="ai-opts">' + q[1].map((o, j) => '<button type="button" data-q="' + i + '" data-o="' + j + '">' + esc(o) + '</button>').join('') + '</div>' +
      '<p class="ai-back" role="status"></p></div>').join('') + '<p class="ai-score" role="status"></p>') +
    block('לחשוב על זה', '<p>' + esc(k.kid.think) + '</p>', 'ai-think') +
    '<p class="ai-safe">לא צריך לכתוב כאן כלום על עצמכם, והתשובות לא נשמרות. אם משהו ברשת הפחיד או פגע בכם, ספרו למבוגר שאתם סומכים עליו. אפשר גם להתקשר ל-105 בכל שעה.</p>' +
    pager(l, 'kid');
}

function mount(win, app) {
  if (typeof win.matchMedia !== 'function') return null;
  const doc = win.document;
  const root = doc.getElementById('aiPage');
  const body = doc.getElementById('aiBody');
  const home = doc.getElementById('aiHome');
  let now = null;
  let solved = {};

  function draw(moved) {
    const was = now;
    now = parseHash(win.location.hash);
    root.hidden = !now;
    doc.body.classList.toggle('ai-on', !!now);
    if (!now) { if (was) doc.title = 'PeerEd'; return; }
    solved = {};
    root.className = 'ai ai-' + now.page;
    // a child's page leads nowhere but to other pages for children
    home.hidden = now.page === 'kid';
    home.setAttribute('href', now.page === 'teach' ? '#ai-' + now.track : '#class');
    home.textContent = now.page === 'teach' ? 'לכל השיעורים' : 'לכיתה';
    body.innerHTML = now.page === 'list' ? listHtml(now.track, app.lang()) : now.page === 'teach' ? teachHtml(now.id) : kidHtml(now.id);
    const h1 = body.querySelector('h1');
    doc.title = h1.textContent + ' | PeerEd';
    win.scrollTo(0, 0);
    if (moved) h1.focus({ preventScroll: true });
  }

  function answer(b) {
    const i = Number(b.getAttribute('data-q'));
    const quiz = KITS[now.id].kid.quiz;
    if (solved[i]) return;
    const right = Number(b.getAttribute('data-o')) === quiz[i][2];
    const back = body.querySelectorAll('.ai-back')[i];
    b.className = right ? 'ai-yes' : 'ai-no';
    back.className = 'ai-back ' + (right ? 'ai-good' : 'ai-again');
    back.textContent = right ? 'נכון! ' + quiz[i][3] : 'עוד לא. נסו תשובה אחרת.';
    if (!right) { b.setAttribute('aria-disabled', 'true'); return; }
    solved[i] = true;
    body.querySelectorAll('[data-q="' + i + '"]').forEach((o) => { if (o !== b) { o.setAttribute('aria-disabled', 'true'); } });
    if (Object.keys(solved).length === quiz.length) body.querySelector('.ai-score').textContent = 'עניתם על הכול. עכשיו נסו להסביר למישהו את הרעיון במילים שלכם.';
  }
  function copy(target) {
    const url = String(win.location.href).split('#')[0] + '#' + target;
    const status = body.querySelector('.ai-status');
    const show = () => { status.textContent = 'הקישור לילד: ' + url; };
    const clip = win.navigator && win.navigator.clipboard;
    if (!clip) { show(); return; }
    clip.writeText(url).then(() => { status.textContent = 'הקישור הועתק. הילד יראה רק את הדף שלו.'; }, show);
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-q') !== null) answer(b);
    else if (b.getAttribute('data-copy')) copy(b.getAttribute('data-copy'));
    else if (b.getAttribute('data-print')) win.print();
  });
  win.addEventListener('hashchange', () => draw(true));
  draw(false);
  return { refresh() { if (now && now.page === 'list') draw(false); } };
}

module.exports = { KITS, fullLesson, parseHash, listHtml, teachHtml, kidHtml, mount };
