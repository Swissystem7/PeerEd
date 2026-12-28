'use strict';
// PeerEd - the class map: the opening screen. A room where every pair of the roster sits at a desk and
// whoever has no pair waits at the counter, a page for one desk (the pair challenge and how the lesson
// ended), a short form that adds someone, and the page that leads to every other screen.
//
// Nothing is decided or kept here. The pairs come from seating.js, which runs the matchPairs() every other
// screen runs; the questions from pair-challenge.js, the next step from next-step.js, the words from
// lang-extra.js. The roster is the shell's: `app` hands it over and does the changing and the saving, so a
// pair on this map is the pair in the match screen, the lessons log and the reports. With an empty roster
// the map shows class-example.js, marked as an example, and what is tried on it stays on the screen.

const art = require('./class-art.js');
const example = require('./class-example.js');
const seats = require('./seating.js');
const challenge = require('./pair-challenge.js');
const modes = require('./modes.js');
const regions = require('./regions.js');
const profile = require('./profile.js');
const { nextStep } = require('./next-step.js');
const { tExtra } = require('./lang-extra.js');

const TOOLS = ['people', 'match', 'text', 'units', 'sessions', 'guide', 'reports'];
const WORK_DAYS = profile.DAYS.slice(0, 5);
const OUTCOMES = ['held', 'cut_short', 'missed'];
const WHY = { NO_PARENT_CONSENT: 'consent', NO_ONE_IN_REGION: 'region', NO_SHARED_HOUR: 'hour', NO_SHARED_SUBJECT: 'subject' };
const RELOAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 1 2 5M5 20v-5h5"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12l4 5 8-10"/></svg>';

// The page "more": every screen and card behind the map, by what the coordinator came to do. Each row is
// [its words, the id of the element to open at]; the second words, if there are any, end with 2.
const MORE = [
  ['people', [['list', 'peopleList'], ['full', 'role'], ['import', 'pilotBatchCard'], ['units', 'unitTitle']]],
  ['match', [['pairs', 'runMatch'], ['match2', 'runMatch2'], ['gaps', 'availabilityHeatmapPanel'], ['backup', 'backupMatchesPanel'],
    ['schedule', 'runSchedule'], ['city', 'summary']]],
  ['lessons', [['today', 'todayCard'], ['ai', 'aiLessonsCard'], ['log', 'logSession'], ['history', 'sessionHistoryList'], ['hours', 'scholarshipReportCard']]],
  ['emergency', [['mode', 'homeHero'], ['groups', 'formGroups']]],
  ['reports', [['report', 'runReport'], ['dropout', 'dropoutRiskCard'], ['balance', 'regionalImpactCard'], ['trends', 'cycleTrendsCard'],
    ['contest', 'aiChallengeCard'], ['pilot', 'pilotToolsCard']]],
  ['help', [['guide', 'guideSearch'], ['privacy', 'checkText'], ['contact', 'contactBox'], ['wipe', 'wipeBtn']]]
];
const SHELF = { match: 'MATH', lessons: 'ENGLISH', emergency: 'HISTORY', reports: 'CS', help: 'BIOLOGY' };

const emptyDraft = (role, region) => ({ role: role, region: region, slots: [], subjects: [], ok: false });

// Fonts from bytes, not from an address: the page has nothing to load, on a server or opened from a disk.
function loadFonts(win, files) {
  if (typeof win.FontFace !== 'function' || !win.document.fonts) return;
  files.forEach((f) => {
    const bytes = Uint8Array.from(win.atob(f.data), (c) => c.charCodeAt(0));
    win.document.fonts.add(new win.FontFace(f.family, bytes, { weight: f.weight, unicodeRange: f.range }));
  });
}

