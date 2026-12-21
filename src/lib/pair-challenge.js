'use strict';
// PeerEd - the pair challenge: both members of a matched pair (the student and the pupil) answer the same
// three-question mini-challenge in a subject they share, and the screen shows the two results side by side.
// Deterministic and local: a fixed question bank per subject, no AI, no clock, no storage, and no name or
// other personal detail - the sides are "student" and "pupil", nothing else. Nothing here is logged.

const BANK = Object.freeze({
  MATH: [
    ['כמה זה 15% מ-200?', ['20', '30', '35', '15'], 1],
    ['פתרו: 2x + 6 = 14. מה x?', ['3', '4', '5', '10'], 1],
    ['מה השטח של ריבוע שאורך צלעו 7?', ['14', '28', '49', '56'], 2]
  ],
  PHYSICS: [
    ['מה היחידה של כוח במערכת SI?', ['ג\'אול', 'ניוטון', 'וואט', 'פסקל'], 1],
    ['מכונית נוסעת 120 ק"מ בשעתיים. מה המהירות הממוצעת?', ['60 קמ"ש', '240 קמ"ש', '122 קמ"ש', '30 קמ"ש'], 0],
    ['מה תאוצת הנפילה החופשית ליד פני כדור הארץ, בקירוב?', ['1 מ\'/ש²', '9.8 מ\'/ש²', '98 מ\'/ש²', '0.98 מ\'/ש²'], 1]
  ],
  CHEMISTRY: [
    ['מה הנוסחה הכימית של מים?', ['CO2', 'O2', 'H2O', 'NaCl'], 2],
    ['מה ה-pH של תמיסה ניטרלית ב-25°C?', ['0', '7', '14', '1'], 1],
    ['מה הסמל הכימי של נתרן?', ['N', 'Na', 'Ne', 'S'], 1]
  ],
  BIOLOGY: [
    ['איפה מתרחשת הפוטוסינתזה בתא צמחי?', ['במיטוכונדריה', 'בכלורופלסט', 'בגרעין', 'בריבוזום'], 1],
    ['איזו מולקולה נושאת את המידע התורשתי?', ['ATP', 'גלוקוז', 'DNA', 'המוגלובין'], 2],
    ['איזה איבר שואב את הדם בגוף?', ['הריאות', 'הלב', 'הכבד', 'הכליות'], 1]
  ],
  ENGLISH: [
    ['She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 1],
    ['What is the opposite of "ancient"?', ['old', 'modern', 'huge', 'quiet'], 1],
    ['The past tense of "write" is:', ['writed', 'wrote', 'written', 'writes'], 1]
  ],
  HEBREW: [
    ['מה צורת הרבים של "ספר"?', ['ספרות', 'ספרים', 'ספרה', 'סופרים'], 1],
    ['מהי מילה נרדפת ל"מהיר"?', ['איטי', 'זריז', 'כבד', 'רחוק'], 1],
    ['באיזה זמן הפועל "אכתוב"?', ['עבר', 'הווה', 'עתיד', 'ציווי'], 2]
  ],
  HISTORY: [
    ['באיזו שנה הוכרזה מדינת ישראל?', ['1947', '1948', '1956', '1967'], 1],
    ['מי היה ראש הממשלה הראשון של ישראל?', ['גולדה מאיר', 'דוד בן-גוריון', 'משה שרת', 'לוי אשכול'], 1],
    ['באיזו שנה הסתיימה מלחמת העולם השנייה?', ['1918', '1939', '1945', '1950'], 2]
  ],
  CS: [
    ['כמה ביטים יש בבייט?', ['4', '8', '16', '32'], 1],
    ['איך כותבים את המספר 5 בבינארי?', ['110', '111', '101', '100'], 2],
    ['איזה מבנה נתונים פועל לפי "נכנס אחרון, יוצא ראשון"?', ['תור', 'מחסנית', 'מערך', 'עץ'], 1]
  ],
  CIVICS: [
    ['כמה חברי כנסת יש?', ['100', '120', '150', '90'], 1],
    ['איזו רשות מחוקקת את החוקים בישראל?', ['הממשלה', 'הכנסת', 'בית המשפט העליון', 'הנשיא'], 1],
    ['מאיזה גיל יש זכות לבחור לכנסת?', ['16', '17', '18', '21'], 2]
  ]
});
const SIDES = Object.freeze(['student', 'pupil']);

function challengeFor(subject) {
  const rows = BANK[subject];
  if (!rows) return null;
  return {
    subject: subject,
    questions: rows.map(function (r) { return { prompt: r[0], options: r[1].slice(), answer: r[2] }; })
  };
}

// answers: one option index per question (a number or a numeric string); anything else is "not answered".
function score(challenge, answers) {
  const qs = (challenge && challenge.questions) || [];
  const list = Array.isArray(answers) ? answers : [];
  const perQuestion = qs.map(function (q, i) {
    const raw = list[i];
    const pick = raw === '' || raw === null || raw === undefined ? NaN : Number(raw);
    return pick === q.answer;
  });
  return { correct: perQuestion.filter(Boolean).length, total: qs.length, perQuestion: perQuestion };
}

function compare(challenge, studentAnswers, pupilAnswers) {
  if (!challenge || !Array.isArray(challenge.questions)) throw new Error('compare needs a challenge from challengeFor');
  const s = score(challenge, studentAnswers);
  const p = score(challenge, pupilAnswers);
  const rows = challenge.questions.map(function (q, i) {
    return { n: i + 1, prompt: q.prompt, answer: q.options[q.answer], student: s.perQuestion[i], pupil: p.perQuestion[i] };
  });
  const both = rows.filter(function (r) { return r.student && r.pupil; }).length;
  const together = rows.filter(function (r) { return !(r.student && r.pupil); }).map(function (r) { return r.n; });
  return { rows: rows, student: s, pupil: p, both: both, together: together, summaryHe: summaryHe(s, p, both, together) };
}

function summaryHe(s, p, both, together) {
  const head = 'סטודנט: ' + s.correct + ' מתוך ' + s.total + ' · תלמיד: ' + p.correct + ' מתוך ' + p.total + '. ';
  const shared = both === 0 ? 'אין שאלה ששניכם ענו עליה נכון.' : both === 1 ? 'שניכם צדקתם בשאלה אחת.' : 'שניכם צדקתם ב-' + both + ' שאלות.';
  const next = together.length
    ? ' כדאי לעבור יחד על ' + (together.length === 1 ? 'שאלה ' : 'שאלות ') + together.join(', ') + '.'
    : ' כל הכבוד - שניכם ענו נכון על הכול.';
  return head + shared + next;
}

module.exports = { BANK, SIDES, challengeFor, score, compare, summaryHe };