// null when the page has no browser around it that can draw the map; the shell then opens its screens directly.
function mount(win, app) {
  if (typeof win.matchMedia !== 'function') return null;
  const doc = win.document;
  const $ = (id) => doc.getElementById(id);
  const floor = $('klFloor');
  const sheet = $('klSheet');
  const paper = $('klPaper');
  const form = $('klForm');
  const still = win.matchMedia('(prefers-reduced-motion:reduce)').matches;

  let sample = null;   // the example group, while the roster is empty
  let room = null;     // { people, across, real }
  let plan = null;     // seating() of the room
  let shown = null;    // what the floor last drew, to know that the roster changed on another screen
  let figures = [];
  let desks = [];
  let seated = 0;      // how many desks are filled so far
  let day = 'ALL';
  let view = '';
  let open = null;     // who the sheet is about
  let lesson = null;
  let draft = emptyDraft('student', 'CENTER');
  let arrived = null;  // the place in the list of someone just added
  let timers = [];

  const T = (key, vars) => tExtra('cls.' + key, app.lang()).replace(/\{(\w+)\}/g, (all, k) => (vars && k in vars ? vars[k] : all));
  const who = (id) => T(room.people[id].role) + ' #' + (id + 1);
  const time = (slot) => { const p = slot.split('_'); return T('slot', { day: T(p[0]), h: p[1] }); };
  const short = (slot) => { const p = slot.split('_'); return T(p[0] + '1') + ' ' + p[1] + ':00'; };
  const place = (desk) => desk.regions.map(app.region).join(' + ');
  const later = (fn, ms) => timers.push(win.setTimeout(fn, ms));
  const stop = () => { timers.forEach((t) => win.clearTimeout(t)); timers = []; };
  const pressed = (on) => 'aria-pressed="' + (on ? 'true' : 'false') + '"';

  function enter() {
    const people = app.people();
    if (people.length) { sample = null; room = { people: people, across: app.across(), real: true }; return; }
    if (!sample) sample = { people: example.people(), across: [], real: false };
    room = sample;
  }
  const print = () => room.people.concat(room.across.map((a) => a.student + '-' + a.pupil), room.real);
  function changed() {
    const now = print();
    return !shown || now.length !== shown.length || now.some((x, i) => x !== shown[i]);
  }

  // ---------- the room ----------

  function crowd() {
    figures.concat(desks).forEach((el) => el.remove());
    desks = [];
    figures = room.people.map((person, id) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'pp ' + person.role;
      b.setAttribute('data-p', id);
      floor.append(b);
      return b;
    });
    floor.classList.toggle('many', figures.length > 60);
    shown = print();
  }

  function measure() {
    const W = floor.clientWidth;
    const big = W > 700;
    const n = Math.max(plan.pairs.length, 1);
    const cols = W < 520 ? 2 : W < 700 ? 3 : n <= 6 ? 3 : n <= 8 ? 4 : 5;
    const k = big ? (cols > 4 ? 1.12 : 1.3) : 1;
    const cw = Math.min((W - (big ? 48 : 24)) / cols, 370);
    return { W: W, big: big, cols: cols, k: k, rows: Math.ceil(n / cols), rh: (big ? 126 : 128) * k, cw: cw,
      dw: Math.min(cw - (big ? 30 : 12), big ? 290 : 176), top: big ? 14 : 8 };
  }
  function at(el, x, y, z) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.zIndex = z; }
  function deskXY(i, d) {
    const r = Math.floor(i / d.cols);
    const inRow = r === d.rows - 1 ? plan.pairs.length - r * d.cols : d.cols;
    return [d.W / 2 + ((inRow - 1) / 2 - (i % d.cols)) * d.cw, d.top + r * d.rh];
  }

  function pose(id, how, dir) {
    const el = figures[id];
    const now = how + dir;
    const before = el.getAttribute('data-m');
    if (before === now) return;
    el.setAttribute('data-m', now);
    ['sit', 'stand', 'wait'].forEach((c) => el.classList.toggle(c, c === how));
    const waiter = how === 'wait' ? plan.wait.find((w) => w.id === id) : null;
    el.innerHTML = art.person(id, room.people[id].role, { sit: how === 'sit', dir: dir }) +
      '<i class="why">' + (waiter ? art.icon(waiter.why) : '') + '</i>';
    el.setAttribute('aria-label', waiter ? T('waits', { who: who(id) }) : who(id));
    if (before && how !== 'stand' && !still) {
      el.classList.add('walk');
      win.setTimeout(() => el.classList.remove('walk'), 900);
    }
  }

  // Everyone stands in the empty room, students on one side and pupils on the other.
  function gather(ids, d, start) {
    const cols = 3 + (d.big ? 2 : 0);
    const zone = d.rows * d.rh;
    const count = { student: 0, pupil: 0 };
    ids.forEach((id) => { count[room.people[id].role] += 1; });
    const step = Math.min(zone / 3.6, zone / Math.ceil(Math.max(count.student, count.pupil) / cols));
    const turn = { student: 0, pupil: 0 };
    ids.forEach((id) => {
      const role = room.people[id].role;
      const side = role === 'student' ? 1 : -1;
      const t = turn[role];
      turn[role] += 1;
      if (start) {
        const r = Math.floor(t / cols);
        const y = d.top + 6 + r * step;
        at(figures[id], d.W / 2 + side * (d.W * 0.09 + ((t % cols) + (r % 2) * 0.4) * d.W * 0.39 / cols), y, Math.round(y));
      }
      pose(id, 'stand', side);
    });
  }

  // Whoever has no pair waits in rows behind the counter. Returns how much room the extra rows take.
  function queue(d, by, pw) {
    const list = plan.wait;
    const width = d.W - 16 - pw;
    const rows = Math.max(1, Math.ceil(list.length / (Math.max(0, Math.floor(width / 36)) + 1)));
    const fit = Math.ceil(list.length / rows);
    const deep = 78 * d.k;
    list.forEach((w, j) => {
      const r = Math.floor(j / fit);
      const n = r === rows - 1 ? list.length - r * fit : fit;
      const step = Math.min(pw * 1.02, width / Math.max(n - 1, 1));
      const y = by + r * deep;
      at(figures[w.id], d.W / 2 + ((n - 1) / 2 - (j - r * fit)) * step, y, Math.round(y) + 1);
      pose(w.id, 'wait', 0);
    });
    return (rows - 1) * deep;
  }

  function deskButton(i, d) {
    const q = plan.pairs[i];
    const xy = deskXY(i, d);
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'desk' + (q.regions.length > 1 ? ' far' : '') + (i >= seated ? ' new' : '');
    b.setAttribute('data-i', i);
    b.setAttribute('data-day', q.slots[0].slice(0, 3));
    b.style.width = d.dw + 'px';
    at(b, xy[0], xy[1] + 62 * d.k, Math.round(xy[1]) + 2);
    b.innerHTML = '<span class="ob">' + art.prop(q.subjects[0]) + '</span><b>' + app.subject(q.subjects[0]) + '</b><small>' +
      short(q.slots[0]) + ' · ' + place(q) + '</small>';
    b.setAttribute('aria-label', T('desk', { a: who(q.a), b: who(q.b), subject: app.subject(q.subjects[0]), slot: time(q.slots[0]) }));
    floor.append(b);
    return b;
  }
  // No pair yet in a real list: one free desk that asks for the person who is missing.
  function freeDesk(d) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'desk free';
    b.setAttribute('data-free', '1');
    b.style.width = d.dw + 40 + 'px';
    at(b, d.W / 2, d.top + 40 * d.k, 1);
    b.innerHTML = '<b>' + T('freeDesk') + '</b><small>' + T(room.people[plan.wait[0].id].role === 'pupil' ? 'findStudent' : 'findPupil') + '</small>';
    floor.append(b);
    return b;
  }

  // n: how many pairs sit already; start: the first picture of the crowd.
  function layout(n, start) {
    const d = measure();
    const pw = 66 * d.k;
    const by = d.top + d.rows * d.rh + (d.big ? 24 : 10);
    const done = !start && n === plan.pairs.length;
    const sitting = new Set();
    floor.style.setProperty('--k', d.k);
    plan.pairs.slice(0, start ? 0 : n).forEach((q, i) => {
      const xy = deskXY(i, d);
      [[q.a, 1], [q.b, -1]].forEach((side) => {
        sitting.add(side[0]);
        at(figures[side[0]], xy[0] + side[1] * d.dw * 0.235, xy[1], Math.round(xy[1]) + 1);
        pose(side[0], 'sit', side[1]);
      });
    });
    let deep = 0;
    if (done) deep = queue(d, by, pw);
    else gather(room.people.map((_, id) => id).filter((id) => !sitting.has(id)), d, start);
    figures.forEach((el) => { el.style.width = pw + 'px'; el.style.height = pw * 138 / 80 + 'px'; });
    const counter = $('klCounter');
    counter.classList.toggle('off', !done);
    counter.style.top = by + deep + 66 * d.k + 'px';
    counter.style.height = (d.big ? 62 : 52) + 'px';
    counter.style.zIndex = Math.round(by + deep) + 3;
    floor.style.height = by + deep + (d.big ? 156.2 : 124) + 'px';
    desks.forEach((el) => el.remove());
    desks = plan.pairs.slice(0, start ? 0 : n).map((_, i) => deskButton(i, d));
    if (done && !plan.pairs.length) desks = [freeDesk(d)];
    seated = start ? 0 : n;
    dim();
    board(done);
  }

  function board(done) {
    const n = plan.pairs.length;
    const w = plan.wait.length;
    const some = (key, count) => T(key + (count < 2 ? count : ''), { n: count });
    $('klTitle').textContent = T('title');
    $('klSub').textContent = done ? some('desks', n) + some('wait', w) : T('looking', { n: room.people.length });
    $('klCounter').innerHTML = !done ? '' : '<b>' + T(w ? 'waitTitle' : 'noneTitle') + '</b><small>' + T(w ? 'waitHint' : 'noneHint') + '</small>';
    const count = {};
    plan.pairs.slice(0, seated).forEach((q) => { const c = q.slots[0].slice(0, 3); count[c] = (count[c] || 0) + 1; });
    const days = profile.DAYS.filter((c) => WORK_DAYS.indexOf(c) !== -1 || plan.pairs.some((q) => q.slots[0].slice(0, 3) === c));
    $('klWeek').classList.toggle('full', days.length > 5);
    $('klWeek').innerHTML = '<button type="button" data-d="ALL" ' + pressed(day === 'ALL') + '>' + T('all') + '</button>' +
      days.map((c) => '<button type="button" data-d="' + c + '" ' + pressed(day === c) + ' aria-label="' + T('day', { day: T(c), n: count[c] || 0 }) + '">' +
        T(c + '1') + '<i>' + ('•'.repeat(Math.min(count[c] || 0, 4)) || '&nbsp;') + '</i></button>').join('') +
      '<button type="button" class="re" data-again="1">' + RELOAD + T('again') + '</button>';
  }
  function dim() {
    const all = day === 'ALL';
    desks.forEach((el) => {
      const i = el.getAttribute('data-i');
      if (i === null) return;
      const off = !all && el.getAttribute('data-day') !== day;
      el.classList.toggle('off', off);
      [plan.pairs[i].a, plan.pairs[i].b].forEach((id) => figures[id].classList.toggle('off', off));
    });
    plan.wait.forEach((w) => figures[w.id].classList.toggle('off', !all));
  }

  function settle(fn) { // place without the walk
    floor.classList.add('still');
    fn();
    void floor.offsetWidth;
    floor.classList.remove('still');
  }
  function play() {
    stop();
    closeSheet();
    plan = seats.seating(room.people, room.across);
    day = 'ALL';
    settle(() => layout(0, true));
    const n = plan.pairs.length;
    if (still) { layout(n); return; }
    const gap = Math.min(380, 4200 / Math.max(n, 1));
    if (!n) later(() => layout(0), 900);
    plan.pairs.forEach((_, i) => later(() => layout(i + 1), 900 + i * gap));
  }
  // The same room after one change: the people it was about move, everyone else stays.
  function resettle(ids) {
    enter();
    shown = print();
    plan = seats.seating(room.people, room.across);
    layout(plan.pairs.length);
    notice();
    ids.forEach((id) => {
      figures[id].classList.add('hop');
      win.setTimeout(() => figures[id] && figures[id].classList.remove('hop'), 1800);
    });
  }

  $('klWeek').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-again')) { play(); return; }
    day = b.getAttribute('data-d');
    dim();
    board(seated === plan.pairs.length);
    const again = $('klWeek').querySelector('[data-d="' + day + '"]');
    if (again) again.focus({ preventScroll: true });
  });
  floor.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-free')) { invite(plan.wait[0]); return; }
    const id = b.getAttribute('data-p');
    const i = id === null ? Number(b.getAttribute('data-i')) : plan.pairs.slice(0, seated).findIndex((q) => q.a === Number(id) || q.b === Number(id));
    if (i !== -1) { win.location.hash = 'seat-' + i; return; }
    const w = seated === plan.pairs.length && plan.wait.find((u) => u.id === Number(id));
    if (w) openSheet(w);
  });

  // ---------- why someone waits, and what can be done ----------

  function whyText(w) {
    const role = room.people[w.id].role;
    if (w.needs !== undefined) return T('needs', { who: who(w.needs) });
    if (!WHY[w.why]) return T(w.why === 'PARTNERS_TAKEN' ? 'why.taken' : 'why.together');
    return T('why.' + WHY[w.why] + '.' + (w.gated && /HOUR|SUBJECT/.test(w.why) ? 'gated' : role));
  }
  function invite(w) {
    const x = room.people[w.id];
    draft = emptyDraft(x.role === 'pupil' ? 'student' : 'pupil', x.region);
    draft.slots = seats.byTime(x.availability).slice(0, 1);
    draft.subjects = x.subjects.slice(0, 1);
    win.location.hash = 'add';
  }
  function openSheet(w) {
    const x = room.people[w.id];
    const acts = [];
    if (w.why === 'NO_PARENT_CONSENT' && x.role === 'pupil') acts.push(['consent', T('consent')]);
    if (w.needs !== undefined) acts.push(['needs', T('consentFor', { who: who(w.needs) })]);
    if (w.near) acts.push(['near', T('shift', { h: w.near.to.split('_')[1], who: who(w.near.id) })]);
    if (w.far !== undefined) acts.push(['far', T('far', { who: who(w.far), from: T('from.' + room.people[w.far].region) })]);
    if (!acts.length) acts.push(['find', T(x.role === 'pupil' ? 'findStudent' : 'findPupil')]);
    const hours = seats.byTime(x.availability);
    const facts = [app.region(x.region), hours.slice(0, 4).map(short).join(', ') + (hours.length > 4 ? ' ' + T('more2', { n: hours.length - 4 }) : ''),
      x.subjects.map(app.subject).join(', ')];
    open = w;
    figures.forEach((el, id) => el.classList.toggle('pick', id === w.id));
    sheet.innerHTML = '<div class="who">' + art.person(w.id, x.role) + '</div><div class="tx"><h2 id="klWho">' + who(w.id) + '</h2><p class="fx">' +
      facts.join(' · ') + '</p><p class="rs">' + whyText(w) + (w.near ? ' ' + T('oneHour') : '') +
      (w.far !== undefined && w.needs === undefined ? ' ' + T('farNote') : '') + '</p>' +
      acts.map((a, i) => '<button type="button" class="' + (i ? 'gh' : 'go') + '" data-k="' + a[0] + '">' + a[1] + '</button>').join('') +
      '</div><button type="button" class="x" data-k="close" aria-label="' + T('close') + '">×</button>';
    sheet.hidden = false;
    sheet.focus({ preventScroll: true });
  }
  function closeSheet(back) {
    const w = open;
    open = null;
    sheet.hidden = true;
    figures.forEach((el) => el.classList.remove('pick'));
    if (back && w) figures[w.id].focus();
  }
  function act(kind, w) {
    const wasWaiting = w.id;
    if (kind === 'find') { invite(w); return; }
    if (kind === 'consent' || kind === 'needs') {
      const id = kind === 'needs' ? w.needs : w.id;
      if (room.real) app.consent(id);
      else sample.people[id] = profile.grantParentConsent(sample.people[id]);
      resettle([id, wasWaiting]);
    } else if (kind === 'near') {
      if (room.real) app.addHour(w.id, w.near.to);
      else sample.people[w.id] = profile.addHour(sample.people[w.id], w.near.to);
      resettle([w.id, w.near.id]);
    } else {
      const pair = room.people[w.id].role === 'student' ? [w.id, w.far] : [w.far, w.id];
      if (room.real) app.seat(pair[0], pair[1]);
      else sample.across = seats.accept(sample.across, pair[0], pair[1]);
      resettle(pair);
    }
    figures[wasWaiting].focus({ preventScroll: true });
  }
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !open) return;
    const kind = b.getAttribute('data-k');
    const w = open;
    closeSheet(kind === 'close');
    if (kind !== 'close') act(kind, w);
  });
  win.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) closeSheet(true); });

  // ---------- one desk: the lesson ----------

  function newLesson(i, subject) { lesson = { i: i, subject: subject, q: 0, student: [], pupil: [], turn: 'student', end: null }; }
  function bubble(side, Q, both) {
    const pick = Q && lesson[side][lesson.q];
    if (!Q) return '';
    if (pick === undefined) return lesson.turn === side ? '<u class="think"><i></i><i></i><i></i></u>' : '';
    return both ? '<u class="' + (pick === Q.answer ? 'ok' : 'no') + '"><bdi>' + Q.options[pick] + '</bdi></u>' : '<u>' + T('haveAnswer') + '</u>';
  }
  function mark(side, cls, more) {
    return '<i class="' + (side === 'student' ? 'sa' : 'sb') + cls + '">' + T(side === 'student' ? 'markStudent' : 'markPupil') + more + '</i>';
  }
  function question(ch, Q, both) {
    const S = lesson.student[lesson.q];
    const P = lesson.pupil[lesson.q];
    const head = both ? T(S === Q.answer && P === Q.answer ? 'bothRight' : 'talk')
      : '<b class="' + (lesson.turn === 'student' ? 'a' : 'b') + '">' + T(lesson.turn === 'student' ? 'turnStudent' : 'turnPupil') + '</b>';
    return '<p class="turn">' + head + '<span>' + T('question', { i: lesson.q + 1, n: ch.questions.length }) + '</span></p><h2 dir="auto">' + Q.prompt +
      '</h2><div class="ans">' + Q.options.map((o, j) => '<button type="button" data-o="' + j + '"' + (both ? ' disabled' : '') +
        (both && j === Q.answer ? ' class="right"' : '') + '><bdi>' + o + '</bdi>' + (both && S === j ? mark('student', '', '') : '') +
        (both && P === j ? mark('pupil', '', '') : '') + '</button>').join('') + '</div>' +
      (both ? '<button type="button" class="go" data-n="1">' + T(lesson.q + 1 < ch.questions.length ? 'next' : 'result') + '</button>' : '');
  }
  function outcome(ch, desk) {
    const c = challenge.compare(ch, lesson.student, lesson.pupil);
    const cell = (side, ok) => mark(side, ok ? '' : ' mis', '<span aria-hidden="true">' + (ok ? '✓' : '✗') + '</span><span class="vh"> ' +
      T(ok ? 'right' : 'wrong') + '</span>');
    let html = '<h2>' + T(c.together.length ? 'workOn' : 'knewAll') + '</h2><ol class="cmp">' + c.rows.map((r) => '<li><span>' +
      (r.student && r.pupil ? '' : '<em>' + T('together') + '</em>') + '<bdi>' + r.prompt + '</bdi><b><bdi>' + r.answer + '</bdi></b></span>' +
      cell('student', r.student) + cell('pupil', r.pupil) + '</li>').join('') + '</ol><p class="turn"><b>' + T('ended') + '</b></p><div class="ends">' +
      OUTCOMES.map((k) => '<button type="button" data-e="' + k + '" ' + pressed(lesson.end === k) + '>' + T(k) + '</button>').join('') + '</div>';
    if (!lesson.end) return html;
    const before = room.real && desk.n !== -1 ? app.heldCount(desk.n) : 0;
    html += '<p class="nx">' + nextStep({ outcome: lesson.end, heldCount: before + (lesson.end === 'held' ? 1 : 0) }).textHe.replace(/^.*?(?=הצעד הבא: )/, '') + '</p>';
    if (!room.real) return html + '<p class="nb">' + T('logExample') + '</p>';
    if (desk.n === -1) return html + '<p class="nb">' + T('logAcross') + '</p>';
    return html + '<button type="button" class="go" data-log="1">' + T('log') + '</button>';
  }
  function renderSeat(i) {
    const desk = plan.pairs[i];
    if (!lesson || lesson.i !== i) newLesson(i, desk.subjects[0]);
    const ch = challenge.challengeFor(lesson.subject);
    const Q = ch.questions[lesson.q];
    const both = !!Q && lesson.student[lesson.q] !== undefined && lesson.pupil[lesson.q] !== undefined;
    $('klTitle').textContent = app.subject(lesson.subject);
    $('klSub').textContent = time(desk.slots[0]) + ', ' + place(desk);
    const side = (role, cls, id, dir) => '<div class="big ' + cls + (Q && !both && lesson.turn === role ? ' act' : '') + '">' + bubble(role, Q, both) +
      art.person(id, role, { sit: true, dir: dir }) + '</div>';
    $('klStage').innerHTML = '<div class="duo">' + side('student', 'a', desk.a, 1) + side('pupil', 'b', desk.b, -1) + '<div class="bdesk"><span class="ob">' +
      art.prop(lesson.subject) + '</span><p><b class="sa">' + who(desk.a) + '</b><b class="sb">' + who(desk.b) + '</b></p></div></div>';
    paper.innerHTML = (desk.subjects.length > 1 ? '<div class="tabs" role="group" aria-label="' + T('shared') + '">' + desk.subjects.map((s) =>
      '<button type="button" data-s="' + s + '" ' + pressed(s === lesson.subject) + '>' + app.subject(s) + '</button>').join('') + '</div>' : '') +
      (Q ? question(ch, Q, both) : outcome(ch, desk)) + (desk.regions.length > 1 ? '<button type="button" class="un" data-un="1">' + T('unseat') + '</button>' : '') +
      '<a class="back" href="#class">' + T('back') + '</a>';
  }
  paper.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const get = (k) => b.getAttribute('data-' + k);
    const desk = plan.pairs[lesson.i];
    if (get('un')) {
      if (room.real) app.unseat(desk.a, desk.b);
      else sample.across = seats.dropPair(sample.across, desk.a, desk.b);
      win.location.hash = 'class';
      return;
    }
    if (get('log')) { app.logLesson(desk, lesson.subject, lesson.end); return; }
    let focus = '';
    if (get('s')) { newLesson(lesson.i, get('s')); focus = '[data-s="' + get('s') + '"]'; }
    if (get('o')) {
      lesson[lesson.turn][lesson.q] = Number(get('o'));
      lesson.turn = lesson.turn === 'student' ? 'pupil' : 'student';
      focus = lesson.turn === 'student' ? '[data-n]' : '[data-o]';
    }
    if (get('n')) { lesson.q += 1; lesson.turn = 'student'; focus = '[data-o],[data-e]'; }
    if (get('e')) { lesson.end = get('e'); focus = '[data-e="' + lesson.end + '"]'; }
    renderSeat(lesson.i);
    const to = paper.querySelector(focus);
    if (to) to.focus({ preventScroll: true });
  });

  // ---------- someone new, no name ----------

  function renderAdd(error) {
    const D = draft;
    const student = D.role === 'student';
    const inPeriod = (d, p) => modes.periodSlots(d, p).some((s) => D.slots.indexOf(s) !== -1);
    const days = profile.DAYS.filter((d) => WORK_DAYS.indexOf(d) !== -1 || modes.PERIOD_NAMES.some((p) => inPeriod(d, p)));
    const outside = D.slots.filter((s) => !modes.PERIOD_NAMES.some((p) => modes.periodSlots(s.slice(0, 3), p).indexOf(s) !== -1));
    const heading = (key) => '<h2>' + T(key) + '</h2>';
    const group = (cls, key, inner) => '<div class="' + cls + '" role="group" aria-label="' + T(key) + '">' + inner + '</div>';
    $('klTitle').textContent = T(student ? 'newStudent' : 'newPupil');
    $('klSub').textContent = T('addSub');
    $('klAddStage').innerHTML = '<div class="solo"><div class="big ' + D.role + '">' + art.person(room.real ? room.people.length : 0, D.role) +
      '</div><ul class="hold">' + D.subjects.map((s) => '<li>' + art.prop(s) + '</li>').join('') + '</ul></div>';
    form.innerHTML = group('two', 'role', ['student', 'pupil'].map((r) => '<button type="button" class="' + r + '" data-r="' + r + '" ' + pressed(D.role === r) + '>' +
      T(r === 'student' ? 'roleStudent' : 'rolePupil') + '</button>').join('')) +
      heading('what') + group('subs', 'what', profile.SUBJECTS.map((s) => '<button type="button" data-s="' + s + '" ' + pressed(D.subjects.indexOf(s) !== -1) + '>' +
        art.prop(s) + app.subject(s) + '</button>').join('')) +
      heading('when') + '<table class="wk"><thead><tr><td></td>' + days.map((d) => '<th scope="col">' + T(d + '1') + '</th>').join('') + '</tr></thead><tbody>' +
      modes.PERIOD_NAMES.map((p) => '<tr><th scope="row">' + T(p) + '</th>' + days.map((d) => '<td><button type="button" data-d="' + d + '" data-k="' + p + '" ' +
        pressed(inPeriod(d, p)) + ' aria-label="' + T(d) + ', ' + T(p) + '">' + TICK + '</button></td>').join('') + '</tr>').join('') + '</tbody></table>' +
      (outside.length ? '<p class="nb">' + T('also', { slots: outside.map(short).join(', ') }) + '</p>' : '') +
      heading('where') + group('regs', 'where', regions.REGIONS.map((r) => '<button type="button" data-g="' + r + '" ' + pressed(D.region === r) + '>' + app.region(r) + '</button>').join('')) +
      (student ? '' : '<label class="ok"><input type="checkbox" id="klOk"' + (D.ok ? ' checked' : '') + '><span>' + T('consent') + '<small>' + T('consentNote') + '</small></span></label>') +
      '<p class="err" role="alert">' + (error || '') + '</p><button class="go" type="submit">' + T('submit') + '</button>' +
      '<button type="button" class="lk" data-full="1">' + T('fullForm') + '</button>' + (room.real ? '' : '<p class="nb">' + T('replaces') + '</p>');
  }
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('type') === 'submit') return;
    const get = (k) => b.getAttribute('data-' + k);
    const D = draft;
    if (get('full')) { app.fullForm(D); return; }
    let focus = '';
    if (get('r')) { D.role = get('r'); if (D.role === 'student') D.ok = false; focus = '[data-r="' + D.role + '"]'; }
    if (get('s')) { const s = get('s'); D.subjects = D.subjects.indexOf(s) === -1 ? D.subjects.concat(s) : D.subjects.filter((x) => x !== s); focus = '[data-s="' + s + '"]'; }
    if (get('g')) { D.region = get('g'); focus = '[data-g="' + D.region + '"]'; }
    if (get('k')) {
      const mine = modes.periodSlots(get('d'), get('k'));
      const has = mine.some((s) => D.slots.indexOf(s) !== -1);
      D.slots = D.slots.filter((s) => mine.indexOf(s) === -1).concat(has ? [] : mine);
      focus = '[data-d="' + get('d') + '"][data-k="' + get('k') + '"]';
    }
    renderAdd();
    const to = form.querySelector(focus);
    if (to) to.focus({ preventScroll: true });
  });
  form.addEventListener('change', (e) => { if (e.target.id === 'klOk') draft.ok = e.target.checked; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const D = draft;
    if (!D.subjects.length) { renderAdd(T('errSubject')); return; }
    if (!D.slots.length) { renderAdd(T('errHour')); return; }
    const input = { role: D.role, region: D.region, availability: D.slots, subjects: D.subjects };
    if (D.role === 'pupil') input.parentConsent = D.ok;
    const refused = app.add(input);
    if (refused) { renderAdd(refused); return; }
    arrived = app.people().length - 1;
    draft = emptyDraft(D.role, D.region);
    win.location.hash = 'class';
  });

  // ---------- everything else ----------

  function renderMore() {
    $('klTitle').textContent = T('more');
    $('klSub').textContent = T('moreSub');
    $('klMore').innerHTML = MORE.map((group) => {
      const name = group[0];
      const on = name === 'people' ? art.person(1, 'pupil', { sit: true, dir: 1 }) + art.person(0, 'student', { sit: true, dir: -1 }) : art.prop(SHELF[name]);
      return '<section class="shelf ' + name + '" aria-labelledby="klm-' + name + '"><div class="on">' + on + '</div><h2 id="klm-' + name + '">' + T('m.' + name) + '</h2><ul>' +
        group[1].filter((row) => app.has(row[1])).map((row) => {
          const note = T('m.' + row[0] + '2');
          return '<li><a href="#go-' + row[1] + '"><b>' + T('m.' + row[0]) + '</b>' + (note.indexOf('cls.') === 0 ? '' : '<small>' + note + '</small>') + '</a></li>';
        }).join('') + '</ul></section>';
    }).join('');
  }

  // ---------- around the screens ----------

  function notice() {
    const text = app.problem();
    $('klNote').hidden = !text;
    $('klNoteText').textContent = text;
    $('klNoteLink').textContent = T('notice');
  }
  function words() {
    const fill = { klNavClass: 'class', klNavAdd: 'add', klNavMore: 'more', klExample: 'example', klPromise: 'promise', klKept: 'kept', klBackHome: 'back' };
    Object.keys(fill).forEach((id) => { $(id).textContent = T(fill[id]); });
    $('klFoot').textContent = T(room.real ? 'listFoot' : 'exampleFoot');
    $('klNav').setAttribute('aria-label', T('nav'));
    $('klWeek').setAttribute('aria-label', T('week'));
    $('klLangs').setAttribute('aria-label', T('lang'));
    $('klLangs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-lang') === app.lang() ? 'true' : 'false'));
  }
  $('klLangs').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) app.setLang(b.getAttribute('data-lang'));
  });

  function showClass() {
    lesson = null;
    if (arrived !== null) {
      const id = arrived;
      arrived = null;
      day = 'ALL';
      plan = seats.seating(room.people, room.across);
      seated = plan.pairs.length;
      crowd();
      settle(() => layout(plan.pairs.length));
      const el = figures[id];
      const to = el.style.top;
      settle(() => { el.style.top = floor.clientHeight + 'px'; });
      el.style.top = to;
      el.classList.add('hop');
      win.setTimeout(() => el.classList.remove('hop'), 1800);
      const w = plan.wait.find((u) => u.id === id);
      if (w) later(() => openSheet(w), still ? 0 : 900);
      return;
    }
    if (changed()) { crowd(); play(); return; }
    plan = seats.seating(room.people, room.across);
    settle(() => layout(plan.pairs.length));
  }

  // #class, #seat-N, #add and #more are drawn here; #people, #match ... and #go-<id> open the other screens.
  function route(event) {
    const h = String(win.location.hash || '').slice(1);
    const tool = h.indexOf('go-') === 0 ? h.slice(3) : TOOLS.indexOf(h) !== -1 ? 'nav-' + h : '';
    if (!tool && view === 'tools' && h && !/^(class|seat-\d+|add|more)$/.test(h)) return; // a link inside a screen
    enter();
    stop();
    closeSheet();
    const seatNo = /^seat-(\d+)$/.exec(h);
    if (seatNo) plan = seats.seating(room.people, room.across);
    view = tool ? 'tools' : seatNo && plan.pairs[Number(seatNo[1])] ? 'seat' : h === 'add' || h === 'more' ? h : 'class';
    ['class', 'seat', 'add', 'more'].forEach((v) => { $('klView-' + v).hidden = v !== view; });
    $('klMain').hidden = view === 'tools';
    $('klChalk').hidden = view === 'tools';
    $('klEnd').hidden = view === 'tools';
    $('tools').hidden = view !== 'tools';
    $('toolTabs').hidden = view !== 'tools';
    doc.body.classList.toggle('kl-on', view !== 'tools');
    $('klExample').hidden = room.real || (view !== 'class' && view !== 'seat');
    const here = { klNavClass: 'class', klNavAdd: 'add', klNavMore: 'more' };
    const now = view === 'seat' ? 'class' : view === 'tools' ? 'more' : view;
    Object.keys(here).forEach((id) => { if (here[id] === now) $(id).setAttribute('aria-current', view === 'seat' || view === 'tools' ? 'true' : 'page'); else $(id).removeAttribute('aria-current'); });
    words();
    notice();
    if (view === 'tools') { app.open(tool); return; }
    win.scrollTo(0, 0);
    if (view === 'class') showClass();
    if (view === 'seat') renderSeat(Number(seatNo[1]));
    if (view === 'add') renderAdd();
    if (view === 'more') renderMore();
    if (event) $('klTitle').focus({ preventScroll: true });
  }

  win.addEventListener('hashchange', route);
  let width = floor.clientWidth;
  win.addEventListener('resize', () => {
    if (view !== 'class' || floor.clientWidth === width) return;
    width = floor.clientWidth;
    settle(() => (seated || !timers.length || !plan.pairs.length ? layout(seated) : layout(0, true)));
  });
  route();
  if (view === 'class') width = floor.clientWidth;

  return {
    // the language changed: the same place, in other words
    refresh() {
      if (figures.length) crowd();
      if (view === 'tools') words();
      else route();
    },
    // a tab was pressed inside the other screens: the address follows, so a reload opens the same one
    toolShown(name) { if (view === 'tools') win.history.replaceState(null, '', '#' + name); }
  };
}

module.exports = { mount, loadFonts, MORE };
