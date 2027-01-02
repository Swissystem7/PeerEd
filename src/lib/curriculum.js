'use strict';
// PeerEd - lesson content: engineering students (mentors) teach children AI (stage 10).
// Three tracks of 12 lessons each, 45 minutes a lesson. Hebrew first; every lesson title
// also has an i18n key (cur.*) translated in lang-he/lang-ar/lang-ru for ar/ru. Content only:
// no child personal data, no network, no clock, no randomness. A group's track is passed in
// by the caller (trackByPair); the module never invents a track for a group it does not know.

const { assertCleanText } = require('./validator.js');
const { AI_TOPIC_KEYS } = require('./attendance.js');

const TRACKS = Object.freeze(['elementary', 'middle', 'high']);
const TRACK_GRADES = Object.freeze({ elementary: Object.freeze([3, 4, 5, 6]), middle: Object.freeze([7, 8, 9]), high: Object.freeze([10, 11, 12]) });
const LESSON_MINUTES = 45;

function lesson(track, index, slug, ...details) {
  const [titleHe, goalsHe, flowHe, activityHe, unpluggedHe, materialsHe, wrapUpHe] = details;
  return Object.freeze({
    id: track + '-' + slug, track, index,
    titleKey: 'cur.' + track + '.' + slug, titleHe,
    goalsHe: Object.freeze(goalsHe.slice()),
    flowHe: Object.freeze(flowHe.map((f) => Object.freeze({ minutes: f[0], stepHe: f[1] }))),
    activityHe, unpluggedHe,
    materialsHe: Object.freeze(materialsHe.slice()),
    wrapUpHe: Object.freeze(wrapUpHe.slice())
  });
}

const ELEMENTARY = Object.freeze([
  lesson('elementary', 0, 'what-is-ai', 'מה זו בינה מלאכותית?',
    ['להבחין בין מכונה רגילה למכונה שלומדת', 'לתת דוגמה אחת של בינה מלאכותית מהבית'],
    [[5, 'פתיחה: מציגים שני חפצים ושואלים מה ההבדל בין מנורה למצלמה שמזהה פנים'], [10, 'הסבר קצר עם כרטיסיות: מכונה פועלת לפי הוראות, מכונה לומדת מדוגמאות'], [20, 'פעילות: משחק מיון - התלמידים ממיינים כרטיסיות למשימה שמכונה יודעת ולמשימה שלא'], [10, 'סיכום ושאלות הבנה בזוגות']],
    'משחק מיון כרטיסיות: כל זוג ממיין משימות ומנמק בקול.',
    'בלי מחשב: התלמידים הם המכונה - אחד נותן הוראות מדויקות והשני מבצע בדיוק, ומגלים למה הוראות מעורפלות נכשלות.',
    ['כרטיסיות משימות', 'לוח וטוש'],
    ['מה ההבדל בין הוראה לדוגמה?', 'איזו משימה הייתם מלמדים מכונה קודם?']),
  lesson('elementary', 1, 'learn-examples', 'למידה מדוגמאות',
    ['להבין שמכונה לומדת מהרבה דוגמאות', 'להבחין בין דוגמה טובה לרועשת'],
    [[5, 'פתיחה: מראים תמונה אחת של חתול ושואלים אם מספיקה דוגמה אחת'], [10, 'הסבר: מלמדים מכונה עם עשר דוגמאות ומסבירים למה צריך הרבה'], [20, 'פעילות: מאמנים בן זוג - מראים כרטיסי צורות והוא מנחש את הכלל'], [10, 'סיכום: מה קורה כשכל הדוגמאות דומות מדי']],
    'אימון בזוגות: מדריך כרטיסים מלמד כלל סודי ובן הזוג מנחש, ואז מחליפים תפקידים.',
    'אותה פעילות בכרטיסי נייר בלבד, בלי מסך: הכלל הסודי כתוב על פתק מקופל.',
    ['כרטיסי צורות', 'פתקי כלל'],
    ['למה דוגמה אחת לא מספיקה?', 'מהי דוגמה שמבלבלת מכונה?']),
  lesson('elementary', 2, 'image-recognition', 'זיהוי תמונות ודפוסים',
    ['להבין איך מכונה מזהה תמונה לפי חלקים ודפוסים', 'להסביר למה זיהוי לפעמים טועה'],
    [[5, 'פתיחה: מנחשים חפץ מתמונה חתוכה לחלקים'], [10, 'הסבר: מכונה מחפשת קצוות, צורות וצבעים ואז מנחשת'], [20, 'פעילות: מציירים אותה חיה בסגנונות שונים ובודקים אם הכיתה מזהה'], [10, 'סיכום: מתי הזיהוי נכשל - חושך, הסתרה, זווית מוזרה']],
    'ציור ובדיקה: כל תלמיד מצייר חיה והכיתה מנחשת, עם רמזים מהחלקים.',
    'בלי מחשב: משחק עשרים שאלות על תמונה מוסתרת - שואלים רק על חלקים ודפוסים.',
    ['דפי ציור', 'תמונות חתוכות מודפסות'],
    ['איך מכונה יודעת שזה חתול?', 'מתי גם אנחנו טועים בזיהוי?']),
  lesson('elementary', 3, 'chatbots', 'צ׳אטבוטים ושיחה עם מכונה',
    ['להבין שצ׳אטבוט בונה תשובה ממילים ולא חושב כמו אדם', 'לנסח שאלה ברורה למכונה'],
    [[5, 'פתיחה: קוראים שיחה מצחיקה עם מכונה ושואלים מה חסר בה'], [10, 'הסבר: המכונה משלימה את המילה הבאה הסבירה, בלי להבין באמת'], [20, 'פעילות: משחק השלמת משפטים שרשרת - בונים סיפור מילה אחרי מילה כמו מכונה'], [10, 'סיכום: למה תשובת מכונה יכולה להישמע בטוחה וגם לטעות']],
    'סיפור שרשרת: כל תלמיד מוסיף מילה אחת סבירה, ומקבלים סיפור מפתיע.',
    'בלי מחשב: אחד משחק מכונה ועונה רק מהשלמת המילה הסבירה, והשאר מנסים לבלבל אותו בנימוס.',
    ['כרטיסי משפט פתיחה'],
    ['האם המכונה מבינה את הסיפור?', 'איך נשאל שאלה שהמכונה תענה עליה טוב?']),
  lesson('elementary', 4, 'data-bias', 'נתונים והוגנות',
    ['להבין שמכונה לומדת ממה שמראים לה', 'לזהות אימון לא הוגן שמפספס קבוצה שלמה'],
    [[5, 'פתיחה: מלמדים כלל רק מדוגמאות של ילדים ושואלים מה עם מבוגרים'], [10, 'הסבר: אם הדוגמאות חד-צדדיות, המכונה תטעה על מי שלא הראה לה'], [20, 'פעילות: בונים ערכת אימון הוגנת ולא הוגנת לציור דמויות ומשווים תוצאות ניחוש'], [10, 'סיכום: הוגנות מתחילה במי שמראים למכונה']],
    'בניית ערכות: שתי קבוצות בונות דוגמאות שונות ובודקות זו את זו.',
    'בלי מחשב: קופסת דוגמאות מנייר - מוציאים דוגמאות חד-צדדיות ורואים את הניחוש מוטה.',
    ['כרטיסי דמויות', 'שתי קופסאות'],
    ['למי המכונה תטעה אם לא הראו לה אותו?', 'איך עושים אימון הוגן יותר?']),
  lesson('elementary', 5, 'safety-privacy', 'בטיחות ופרטיות',
    ['לזהות מה לא משתפים עם מכונה או ברשת', 'לנסח כלל בטיחות אחד למשפחה'],
    [[5, 'פתיחה: ממיינים כרטיסי מידע למה שמותר ומה שאסור לשתף'], [10, 'הסבר: מכונה שומרת מה שכותבים לה, ולכן לא כותבים פרטים אישיים'], [20, 'פעילות: בונים שלט כללי בטיחות לכיתה עם ציורים'], [10, 'סיכום ובחירת הכלל החשוב ביותר בהצבעה']],
    'מיון כרטיסים ובניית שלט כיתתי משותף.',
    'בלי מחשב: משחק תפקידים - מה עונים למכונה ששואלת שאלה אישית מדי.',
    ['כרטיסי מידע', 'דף גדול וטושים'],
    ['מה לעולם לא נכתוב למכונה?', 'למי מספרים אם משהו מרגיש לא בטוח?']),
  lesson('elementary', 6, 'creative-ai', 'יצירה עם בינה מלאכותית',
    ['להבין שמכונה יכולה לעזור ליצור אבל הרעיון שלנו', 'לבנות יצירה משותפת אדם ומכונה בדמיון'],
    [[5, 'פתיחה: משלימים ציור חצי גמור של חבר ושואלים מי היוצר'], [10, 'הסבר: מכונה מציעה המשכים, והאדם בוחר ועורך'], [20, 'פעילות: סיפור מאויר בזוגות - אחד מציע שלושה המשכים והשני בוחר וממשיך'], [10, 'סיכום: למה הבחירה האנושית היא היצירה']],
    'סיפור מאויר בזוגות עם בחירת המשכים.',
    'בלי מחשב: קוביית רעיונות - מטילים ובונים המשך לסיפור לפי הפאה שיצאה.',
    ['דפים', 'צבעים', 'קובייה'],
    ['מי יצר את הסיפור, המציע או הבוחר?', 'מתי עזרת מכונה היא כבר לא היצירה שלי?']),
  lesson('elementary', 7, 'good-questions', 'שאלות טובות למכונה',
    ['לנסח בקשה ברורה עם פרטים חשובים', 'לשפר בקשה מעורפלת בשני צעדים'],
    [[5, 'פתיחה: מבצעים הוראה מעורפלת וצוחקים מהתוצאה'], [10, 'הסבר: בקשה טובה אומרת מה, למי, באיזה אורך ובאיזה סגנון'], [20, 'פעילות: מתקנים בקשות מעורפלות על כרטיסים עד שהכיתה מבינה בדיוק'], [10, 'סיכום: בודקים בקשה מתוקנת על בן זוג אנושי']],
    'תיקון בקשות על כרטיסים בזוגות.',
    'בלי מחשב: משחק ההוראות המדויקות - מציירים לפי הוראות של חבר בלי לראות את המקור.',
    ['כרטיסי בקשות מעורפלות'],
    ['מה הופך שאלה לברורה?', 'איזה פרט הכי חשוב להוסיף ראשון?']),
  lesson('elementary', 8, 'ai-at-home', 'בינה מלאכותית בבית ובבית הספר',
    ['לזהות בינה מלאכותית במכשירים יומיומיים', 'להחליט מתי עזרת מכונה מתאימה ומתי לא'],
    [[5, 'פתיחה: סופרים כמה מכונות חכמות פגשנו מהבוקר'], [10, 'הסבר: המלצות, ניווט, תרגום ועוזרות קוליות - כולן מנחשות מדוגמאות'], [20, 'פעילות: מצביעים בכרטיסים על מצבים - מכונה עוזרת או עדיף לבד, ומנמקים'], [10, 'סיכום: שיעורי בית ולמידה - מה נשאר שלנו']],
    'הצבעת מצבים עם כרטיסי כן ולא ונימוקים.',
    'בלי מחשב: ציד חפצים חכמים בציור של בית - מסמנים ומסבירים מה כל אחד מנחש.',
    ['כרטיסי הצבעה', 'ציור בית'],
    ['איפה מכונה עוזרת לכם הכי הרבה?', 'מה תמיד תעשו בעצמכם?']),
  lesson('elementary', 9, 'robots-sensors', 'חיישנים ורובוטים חכמים',
    ['להבין שרובוט חש בעזרת חיישנים ומחליט לפי כללים ולמידה', 'לתאר מסלול החלטה של רובוט'],
    [[5, 'פתיחה: צועדים בעיניים עצומות לפי הוראות ושואלים מה חסר'], [10, 'הסבר: חיישן הוא העין והאוזן של הרובוט, והמוח מחליט מה לעשות'], [20, 'פעילות: מנווטים חבר רובוט במסלול מכשולים בהוראות צעד וסיבוב'], [10, 'סיכום: מה רובוט עדיין לא יודע לעשות']],
    'ניווט רובוט אנושי במסלול מכשולים בכיתה.',
    'בלי מחשב: אותה פעילות היא הלא-מחוברת - רובוט הוא תלמיד, בלי שום מסך.',
    ['כיסאות כמכשולים', 'סרט סימון'],
    ['מהו חיישן?', 'איזו החלטה קשה לרובוט?']),
  lesson('elementary', 10, 'truth-check', 'בודקים אם זה אמיתי',
    ['לזהות תמונה או סיפור שמכונה המציאה', 'להשתמש בשתי בדיקות לפני שמאמינים'],
    [[5, 'פתיחה: שתי תמונות, אחת מצוירת ואחת מומצאת, מנחשים איזו'], [10, 'הסבר: מכונות יכולות להמציא תמונות וסיפורים שנשמעים אמיתיים'], [20, 'פעילות: בלשי אמת - מחפשים שלושה רמזים חשודים בתמונות ובסיפורים קצרים'], [10, 'סיכום: שואלים מבוגר ובודקים במקום נוסף לפני שמשתפים']],
    'בלשי אמת בקבוצות: מוצאים רמזים חשודים ומציגים לכיתה.',
    'בלי מחשב: סיפורים מודפסים, אחד אמיתי ואחד מומצא, מחפשים רמזים בטקסט בלבד.',
    ['תמונות מודפסות', 'סיפורים קצרים מודפסים'],
    ['מהו רמז שמשהו מומצא?', 'מה עושים לפני שמשתפים תמונה מפתיעה?']),
  lesson('elementary', 11, 'mini-project', 'מיני-פרויקט סיום: ממציאים עוזר חכם',
    ['לתכנן עוזר חכם שפותר בעיה אמיתית', 'להציג מה העוזר לומד ומה הוא לא ישתף לעולם'],
    [[5, 'פתיחה: נזכרים בכל השיעורים ובוחרים בעיה אחת מהכיתה'], [15, 'תכנון בזוגות: מציירים את העוזר, מה הוא חש, ומאילו דוגמאות ילמד'], [15, 'בניית כרזה: שם, ציור, שלושה כללי הוגנות ובטיחות'], [10, 'הצגות קצרות ושאלה אחת מכל זוג למציגים']],
    'בניית כרזת עוזר חכם והצגה לכיתה.',
    'בלי מחשב: כל הפרויקט על נייר - כרזה, ציור וכללים, בלי מסכים בכלל.',
    ['דפים גדולים', 'טושים וצבעים'],
    ['איזו בעיה העוזר שלכם פותר?', 'מאילו דוגמאות הוא ילמד כדי להיות הוגן?'])
]);

const MIDDLE = Object.freeze([
  lesson('middle', 0, 'what-is-ai', 'מה זו בינה מלאכותית ולמידת מכונה',
    ['להבחין בין תוכנה מבוססת כללים למודל שלמד מנתונים', 'לתאר מחזור אימון: נתונים, אימון, בדיקה'],
    [[5, 'פתיחה: שני פתרונות לאותה בעיה - כללים ידניים מול למידה מדוגמאות'], [12, 'הסבר: מודל, נתוני אימון וטעות - איך מודל משתפר מהרבה ניסיונות'], [18, 'פעילות: ממיינים מערכות מוכרות לכללים או ללמידה ומנמקים'], [10, 'סיכום: מתי כללים עדיפים ומתי למידה']],
    'מיון מערכות ונימוק בקבוצות, עם הגנה על בחירה אחת מול הכיתה.',
    'בלי מחשב: בניית מסווג אנושי - כללים כתובים על לוח מול ניחוש מדוגמאות בכרטיסים.',
    ['כרטיסי מערכות', 'לוח'],
    ['מה ההבדל בין כלל למודל?', 'מתי לא הייתם סומכים על למידה?']),
  lesson('middle', 1, 'training-data', 'למידה מדוגמאות ונתוני אימון',
    ['להסביר אימון, אימות ובדיקה ומהי התאמת-יתר בפשטות', 'לבנות ערכת דוגמאות מאוזנת למשימה'],
    [[5, 'פתיחה: מודל שנבחן על אותן שאלות שלמד - למה זה לא הוגן'], [12, 'הסבר: חלוקת נתונים לאימון ובדיקה, וטעויות משני הסוגים'], [18, 'פעילות: בונים ערכת אימון למסווג ציורים ומחליפים ערכות לבדיקה צולבת'], [10, 'סיכום: מה ערכת בדיקה טובה חייבת להכיל']],
    'בניית ערכות אימון ובדיקה צולבת בין קבוצות.',
    'בלי מחשב: כרטיסי ציור וטבלת רישום ניחושים על נייר, עם ספירת טעויות ידנית.',
    ['כרטיסי ציור', 'טבלאות רישום'],
    ['למה בודקים על דוגמאות חדשות?', 'איך נראית ערכת אימון גרועה?']),
  lesson('middle', 2, 'image-recognition', 'זיהוי תמונות ורשתות עצביות',
    ['לתאר בשכבות איך רשת מזהה תמונה מקצוות לצורות לאובייקט', 'להסביר טעות זיהוי אחת ולתקן בדוגמאות'],
    [[5, 'פתיחה: מזהים תמונה שמתגלה שכבה אחרי שכבה'], [12, 'הסבר: שכבות של מאפיינים - קווים, צורות, חלקים, וציון ביטחון'], [18, 'פעילות: צוות אחד בונה רמזי שכבות והשני מנחש, ואז מנתחים טעות'], [10, 'סיכום: ביטחון גבוה הוא לא הוכחה לנכונות']],
    'משחק שכבות רמזים וניתוח טעויות בזוגות צוותים.',
    'בלי מחשב: תמונות מודפסות בחיתוכים הולכים וגדלים, ורישום שלב הניחוש הנכון.',
    ['תמונות מודפסות בשכבות'],
    ['מה רואה השכבה הראשונה של רשת?', 'למה ביטחון גבוה עדיין יכול לטעות?']),
  lesson('middle', 3, 'llm-chatbots', 'מודלי שפה וצ׳אטבוטים',
    ['להסביר חיזוי המילה הבאה והקשרה בשפה פשוטה', 'לזהות הזיה של מודל ולהצליב עם מקור נוסף'],
    [[5, 'פתיחה: מנחשים את המילה הבאה במשפטים ורואים כמה אפשרויות סבירות יש'], [12, 'הסבר: אימון על המון טקסט, חיזוי הסתברותי, ולמה נוצרות הזיות'], [18, 'פעילות: מחבר שרשרת - ממשיכים טקסט כמו מודל, ואז בודקים עובדה אחת שהמציא'], [10, 'סיכום: כלל אצבע - מודל הוא מקור ראשון, לא מקור אחרון']],
    'המשכת טקסט כמו מודל ובדיקת עובדות מומצאות.',
    'בלי מחשב: משחק חיזוי מילה הבאה על לוח, עם הצבעה על ההמשך הסביר ביותר.',
    ['לוח', 'דפי טקסט קצרים'],
    ['מה המודל באמת עושה כשהוא עונה?', 'איך תפסנו הזיה אחת היום?']),
  lesson('middle', 4, 'prompting-verify', 'הנחיות יעילות ובדיקת תשובות',
    ['לנסח הנחיה עם מטרה, הקשר, פורמט ודוגמה', 'לאמת תשובת מודל בשני מקורות בלתי תלויים'],
    [[5, 'פתיחה: אותה שאלה בשתי ניסוחים ותוצאות שונות לגמרי'], [12, 'הסבר: מבנה הנחיה טובה - תפקיד, משימה, אילוצים, פורמט פלט'], [18, 'פעילות: משפרים הנחיות חלשות על כרטיסים ומשווים תשובות אנושיות לתשובות מודל בדמיון'], [10, 'סיכום: רשימת בדיקת אימות לפני שמשתמשים בתשובה']],
    'סדנת שיפור הנחיות על כרטיסים בזוגות.',
    'בלי מחשב: בן זוג משחק מודל צייתן ופשוטו כמשמעו - הנחיה מעורפלת נכשלת מיד.',
    ['כרטיסי הנחיות'],
    ['איזה חלק בהנחיה שינה הכי הרבה?', 'מהי בדיקת האימות הראשונה שלכם?']),
  lesson('middle', 5, 'data-bias', 'נתונים, הטיה והוגנות',
    ['להסביר הטיית נתונים, הטיית תוויות ומדידת פער בין קבוצות', 'להציע תיקון אחד לנתונים ואחד לבדיקה'],
    [[5, 'פתיחה: מודל שלמד רק מקבוצה אחת נבחן על אחרת - צופים בפער'], [12, 'הסבר: מאיפה הטיה נכנסת - איסוף, תיוג, ומי חסר בנתונים'], [18, 'פעילות: חוקרים טבלת תוצאות קטנה, מוצאים פער ומציעים תיקון'], [10, 'סיכום: הוגנות נמדדת בתוצאות לפי קבוצות, לא בכוונות']],
    'חקירת טבלת תוצאות וכתיבת המלצת תיקון.',
    'בלי מחשב: טבלה מודפסת וספירת תאים ידנית בשני צבעים.',
    ['טבלאות מודפסות', 'טושים בשני צבעים'],
    ['איפה נכנסה ההטיה בדוגמה?', 'איך הייתם מודדים שהתיקון עבד?']),
  lesson('middle', 6, 'deepfakes-verify', 'זיופים עמוקים ואימות מידע',
    ['לזהות סימני זיוף בתמונה, בקול ובסרטון', 'ליישם בדיקת מקור, הקשר ואישוש צולב'],
    [[5, 'פתיחה: שתי כותרות מפתיעות - מה בודקים לפני שמשתפים'], [12, 'הסבר: איך נוצר זיוף עמוק ולמה העין כבר לא מספיקה'], [18, 'פעילות: תחנות אימות - כל קבוצה מאמתת פריט אחר ומדווחת ודאות ורמזים'], [10, 'סיכום: שיתוף הוא פעולה - עוצרים כשלא בטוחים']],
    'תחנות אימות בקבוצות עם דיווח ודאות מנומק.',
    'בלי מחשב: פריטים מודפסים בלבד - בודקים מקור, תאריך והקשר על הנייר.',
    ['פריטים מודפסים לאימות'],
    ['מהו סימן הזיוף הכי אמין שמצאתם?', 'מתי נכון לא לשתף גם אם זה נראה אמיתי?']),
  lesson('middle', 7, 'privacy-safety', 'פרטיות ובטיחות בעידן הבינה המלאכותית',
    ['למפות אילו נתונים שירות אוסף ולמה', 'לנסח מדיניות אישית: מה לא מזינים למודל לעולם'],
    [[5, 'פתיחה: מה מודל יכול לזכור משיחה אחת תמימה'], [12, 'הסבר: הזנת נתונים לאימון, הרשאות, ומחיקה - מה בשליטתנו ומה לא'], [18, 'פעילות: בונים תווית פרטיות לשירות דמיוני - אוסף, שומר, משתף, מוחק'], [10, 'סיכום: שלושה קווים אדומים אישיים שכל אחד כותב לעצמו']],
    'בניית תווית פרטיות לשירות דמיוני בקבוצות.',
    'בלי מחשב: כרטיסי תרחישים - ממיינים מה מזינים ומה לא, ומנמקים.',
    ['כרטיסי תרחישים', 'דפי תווית'],
    ['מה לא תזינו למודל לעולם?', 'איך יודעים אם שירות מוחק באמת?']),
  lesson('middle', 8, 'ai-creativity', 'בינה מלאכותית ויצירה',
    ['להבחין בין יצירה, עריכה וייצור המוני בעזרת מודל', 'להפיק יצירה עם קרדיט הוגן לתהליך'],
    [[5, 'פתיחה: מי חתום על יצירה שהמודל הציע ואדם ערך'], [12, 'הסבר: מודלים יוצרים מהמשכים סטטיסטיים של יצירות קודמות - וזכויות וקרדיט'], [18, 'פעילות: יוצרים סיפור או כרזה עם שלבי הצעה, בחירה ועריכה מתועדים'], [10, 'סיכום: מתי שימוש במודל פוגע בלמידה שלנו']],
    'יצירה מתועדת-שלבים בזוגות: הצעה, בחירה, עריכה.',
    'בלי מחשב: מגזין גזירי משפטים - מרכיבים סיפור מגזרים כמו מודל ובוחרים עריכה.',
    ['גזירי משפטים מודפסים', 'דפים וצבעים'],
    ['מי היוצר כשמודל מציע ואדם בוחר?', 'איך נותנים קרדיט הוגן?']),
  lesson('middle', 9, 'ai-society-work', 'בינה מלאכותית, עבודה וחברה',
    ['למפות מטלות במקצוע שמודל משנה ומטלות שנשארות אנושיות', 'לטעון בעד ונגד אוטומציה של מטלה אחת'],
    [[5, 'פתיחה: מקצוע אחד על הלוח - אילו מטלות שלו משתנות'], [12, 'הסבר: אוטומציה של מטלות, לא של מקצועות שלמים, ומקצועות חדשים שנוצרים'], [18, 'פעילות: דיבייט קצר - כל קבוצה טוענת צד אחר על מטלה שבחרה'], [10, 'סיכום: מיומנות אנושית אחת להשקיע בה']],
    'דיבייט מטלות בקבוצות עם שופטי כיתה.',
    'בלי מחשב: כרטיסי מטלות מקצוע על נייר - ממיינים למשתנה, נשאר, וחדש.',
    ['כרטיסי מטלות'],
    ['מטלה שהשתנתה, או מקצוע שלם?', 'באיזו מיומנות אנושית תשקיעו?']),
  lesson('middle', 10, 'ethics-responsibility', 'אתיקה: מי אחראי כשהמכונה טועה',
    ['לנתח תרחיש נזק: מפתח, מפעיל, משתמש ונתונים', 'לנסח כלל אחריות אחד למערכת בית-ספרית'],
    [[5, 'פתיחה: תרחיש קצר - מודל טעה ומישהו נפגע, מי אשם'], [12, 'הסבר: אחריות מבוזרת, פיקוח אנושי, וזכות ערעור על החלטת מכונה'], [18, 'פעילות: בית דין כיתתי - טוענים תפקידים שונים על אותו תרחיש'], [10, 'סיכום: כלל זהב - החלטה חשובה תמיד עם אדם אחראי וערעור']],
    'בית דין כיתתי על תרחיש נזק.',
    'בלי מחשב: כרטיסי תפקידים ותרחיש מודפס, בלי מסכים.',
    ['כרטיסי תפקידים', 'תרחיש מודפס'],
    ['מי אחראי כשהמודל טועה?', 'מהו כלל האחריות שלכם?']),
  lesson('middle', 11, 'mini-project', 'מיני-פרויקט סיום: פותרים בעיה עם בינה מלאכותית',
    ['להגדיר בעיה, קהל ונתונים לפרויקט צוותי', 'להציג סיכונים, הוגנות ובדיקת אימות בתוכנית'],
    [[5, 'פתיחה: בוחרים בעיה אמיתית מבית הספר או מהשכונה'], [15, 'תכנון: בעיה, קהל, אילו נתונים צריך, ואיך נאמן ונבדוק'], [15, 'בניית מצגת או כרזה: פתרון, סיכוני הוגנות ופרטיות, ותוכנית אימות'], [10, 'הצגות ושאלות - כל צוות מקבל שאלת אתיקה אחת']],
    'תכנון ובניית מצגת פרויקט בצוותים.',
    'בלי מחשב: כל הפרויקט ככרזה על נייר, כולל תוכנית הנתונים והאימות.',
    ['דפים גדולים', 'טושים'],
    ['איזו בעיה הפרויקט פותר ולמי?', 'מהו הסיכון הכי גדול בתוכנית שלכם?'])
]);

const HIGH = Object.freeze([
  lesson('high', 0, 'how-models-learn', 'איך מודל לומד: טעות, תיקון, ושוב',
    ['להסביר מהו הפסד ומה משתנה באימון', 'לאמן ביד מודל עם פרמטר אחד ולראות מה קורה כשהצעד גדול מדי'],
    [[5, 'פתיחה: משחק ניחוש מספר עם רמז של כמה וגבוה או נמוך'], [12, 'הסבר: פרמטרים, הפסד, וצעד קטן בכיוון שמקטין את הטעות'], [18, 'פעילות: מאמנים ביד מודל של מחירי גלידה, קודם בצעד 1 ואז בצעד 4'], [10, 'סיכום: מה המודל יודע אחרי האימון, ומה הוא לא יודע']],
    'אימון ידני של מודל עם פרמטר אחד, בטבלה ובגרף.',
    'בלי מחשב: טבלה על נייר, חישוב טעות ממוצעת וגרף ביד.',
    ['דף נתונים', 'נייר משבצות', 'מחשבון'],
    ['מהו הפסד ומה עושים איתו?', 'מה קורה כשהצעד גדול מדי?']),
  lesson('high', 1, 'train-test', 'אימון, מבחן והתאמת יתר',
    ['להבחין בין אימון, אימות ומבחן', 'לאבחן התאמת יתר, התאמת חסר ודליפת מידע'],
    [[5, 'פתיחה: שלושה תלמידים, שני ציונים לכל אחד, מי שינן ומי הבין'], [12, 'הסבר: חלוקת נתונים, הפער בין אימון לאימות, ודליפה'], [18, 'פעילות: מאבחנים שלושה מודלים ומסבירים שלוש דליפות'], [10, 'סיכום: איזה מודל היינו מפעילים ולמה']],
    'אבחון מודלים ודליפות לפי כרטיסים, בזוגות.',
    'בלי מחשב: כל הכרטיסים על נייר, והחישוב הוא חיסור אחד.',
    ['כרטיסי מודלים', 'כרטיסי דליפה'],
    ['מה הייתם מנסים לכל אחד מהמודלים החלשים?', 'למה פותחים את ערכת המבחן רק פעם אחת?']),
  lesson('high', 2, 'metrics', 'כש-95 אחוז הצלחה לא אומרים כלום',
    ['לחשב דיוק סימון וכיסוי מטבלה', 'לבחור מדד לפי הטעות החמורה יותר'],
    [[5, 'פתיחה: מסנן זבל שצודק ב-95 אחוז ולא עושה כלום'], [12, 'הסבר: ארבע תוצאות אפשריות, דיוק סימון וכיסוי'], [18, 'פעילות: ממלאים טבלה, מחשבים, ומתאימים מדד לארבעה מצבים'], [10, 'סיכום: מי צריך להחליט איזו טעות עדיפה']],
    'חישוב מדדים למסנן זבל והתאמת מדד למצב מהחיים.',
    'בלי מחשב: מציירים עיגולים, צובעים וסופרים.',
    ['טבלה ריקה', 'טושים בשני צבעים'],
    ['למה 95 אחוז הצלחה יכולים להיות חסרי ערך?', 'מה קורה לשני המדדים כשמסמנים יותר?']),
  lesson('high', 3, 'neural-net', 'נוירון על דף נייר',
    ['לחשב פלט של נוירון אחד', 'להסביר למה צריך שכבות'],
    [[5, 'פתיחה: איך מחליטים אם לצאת, ומה דוחף בעד ונגד'], [12, 'הסבר: קלט, משקל, הטיה, סף, ושכבות'], [18, 'פעילות: מחשבים ארבעה מקרים, משנים משקל, ומנסים לבנות XOR'], [10, 'סיכום: מה נוירון אחד לא יכול']],
    'חישוב נוירון ביד ושינוי משקלים עד שההחלטה משתנה.',
    'בלי מחשב: תלמידים הם הקלטים, מחזיקים שלט משקל, והכיתה מחברת.',
    ['דף משקלים', 'שלטים'],
    ['מה אומר משקל של קלט?', 'למה צריך יותר משכבה אחת?']),
  lesson('high', 4, 'language-models', 'בונים מודל שפה מחמישה משפטים',
    ['לבנות טבלת המשכים ולחשב סיכויים', 'להסביר למה משפט סביר הוא לא בהכרח נכון'],
    [[5, 'פתיחה: מה צריך לספור כדי לבנות מודל שפה בלי מחשב'], [12, 'הסבר: טוקנים, סיכויים, תשומת לב והגרלה'], [18, 'פעילות: סופרים, מטילים קובייה וכותבים משפטים חדשים'], [10, 'סיכום: אילו משפטים לא היו באוסף, ומי מהם נכון']],
    'בניית מודל המילה הבאה מאוסף קטן ויצירת משפטים בהגרלה.',
    'בלי מחשב: דף, עיפרון וקובייה הם כל המודל.',
    ['דף חמישה משפטים', 'קובייה'],
    ['איך מחשבים את הסיכוי למילה הבאה?', 'במה מודל גדול שונה ובמה הוא דומה?']),
  lesson('high', 5, 'hallucinations', 'למה מודלים ממציאים ואיך תופסים',
    ['להסביר שתי סיבות להמצאות', 'להפעיל נוהל בדיקה של חמישה צעדים'],
    [[5, 'פתיחה: מקרה אמיתי של פסקי דין שלא היו'], [12, 'הסבר: פרטים נדירים, ותמריץ לנחש'], [18, 'פעילות: מדרגים ארבע טענות לפי סיכוי ונזק ובודקים שתיים'], [10, 'סיכום: מה כותבים בעבודה על מה שנבדק']],
    'דירוג טענות ובדיקה במקור ראשון.',
    'בלי מחשב: בודקים בספרי לימוד ובאנציקלופדיה, או מתכננים את הבדיקה בלבד.',
    ['כרטיסי טענות', 'דף נוהל'],
    ['באילו פרטים כדאי לחשוד במיוחד?', 'מה בודקים כשפותחים מקור?']),
  lesson('high', 6, 'prompt-tutor', 'הופכים מודל למורה ולא למעתיק',
    ['לכתוב הנחיה כמפרט ולבדוק אותה', 'להבחין בין עזרה ללמידה לבין העתקה'],
    [[5, 'פתיחה: מה ההבדל בין חבר שמסביר לחבר שנותן להעתיק'], [12, 'הסבר: תפקיד, מטרה, גבולות, דוגמה, ובדיקה אחרי כל שינוי'], [18, 'פעילות: כותבים מפרט למורה ומנסים לשבור אותו בשלוש בדיקות'], [10, 'סיכום: הכלל האישי שלי לשימוש בלימודים']],
    'סדנת מפרט בזוגות, עם טבלת גרסאות.',
    'בלי מחשב: בן הזוג משחק מודל צייתן ומילולי.',
    ['דף מפרט', 'טבלת גרסאות'],
    ['איך יודעים שהנחיה אחת טובה מאחרת?', 'מה הכלל שלכם לשימוש בלימודים?']),
  lesson('high', 7, 'bias-audit', 'ביקורת הוגנות עם מחשבון',
    ['לחשב פער בין קבוצות בשני מדדים', 'לנמק איזו הגדרה של הוגנות מתאימה למצב'],
    [[5, 'פתיחה: לא הכנסנו את הקבוצה לנתונים, אז אנחנו הוגנים?'], [12, 'הסבר: מאפיינים מחליפים, ושתי הגדרות של הוגנות'], [18, 'פעילות: מבקרים מערכת מלגות מומצאת וכותבים המלצה'], [10, 'סיכום: מי צריך להחליט מה הוגן']],
    'ביקורת על טבלת מלגות מומצאת וכתיבת המלצה של שלוש שורות.',
    'בלי מחשב: טבלה מודפסת ומחשבון.',
    ['טבלת מלגות', 'מחשבון'],
    ['למה מחיקת עמודת הקבוצה לא מספיקה?', 'איזה מדד מתאים למלגה ולמה?']),
  lesson('high', 8, 'provenance', 'מאיפה זה הגיע: זיופים ומקורות',
    ['לבדוק פריט בקריאה לרוחב', 'להסביר מה רישום מקור דיגיטלי אומר ומה לא'],
    [[5, 'פתיחה: שלושים שניות לפריט אחד, על מה הסתכלתם'], [12, 'הסבר: קריאה לרוחב, הקשר מטעה, ורישום מקור וגבולותיו'], [18, 'פעילות: נותנים לארבעה פריטים מקום בסולם ומנמקים'], [10, 'סיכום: מתי נכון לומר לא ידוע']],
    'דירוג פריטים בסולם של ודאות עם ראיה לכל דירוג.',
    'בלי מחשב: פריטים מתוארים על כרטיסים, ומתכננים איזו בדיקה הייתה עוזרת.',
    ['כרטיסי פריטים', 'סולם ודאות'],
    ['מה רישום מקור מספר לנו?', 'למה יוצאים מהדף במקום לבחון את התמונה?']),
  lesson('high', 9, 'data-rights', 'נתונים בלי שם, ועדיין אני',
    ['למצוא בטבלה אנונימית שורות שמזהות אדם', 'לנסח ארבע שאלות לפני שמוסרים מידע'],
    [[5, 'פתיחה: טבלה בלי שמות, ומישהו שיודע פרט אחד'], [12, 'הסבר: שילוב פרטים, איסוף מועט, מטרה, זמן והסכמה'], [18, 'פעילות: סופרים שורות יחידות ומשנים את הטבלה כך שתגן'], [10, 'סיכום: מה הפסדנו בדיוק ומה הרווחנו בפרטיות']],
    'חיפוש שורות יחידות בטבלה מומצאת ותיקון שלה.',
    'בלי מחשב: הטבלה על נייר וצובעים שורות יחידות.',
    ['טבלה מומצאת', 'טוש מדגיש'],
    ['אילו שני פרטים יחד מזהים מישהו בטבלה?', 'מה שואלים שירות לפני שמוסרים לו מידע?']),
  lesson('high', 10, 'accountability', 'מי אחראי כשמערכת מחליטה',
    ['לדרג מערכות לפי סיכון לאדם', 'לתכנן בקרה אנושית שהיא יותר מחותמת'],
    [[5, 'פתיחה: החברה אומרת שהבוט אחראי לעצמו'], [12, 'הסבר: מדרגות סיכון, בקרה אנושית אמיתית וזכות ערעור'], [18, 'פעילות: מסדרים חמש מערכות וכותבים כרטיס בקרה לשתיים'], [10, 'סיכום: איפה כדאי להאט בכוונה']],
    'סידור מערכות לפי סיכון וכתיבת כרטיס בקרה.',
    'בלי מחשב: כרטיסי מערכות על שולחן, ודיון.',
    ['כרטיסי מערכות', 'דף כרטיס בקרה'],
    ['האם מערכת יכולה להיות אחראית לעצמה?', 'מה הופך אדם בלולאה לבקרה אמיתית?']),
  lesson('high', 11, 'teach-it', 'שיעור סיום: עכשיו אתם מלמדים',
    ['לבנות שיעור AI של עשר דקות לילדים צעירים', 'להעביר אותו, לקבל משוב ולתקן'],
    [[5, 'פתיחה: רעיון אחד שילד צעיר צריך לדעת'], [15, 'תכנון: משפט אחד בסוף, פעילות, שתי שאלות וכלל בטיחות'], [15, 'ניסוי: מעבירים לזוג אחר, מקבלים ציון ומתקנים דבר אחד'], [10, 'סיכום: מה למדנו על הנושא כשלימדנו אותו']],
    'בנייה והעברה של שיעור קצר, עם מחוון של ארבעה מדדים.',
    'בלי מחשב: השיעור כולו בנוי על משחק וכרטיסים.',
    ['דף תכנון', 'מחוון'],
    ['מה המשפט שהילד יאמר בסוף?', 'מה תיקנתם אחרי הניסיון?'])
]);

const BY_TRACK = Object.freeze({ elementary: ELEMENTARY, middle: MIDDLE, high: HIGH });
const ALL_LESSONS = Object.freeze(ELEMENTARY.concat(MIDDLE, HIGH));

function assertTrack(track) {
  if (TRACKS.indexOf(track) === -1) throw new Error('invalid track: expected elementary, middle or high');
  return track;
}
function trackForGrade(grade) {
  if (!Number.isInteger(grade)) throw new Error('invalid grade: expected an integer 3..12');
  if (grade >= 3 && grade <= 6) return 'elementary';
  if (grade >= 7 && grade <= 9) return 'middle';
  if (grade >= 10 && grade <= 12) return 'high';
  throw new Error('invalid grade: expected an integer 3..12');
}
function lessonsForTrack(track) { return BY_TRACK[assertTrack(track)]; }
function isValidLessonIndex(index, max) {
  if (!Number.isInteger(index)) return false;
  return index >= 0 && index < max;
}

function getLesson(track, index) {
  const list = lessonsForTrack(track);
  if (!isValidLessonIndex(index, list.length)) {
    throw new Error('invalid lesson index for track ' + track);
  }
  return list[index];
}
function lessonById(id) {
  const found = ALL_LESSONS.find((l) => l.id === id);
  if (!found) throw new Error('unknown lesson id');
  return found;
}
function flowMinutes(lesson) { return lesson.flowHe.reduce((sum, f) => sum + f.minutes, 0); }

function isValidMinutes(m) {
  return Number.isInteger(m) && m > 0;
}

function assertValidFlowStep(f) {
  if (!f || !isValidMinutes(f.minutes)) {
    throw new Error('invalid lesson: flowHe');
  }
  if (typeof f.stepHe !== 'string' || f.stepHe.trim() === '') {
    throw new Error('invalid lesson: flowHe');
  }
}

function parseFlowStep(f, i) {
  assertValidFlowStep(f);
  const cut = f.stepHe.indexOf(': ');
  const hasTitle = cut > 0 && cut <= 28;
  return Object.freeze({
    minutes: f.minutes,
    titleHe: hasTitle ? f.stepHe.slice(0, cut) : 'שלב ' + (i + 1),
    bodyHe: hasTitle ? f.stepHe.slice(cut + 2) : f.stepHe
  });
}

function hasFlowSteps(lesson) {
  return Boolean(lesson && Array.isArray(lesson.flowHe) && lesson.flowHe.length > 0);
}

// The 45-minute flow as timeline steps for the lesson screen: a short title, the
// duration and the body of each step. Steps are written "title: body"; a step
// without that prefix keeps its whole text as the body under a numbered title.
function flowTimeline(lesson) {
  if (!hasFlowSteps(lesson)) {
    throw new Error('invalid lesson: flowHe');
  }
  return Object.freeze(lesson.flowHe.map(parseFlowStep));
}

function resolveTrack(trackByPair, pairIndex) {
  let track;
  if (typeof trackByPair === 'function') track = trackByPair(pairIndex);
  else if (trackByPair && typeof trackByPair === 'object') track = trackByPair[pairIndex];
  if (track === undefined || track === null) throw new Error('missing track for pair ' + pairIndex);
  return assertTrack(track);
}
function sessionOrderKey(s) {
  return [Number.isInteger(s.week) ? s.week : 0, typeof s.slot === 'string' ? s.slot : '', typeof s.date === 'string' ? s.date : ''];
}

function isValidPairIndex(idx) {
  return Number.isInteger(idx) && idx >= 0;
}

function assertValidSessionList(list) {
  for (let i = 0; i < list.length; i += 1) {
    const s = list[i];
    if (!s || !isValidPairIndex(s.pairIndex)) {
      throw new Error('invalid session: pairIndex');
    }
  }
}

function groupSessionIndexesByPair(list) {
  const byPair = new Map();
  for (let i = 0; i < list.length; i += 1) {
    const pIdx = list[i].pairIndex;
    let arr = byPair.get(pIdx);
    if (!arr) {
      arr = [];
      byPair.set(pIdx, arr);
    }
    arr.push(i);
  }
  return byPair;
}

function compareSessionOrders(sA, sB, idxA, idxB) {
  const ka = sessionOrderKey(sA);
  const kb = sessionOrderKey(sB);
  for (let k = 0; k < ka.length; k += 1) {
    if (ka[k] < kb[k]) return -1;
    if (ka[k] > kb[k]) return 1;
  }
  return idxA - idxB;
}

function assignTrackLessons(indexes, ctx, out) {
  const { list, lessons, track } = ctx;
  const ordered = indexes.slice().sort((a, b) => compareSessionOrders(list[a], list[b], a, b));
  for (let pos = 0; pos < ordered.length; pos += 1) {
    const sessionIdx = ordered[pos];
    const lessonIndex = pos % lessons.length;
    out[sessionIdx] = Object.freeze(Object.assign({}, list[sessionIdx], {
      track,
      sessionIndex: pos,
      cycle: Math.floor(pos / lessons.length) + 1,
      lessonIndex,
      lessonId: lessons[lessonIndex].id,
      titleKey: lessons[lessonIndex].titleKey
    }));
  }
}

// Each session gets the next lesson of its group's track, in session order within the group.
// More sessions than lessons start a new cycle (cycle 2 repeats the track from lesson 1).
function assignLessons(sessions, trackByPair) {
  const list = Array.isArray(sessions) ? sessions : [];
  assertValidSessionList(list);
  const byPair = groupSessionIndexesByPair(list);
  const out = new Array(list.length);
  byPair.forEach((indexes, pairIndex) => {
    const track = resolveTrack(trackByPair, pairIndex);
    const lessons = lessonsForTrack(track);
    assignTrackLessons(indexes, { list, lessons, track }, out);
  });
  return Object.freeze(out);
}
function todayLesson(assigned, pairIndex, delivered) {
  const rows = (Array.isArray(assigned) ? assigned : []).filter((s) => s && s.pairIndex === pairIndex);
  if (rows.length === 0) return null;
  const done = delivered instanceof Set ? delivered : new Set(Array.isArray(delivered) ? delivered : []);
  const next = rows.find((s) => !done.has(deliveryKey(s)));
  const pick = next || rows[rows.length - 1];
  return Object.freeze({ pairIndex, lesson: lessonById(pick.lessonId), assigned: pick, delivered: !next });
}
function makeDeliveryLog() { return Object.freeze({ delivered: Object.freeze([]) }); }
function deliveryKeyOf(pairIndex, lessonId, cycle) { return pairIndex + '|' + lessonId + '|' + (Number.isInteger(cycle) ? cycle : 1); }
function deliveryKey(session) { return deliveryKeyOf(session.pairIndex, session.lessonId, session.cycle); }
function assertLog(log) { if (!log || !Array.isArray(log.delivered)) throw new Error('invalid delivery log'); }
function setDelivered(log, input, delivered) {
  assertLog(log); const o = input || {};
  if (!Number.isInteger(o.pairIndex) || o.pairIndex < 0) throw new Error('invalid delivery: pairIndex');
  lessonById(o.lessonId);
  const key = deliveryKeyOf(o.pairIndex, o.lessonId, o.cycle);
  const has = log.delivered.indexOf(key) !== -1;
  const want = delivered !== false;
  if (has === want) return log;
  const next = want ? log.delivered.concat([key]).sort() : log.delivered.filter((k) => k !== key);
  return Object.freeze({ delivered: Object.freeze(next) });
}
function isDelivered(log, input) { assertLog(log); const o = input || {}; return log.delivered.indexOf(deliveryKeyOf(o.pairIndex, o.lessonId, o.cycle)) !== -1; }
function lessonProgress(assigned, log) {
  assertLog(log);
  const byPair = new Map();
  (Array.isArray(assigned) ? assigned : []).forEach((s) => {
    if (!s) return;
    if (!byPair.has(s.pairIndex)) byPair.set(s.pairIndex, { pairIndex: s.pairIndex, track: s.track, total: 0, delivered: 0, nextLessonId: null });
    const row = byPair.get(s.pairIndex); row.total += 1;
    if (log.delivered.indexOf(deliveryKey(s)) !== -1) row.delivered += 1;
    else if (row.nextLessonId === null) row.nextLessonId = s.lessonId;
  });
  const rows = Array.from(byPair.values()).sort((a, b) => a.pairIndex - b.pairIndex)
    .map((r) => Object.freeze(Object.assign({}, r, { percent: r.total === 0 ? null : Math.round((r.delivered / r.total) * 1000) / 1000 })));
  const total = rows.reduce((n, r) => n + r.total, 0); const delivered = rows.reduce((n, r) => n + r.delivered, 0);
  return Object.freeze({ byPair: Object.freeze(rows), total, delivered, percent: total === 0 ? null : Math.round((delivered / total) * 1000) / 1000 });
}
function progressToCsv(progress) {
  const lines = ['pair,track,total,delivered,percent,next_lesson'];
  (progress && Array.isArray(progress.byPair) ? progress.byPair : []).forEach((r) => {
    lines.push(r.pairIndex + ',' + r.track + ',' + r.total + ',' + r.delivered + ',' + (r.percent === null ? '' : r.percent) + ',' + (r.nextLessonId || ''));
  });
  return lines.join('\n') + '\n';
}

const VALID_AI_TOPICS = Object.freeze(AI_TOPIC_KEYS ? AI_TOPIC_KEYS.slice() : [
  'AI_LIT_PROMPT',
  'AI_CREATIVE',
  'AI_STEM_CODE',
  'AI_ETHICS_SEC'
]);

const ALLOWED_CHALLENGE_KEYS = Object.freeze([
  'pairIndex',
  'aiTopic',
  'toolTitle',
  'innovation',
  'usefulness',
  'safety'
]);

const ALLOWED_JUDGE_EVAL_KEYS = Object.freeze([
  'judgeRole',
  'innovation',
  'usefulness',
  'safety'
]);

const VALID_JUDGE_ROLES = Object.freeze([
  'coordinator',
  'mentor_peer',
  'industry_guest'
]);

const JUDGE_ROLE_WEIGHTS = Object.freeze({
  coordinator: 0.4,
  mentor_peer: 0.3,
  industry_guest: 0.3
});

function isPlainObject(obj) {
  if (obj === null || typeof obj !== 'object') return false;
  return !Array.isArray(obj);
}

function assertValidEntries(entries) {
  if (entries != null && !Array.isArray(entries)) {
    throw new Error('invalid entries: expected array');
  }
}

function assertValidChallengeShape(entries, entry) {
  assertValidEntries(entries);
  if (!isPlainObject(entry)) {
    throw new Error('invalid challenge entry: expected an object');
  }
  const keys = Object.keys(entry);
  for (let i = 0; i < keys.length; i += 1) {
    if (ALLOWED_CHALLENGE_KEYS.indexOf(keys[i]) === -1) {
      throw new Error('personal data is not accepted');
    }
  }
}

function assertValidChallengeFields(entry) {
  if (!isValidPairIndex(entry.pairIndex)) {
    throw new Error('invalid pairIndex: expected non-negative integer');
  }
  if (typeof entry.aiTopic !== 'string' || VALID_AI_TOPICS.indexOf(entry.aiTopic) === -1) {
    throw new Error('invalid aiTopic: expected valid AI topic key');
  }
  if (typeof entry.toolTitle !== 'string') {
    throw new Error('invalid toolTitle: expected string');
  }
}

function isScoreInRange(val) {
  return Number.isInteger(val) && val >= 1 && val <= 5;
}

function assertValidChallengeScores(entry) {
  for (const scoreKey of ['innovation', 'usefulness', 'safety']) {
    const val = entry[scoreKey];
    if (!isScoreInRange(val)) {
      throw new Error(`invalid ${scoreKey}: expected integer 1..5`);
    }
  }
}

function createChallengeRecord(entry, cleanTitle) {
  const totalScore = entry.innovation + entry.usefulness + entry.safety;
  const averageScore = Math.round((totalScore / 3) * 100) / 100;
  return Object.freeze({
    pairIndex: entry.pairIndex,
    aiTopic: entry.aiTopic,
    toolTitle: cleanTitle,
    innovation: entry.innovation,
    usefulness: entry.usefulness,
    safety: entry.safety,
    totalScore: totalScore,
    averageScore: averageScore,
    score: totalScore
  });
}

function submitChallengeEntry(entries, entry) {
  assertValidChallengeShape(entries, entry);
  assertValidChallengeFields(entry);
  const cleanTitle = assertCleanText(entry.toolTitle, { minLength: 1, maxLength: 80 });
  assertValidChallengeScores(entry);
  const record = createChallengeRecord(entry, cleanTitle);

  const prev = Array.isArray(entries) ? entries : [];
  const idx = prev.findIndex((e) => e && e.pairIndex === record.pairIndex);
  if (idx >= 0) {
    const next = prev.slice();
    next[idx] = record;
    return Object.freeze(next);
  }
  return Object.freeze(prev.concat([record]));
}

function searchTargetEntryIndex(entries, entryIndex) {
  if (entryIndex < entries.length && entries[entryIndex]) {
    return entryIndex;
  }
  return entries.findIndex((e) => e && e.pairIndex === entryIndex);
}

function findTargetEntryIndex(entries, entryIndex) {
  if (!Array.isArray(entries)) {
    throw new Error('invalid entries: expected array');
  }
  if (!isValidPairIndex(entryIndex)) {
    throw new Error('invalid entryIndex: expected non-negative integer');
  }
  const idx = searchTargetEntryIndex(entries, entryIndex);
  if (idx === -1) {
    throw new Error('entry not found');
  }
  return idx;
}

function assertEvaluationKeys(evaluation) {
  const keys = Object.keys(evaluation);
  for (let i = 0; i < keys.length; i += 1) {
    if (ALLOWED_JUDGE_EVAL_KEYS.indexOf(keys[i]) === -1) {
      throw new Error('personal data is not accepted');
    }
  }
}

function assertEvaluationRole(role) {
  if (typeof role !== 'string' || VALID_JUDGE_ROLES.indexOf(role) === -1) {
    throw new Error("invalid judgeRole: expected 'coordinator', 'mentor_peer', or 'industry_guest'");
  }
}

function assertEvaluationScores(evaluation) {
  for (const scoreKey of ['innovation', 'usefulness', 'safety']) {
    const val = evaluation[scoreKey];
    if (!isScoreInRange(val)) {
      throw new Error(`invalid ${scoreKey}: expected integer 1..5`);
    }
  }
}

function assertValidEvaluationShape(evaluation) {
  if (!isPlainObject(evaluation)) {
    throw new Error('invalid evaluation: expected an object');
  }
  assertEvaluationKeys(evaluation);
  assertEvaluationRole(evaluation.judgeRole);
  assertEvaluationScores(evaluation);
}

function computeWeightedScores(nextEvals) {
  let totalWeight = 0;
  let weightedInnoSum = 0;
  let weightedUseSum = 0;
  let weightedSafeSum = 0;

  for (let i = 0; i < nextEvals.length; i += 1) {
    const ev = nextEvals[i];
    const weight = JUDGE_ROLE_WEIGHTS[ev.judgeRole] || 1;
    totalWeight += weight;
    weightedInnoSum += ev.innovation * weight;
    weightedUseSum += ev.usefulness * weight;
    weightedSafeSum += ev.safety * weight;
  }

  const weightedInno = Math.round((weightedInnoSum / totalWeight) * 100) / 100;
  const weightedUse = Math.round((weightedUseSum / totalWeight) * 100) / 100;
  const weightedSafe = Math.round((weightedSafeSum / totalWeight) * 100) / 100;
  const totalScore = Math.round((weightedInno + weightedUse + weightedSafe) * 100) / 100;
  const averageScore = Math.round((totalScore / 3) * 100) / 100;
  return { weightedInno, weightedUse, weightedSafe, totalScore, averageScore };
}

function createJudgeRecord(evaluation) {
  const sum = evaluation.innovation + evaluation.usefulness + evaluation.safety;
  return Object.freeze({
    judgeRole: evaluation.judgeRole,
    innovation: evaluation.innovation,
    usefulness: evaluation.usefulness,
    safety: evaluation.safety,
    totalScore: sum,
    averageScore: Math.round((sum / 3) * 100) / 100
  });
}

function addJudgeEvaluation(entries, entryIndex, evaluation) {
  const targetIdx = findTargetEntryIndex(entries, entryIndex);
  assertValidEvaluationShape(evaluation);

  const currentEntry = entries[targetIdx];
  const prevEvals = Array.isArray(currentEntry.evaluations) ? currentEntry.evaluations : [];
  if (prevEvals.some((ev) => ev && ev.judgeRole === evaluation.judgeRole)) {
    throw new Error(`duplicate judgeRole: evaluation already exists for role '${evaluation.judgeRole}'`);
  }

  const evalRecord = createJudgeRecord(evaluation);
  const nextEvals = prevEvals.concat([evalRecord]);
  const scores = computeWeightedScores(nextEvals);

  const updatedEntry = Object.freeze(Object.assign({}, currentEntry, {
    innovation: scores.weightedInno,
    usefulness: scores.weightedUse,
    safety: scores.weightedSafe,
    totalScore: scores.totalScore,
    averageScore: scores.averageScore,
    score: scores.totalScore,
    evaluations: Object.freeze(nextEvals),
    judgeCount: nextEvals.length
  }));

  const nextEntries = entries.slice();
  nextEntries[targetIdx] = updatedEntry;
  return Object.freeze(nextEntries);
}

function computeEntryScores(e, innovation, usefulness, safety) {
  const totalScore = e.totalScore !== undefined
    ? Math.round(Number(e.totalScore) * 100) / 100
    : Math.round((innovation + usefulness + safety) * 100) / 100;
  const averageScore = e.averageScore !== undefined
    ? Math.round(Number(e.averageScore) * 100) / 100
    : Math.round((totalScore / 3) * 100) / 100;
  return { totalScore, averageScore };
}

function parseLeaderboardEntry(e) {
  if (!isPlainObject(e)) {
    throw new Error('invalid challenge entry in leaderboard');
  }
  const pairIndex = Number(e.pairIndex);
  const innovation = Number(e.innovation);
  const usefulness = Number(e.usefulness);
  const safety = Number(e.safety);
  const { totalScore, averageScore } = computeEntryScores(e, innovation, usefulness, safety);
  const evals = Array.isArray(e.evaluations) ? e.evaluations : Object.freeze([]);
  const judgeCount = Number.isInteger(e.judgeCount) ? e.judgeCount : evals.length;

  return {
    pairIndex,
    aiTopic: typeof e.aiTopic === 'string' ? e.aiTopic : '',
    toolTitle: typeof e.toolTitle === 'string' ? e.toolTitle : '',
    innovation,
    usefulness,
    safety,
    totalScore,
    averageScore,
    score: totalScore,
    evaluations: evals,
    judgeCount
  };
}

function rankChallengeLeaderboard(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return Object.freeze([]);
  }
  const items = entries.map(parseLeaderboardEntry);
  items.sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return a.pairIndex - b.pairIndex;
  });

  return Object.freeze(items.map((item, index) => Object.freeze(Object.assign({ rank: index + 1 }, item))));
}

function selectChallengeFinalists(entries, topN) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return Object.freeze([]);
  }
  const n = (topN !== undefined && Number.isInteger(topN)) ? Math.max(0, topN) : 3;
  if (n === 0) {
    return Object.freeze([]);
  }
  const ranked = rankChallengeLeaderboard(entries);
  const finalists = ranked.slice(0, n).map((item) => Object.freeze(Object.assign({}, item, {
    isFinalist: true
  })));
  return Object.freeze(finalists);
}

function filterChallengeEntriesByTopic(entries, aiTopic) {
  const list = Array.isArray(entries) ? entries : [];
  if (!aiTopic || aiTopic === 'all') {
    return Object.freeze(list.slice());
  }
  return Object.freeze(list.filter((e) => e && e.aiTopic === aiTopic));
}

function buildChallengeWinnersSummary(entries, lang) {
  const list = Array.isArray(entries) ? entries : [];
  const ranked = rankChallengeLeaderboard(list);
  const top3 = ranked.slice(0, 3);
  const l = (lang === 'ar' || lang === 'ru' || lang === 'he') ? lang : 'he';

  const titles = {
    he: { header: 'סיכום זוכים אנונימי - Top 3', empty: 'אין הגשות זמינות', format: (r) => `#${r.rank} זוג ${r.pairIndex} | ${r.toolTitle} (${r.aiTopic}) - ציון: ${r.totalScore}` },
    ar: { header: 'ملخص الفائزين - Top 3', empty: 'لا توجد مشاركات', format: (r) => `#${r.rank} الثنائي ${r.pairIndex} | ${r.toolTitle} (${r.aiTopic}) - المجموع: ${r.totalScore}` },
    ru: { header: 'Сводка победителей - Top 3', empty: 'Нет заявок', format: (r) => `#${r.rank} Пара ${r.pairIndex} | ${r.toolTitle} (${r.aiTopic}) - Счёт: ${r.totalScore}` }
  };

  const t = titles[l];
  if (top3.length === 0) {
    return Object.freeze({ text: t.empty, top3: Object.freeze([]) });
  }

  const lines = [t.header];
  top3.forEach((r) => {
    lines.push(t.format(r));
  });

  return Object.freeze({
    text: lines.join('\n'),
    top3: Object.freeze(top3.map((r) => Object.freeze({
      pairIndex: r.pairIndex,
      toolTitle: r.toolTitle,
      aiTopic: r.aiTopic,
      totalScore: r.totalScore
    })))
  });
}

const AI_CHALLENGE_TEMPLATES = Object.freeze([
  Object.freeze({
    id: 'ai-lit-prompt',
    topic: 'AI_LIT_PROMPT',
    aiTopic: 'AI_LIT_PROMPT',
    title: Object.freeze({
      he: 'עוזר הנחיות מדויק',
      ar: 'مساعد التوجيه الدقيق',
      ru: 'Мастер точных промптов'
    }),
    titleHe: 'עוזר הנחיות מדויק',
    titleAr: 'مساعد التوجيه الدقيق',
    titleRu: 'Мастер точных промптов',
    criterion: Object.freeze({
      he: 'בהירות הניסוח ודיוק התוצאה',
      ar: 'وضوح الصياغة ودقة النتيجة',
      ru: 'Четкость формулировки и точность результата'
    }),
    mainCriterion: Object.freeze({
      he: 'בהירות הניסוח ודיוק התוצאה',
      ar: 'وضوح الصياغة ودقة النتيجة',
      ru: 'Четкость формулировки и точность результата'
    }),
    criterionHe: 'בהירות הניסוח ודיוק התוצאה',
    criterionAr: 'وضوح الصياغة ودقة النتيجة',
    criterionRu: 'Четкость формулировки и точность результата'
  }),
  Object.freeze({
    id: 'ai-creative',
    topic: 'AI_CREATIVE',
    aiTopic: 'AI_CREATIVE',
    title: Object.freeze({
      he: 'יוצר סיפורים מאויר',
      ar: 'مؤلف القصص المصورة',
      ru: 'Генератор иллюстрированных историй'
    }),
    titleHe: 'יוצר סיפורים מאויר',
    titleAr: 'مؤلف القصص المصورة',
    titleRu: 'Генератор иллюстрированных историй',
    criterion: Object.freeze({
      he: 'מקוריות עלילתית ושילוב מדיה יוצרת',
      ar: 'أصالة الحبكة ودمج الوسائط التوليدية',
      ru: 'Оригинальность сюжета и интеграция медиа'
    }),
    mainCriterion: Object.freeze({
      he: 'מקוריות עלילתית ושילוב מדיה יוצרת',
      ar: 'أصالة الحبكة וدمج الوسائط التوليدية',
      ru: 'Оригинальность сюжета и интеграция медиа'
    }),
    criterionHe: 'מקוריות עלילתית ושילוב מדיה יוצרת',
    criterionAr: 'أصالة الحبكة ودمج الوسائط التوليدية',
    criterionRu: 'Оригинальность сюжета и интеграция медиа'
  }),
  Object.freeze({
    id: 'ai-stem-code',
    topic: 'AI_STEM_CODE',
    aiTopic: 'AI_STEM_CODE',
    title: Object.freeze({
      he: 'מדריך לפתרון תקלות קוד',
      ar: 'مرشد تصحيح أخطاء البرمجة',
      ru: 'Инструктор по отладке кода'
    }),
    titleHe: 'מדריך לפתרון תקלות קוד',
    titleAr: 'مرشد تصحيح أخطاء البرمجة',
    titleRu: 'Инструктор по отладке кода',
    criterion: Object.freeze({
      he: 'יעילות האלגוריתם והסבר צעדי הפתרון',
      ar: 'كفاءة الخوارزمية وشرح خطوات الحل',
      ru: 'Эффективность алгоритма и объяснение шагов'
    }),
    mainCriterion: Object.freeze({
      he: 'יעילות האלגוריתם והסבר צעדי הפתרון',
      ar: 'كفاءة الخوارزمية وشرح خطوات الحل',
      ru: 'Эффективность алгоритма и объяснение шагов'
    }),
    criterionHe: 'יעילות האלגוריתם והסבר צעדי הפתרון',
    criterionAr: 'كفاءة الخوارزمية وشرح خطوات الحل',
    criterionRu: 'Эффективность алгоритма и объяснение шагов'
  }),
  Object.freeze({
    id: 'ai-ethics-sec',
    topic: 'AI_ETHICS_SEC',
    aiTopic: 'AI_ETHICS_SEC',
    title: Object.freeze({
      he: 'שומר פרטיות ובטיחות תוכן',
      ar: 'حارس الخصوصية وأمان المحتوى',
      ru: 'Защитник приватности и безопасности'
    }),
    titleHe: 'שומר פרטיות ובטיחות תוכן',
    titleAr: 'حارس الخصوصية وأمان المحتوى',
    titleRu: 'Защитник приватности и безопасности',
    criterion: Object.freeze({
      he: 'זיהוי הטיות, מניעת דליפת מידע ושמירה על פרטיות',
      ar: 'كشف التحيز ومنع تسريب البيانات وحماية الخصوصية',
      ru: 'Выявление предвзятости, предотвращение утечек данных и защита приватности'
    }),
    mainCriterion: Object.freeze({
      he: 'זיהוי הטיות, מניעת דליפת מידע ושמירה על פרטיות',
      ar: 'كشف التحيز ومنع تسريب البيانات وحماية الخصوصية',
      ru: 'Выявление предвзятости, предотвращение утечек данных и защита приватности'
    }),
    criterionHe: 'זיהוי הטיות, מניעת דליפת מידע ושמירה על פרטיות',
    criterionAr: 'كشف التحيز ومنع تسريب البيانات وحماية الخصوصية',
    criterionRu: 'Выявление предвзятости, предотвращение утечек данных и защита приватности'
  })
]);

const SUPPORTED_CERT_LANGS = Object.freeze(['he', 'ar', 'ru']);

function normalizeTargetRankAndLang(rank, lang) {
  if (typeof rank === 'string' && SUPPORTED_CERT_LANGS.indexOf(rank) !== -1) {
    return { targetLang: rank, targetRank: undefined };
  }
  return { targetLang: lang, targetRank: rank };
}

function resolveRank(targetRank, entryRank) {
  if (targetRank != null) return targetRank;
  return entryRank != null ? entryRank : 1;
}

function resolveScore(totalScore, score) {
  if (totalScore != null) return totalScore;
  return score != null ? score : 0;
}

function resolveCertificateParams(entry, rank, lang) {
  const { targetLang, targetRank } = normalizeTargetRankAndLang(rank, lang);
  const l = SUPPORTED_CERT_LANGS.indexOf(targetLang) !== -1 ? targetLang : 'he';
  const actualRank = resolveRank(targetRank, entry.rank);
  const pairIndex = entry.pairIndex !== undefined ? entry.pairIndex : '';
  const toolTitle = entry.toolTitle || '';
  const aiTopic = entry.aiTopic || entry.topic || '';
  const totalScore = resolveScore(entry.totalScore, entry.score);
  return { l, actualRank, pairIndex, toolTitle, aiTopic, totalScore };
}

function formatCertificateByLang(info) {
  const { l, actualRank, pairIndex, toolTitle, aiTopic, totalScore } = info;
  if (l === 'ar') {
    return [
      'شهادة تقدير ومشاركة - تحدي أدوات الذكاء الاصطناعي',
      `المرتبة: #${actualRank}`,
      `الثنائي: زوج ${pairIndex}`,
      `اسم الأداة: ${toolTitle}`,
      `موضوع الذكاء الاصطناعي: ${aiTopic}`,
      `الدرجة الكلية: ${totalScore}`
    ].join('\n');
  }

  if (l === 'ru') {
    return [
      'Почётная грамота и сертификат участия - Конкурс инструментов ИИ',
      `Место: #${actualRank}`,
      `Пара: Пара ${pairIndex}`,
      `Название инструмента: ${toolTitle}`,
      `Тема ИИ: ${aiTopic}`,
      `Итоговый балл: ${totalScore}`
    ].join('\n');
  }

  return [
    'תעודת הוקרה והשתתפות - אתגר כלי AI',
    `מקום: #${actualRank}`,
    `זוג: זוג ${pairIndex}`,
    `שם הכלי: ${toolTitle}`,
    `נושא AI: ${aiTopic}`,
    `ציון כולל: ${totalScore}`
  ].join('\n');
}

function generateChallengeCertificateText(entry, rank, lang) {
  if (!entry || typeof entry !== 'object') {
    return '';
  }
  const info = resolveCertificateParams(entry, rank, lang);
  return formatCertificateByLang(info);
}

const APPROVED_TOOLS_AI_LIT_PROMPT = Object.freeze([
  Object.freeze({
    id: 'prompt-playground',
    name: 'AI Prompt Playground',
    title: 'AI Prompt Playground',
    toolTitle: 'AI Prompt Playground',
    topic: 'AI_LIT_PROMPT',
    aiTopic: 'AI_LIT_PROMPT',
    description: Object.freeze({
      he: 'סביבת תרגול חינמית לניסוח הנחיות מובנות ולמידת פרומפטים בטוחים לכיתה.',
      ar: 'بيئة تدريب مجانية لصياغة التوجيهات المنظمة وتعلم هندسة الأوامر الآمنة للفصل الدراسي.',
      ru: 'Бесплатная среда для практики составления структурированных промптов в классе.'
    }),
    descriptionHe: 'סביבת תרגול חינמית לניסוח הנחיות מובנות ולמידת פרומפטים בטוחים לכיתה.',
    descriptionAr: 'بيئة تدريب مجانية لصياغة التوجيهات المنظمة وتعلم هندسة الأوامر الآمنة للفصل الدراسي.',
    descriptionRu: 'Бесплатная среда для практики составления структурированных промптов в классе.',
    zeroPiiNote: Object.freeze({
      he: 'שימוש אנונימי (Zero-PII): אין להזין שמות תלמידים, מספרי טלפון או מידע אישי מזהה.',
      ar: 'استخدام مجهول الهوية (Zero-PII): يمنع إدخال أسماء الطلاب أو أرقام الهواتف أو معلومات شخصية.',
      ru: 'Анонимное использование (Zero-PII): запрещено вводить имена учеников, телефоны или ПДн.'
    }),
    zeroPiiNoteHe: 'שימוש אנונימי (Zero-PII): אין להזין שמות תלמידים, מספרי טלפון או מידע אישי מזהה.',
    zeroPiiNoteAr: 'استخدام مجهول الهوية (Zero-PII): يمنع إدخال أسماء الطلاب أو أرقام الهواتف أو معلومات شخصية.',
    zeroPiiNoteRu: 'Анонимное использование (Zero-PII): запрещено вводить имена учеников, телефоны или ПДн.'
  }),
  Object.freeze({
    id: 'prompt-tutor',
    name: 'Prompt Tutor',
    title: 'Prompt Tutor',
    toolTitle: 'Prompt Tutor',
    topic: 'AI_LIT_PROMPT',
    aiTopic: 'AI_LIT_PROMPT',
    description: Object.freeze({
      he: 'עוזר למידה חינוכי המנתח בהירות שאלות ומציע שיפורי ניסוח ללא הזדהות.',
      ar: 'مساعد تعليمي يحلل وضوح الأسئلة ويقترح تحسينات في الصياغة دون الحاجة للتعريف.',
      ru: 'Образовательный помощник, анализирующий четкость вопросов без авторизации.'
    }),
    descriptionHe: 'עוזר למידה חינוכי המנתח בהירות שאלות ומציע שיפורי ניסוח ללא הזדהות.',
    descriptionAr: 'עוזר למידה חינוכי המנתח בהירות שאלות ומציע שיפורי ניסוח ללא הזדהות.',
    descriptionRu: 'Образовательный помощник, анализирующий четкость вопросов без авторизации.',
    zeroPiiNote: Object.freeze({
      he: 'הגנה על פרטיות: שאלות ותרגילים נמחקים מיד בסיום ההפעלה.',
      ar: 'حماية الخصوصية: يتم حذف الأسئلة والتمارين فور انتهاء الجلسة.',
      ru: 'Защита конфиденциальности: вопросы и упражнения удаляются сразу после сеанса.'
    }),
    zeroPiiNoteHe: 'הגנה על פרטיות: שאלות ותרגילים נמחקים מיד בסיום ההפעלה.',
    zeroPiiNoteAr: 'حماية الخصوصية: يتم حذف الأسئلة والتمارين فور انتهاء الجلسة.',
    zeroPiiNoteRu: 'Защита конфиденциальности: вопросы и упражнения удаляются сразу после сеанса.'
  })
]);

const APPROVED_TOOLS_AI_CREATIVE = Object.freeze([
  Object.freeze({
    id: 'autodraw',
    name: 'AutoDraw',
    title: 'AutoDraw',
    toolTitle: 'AutoDraw',
    topic: 'AI_CREATIVE',
    aiTopic: 'AI_CREATIVE',
    description: Object.freeze({
      he: 'כלי ציור מהיר מבוסס בינה מלאכותית המזהה שרבוטים ומציע איורים מקצועיים.',
      ar: 'أداة رسم سريعة بالذكاء الاصطناعي تتعرف على الخربشات وتقترح رسومات احترافية.',
      ru: 'Инструмент быстрого рисования на базе ИИ, распознающий наброски.'
    }),
    descriptionHe: 'כלי ציור מהיר מבוסס בינה מלאכותית המזהה שרבוטים ומציע איורים מקצועיים.',
    descriptionAr: 'أداة رسم سريعة بالذكاء الاصطناعي تتعرف على الخربشات وتقترح رسومات احترافية.',
    descriptionRu: 'Инструмент быстрого рисования на базе ИИ, распознающий наброски.',
    zeroPiiNote: Object.freeze({
      he: 'ללא שמירת פרטים אישיים: פעילות יצירה חופשית ללא פתיחת חשבון.',
      ar: 'بدون حفظ بيانات شخصية: نشاط إبداعي مجاني دون الحاجة لفتح حساب.',
      ru: 'Без сохранения личных данных: свободное творчество без регистрации.'
    }),
    zeroPiiNoteHe: 'ללא שמירת פרטים אישיים: פעילות יצירה חופשית ללא פתיחת חשבון.',
    zeroPiiNoteAr: 'بدون حفظ بيانات شخصية: نشاط إبداعي مجاني دون الحاجة لفتح حساب.',
    zeroPiiNoteRu: 'Без сохранения личных данных: свободное творчество без регистрации.'
  }),
  Object.freeze({
    id: 'quick-draw',
    name: 'Quick Draw',
    title: 'Quick Draw',
    toolTitle: 'Quick Draw',
    topic: 'AI_CREATIVE',
    aiTopic: 'AI_CREATIVE',
    description: Object.freeze({
      he: 'משחק למידת מכונה שבו רשת עצבית מנחשת ציורי תלמידים תוך 20 שניות.',
      ar: 'لعبة تعلم الآلة حيث تخمن الشبكة العصبية رسومات الطلاب في 20 ثانية.',
      ru: 'Игра машинного обучения, где нейросеть угадывает рисунки за 20 секунд.'
    }),
    descriptionHe: 'משחק למידת מכונה שבו רשת עצבית מנחשת ציורי תלמידים תוך 20 שניות.',
    descriptionAr: 'لعبة تعلم الآلة حيث تخمن الشبكة العصبية رسومات الطلاب في 20 ثانية.',
    descriptionRu: 'Игра машинного обучения, где нейросеть угадывает рисунки за 20 секунд.',
    zeroPiiNote: Object.freeze({
      he: 'משחק בטוח: שרבוטי צורות גנריות בלבד ללא שום פרט מזהה של התלמיד.',
      ar: 'لعبة آمنة: خربشات لأشكال عامة فقط دون أي تفاصيل تعريفية للطالب.',
      ru: 'Безопасная игра: только наброски предметов без персональной информации.'
    }),
    zeroPiiNoteHe: 'משחק בטוח: שרבוטי צורות גנריות בלבד ללא שום פרט מזהה של התלמיד.',
    zeroPiiNoteAr: 'لعبة آمنة: خربشات لأشكال عامة فقط دون أي تفاصيل تعريفية للطالب.',
    zeroPiiNoteRu: 'Безопасная игра: только наброски предметов без персональной информации.'
  })
]);

const APPROVED_TOOLS_AI_STEM_CODE = Object.freeze([
  Object.freeze({
    id: 'teachable-machine',
    name: 'Teachable Machine',
    title: 'Teachable Machine',
    toolTitle: 'Teachable Machine',
    topic: 'AI_STEM_CODE',
    aiTopic: 'AI_STEM_CODE',
    description: Object.freeze({
      he: 'אימון מודלי סיווג תמונות, קולות ותנוחות באופן חזותי ונגיש בדפדפן.',
      ar: 'تدريب نماذج تصنيف الصور والأصوات والحركات بصرياً وبسهولة في المتصفح.',
      ru: 'Визуальное обучение моделей классификации изображений, звуков и поз в браузере.'
    }),
    descriptionHe: 'אימון מודלי סיווג תמונות, קולות ותנוחות באופן חזותי ונגיש בדפדפן.',
    descriptionAr: 'تدريب نماذج تصنيف الصور والأصوات والحركات بصرياً وبسهولة في المتصفح.',
    descriptionRu: 'Визуальное обучение моделей классификации изображений, звуков и поз в браузере.',
    zeroPiiNote: Object.freeze({
      he: 'כל האימון מתבצע מקומית בדפדפן: אין להשתמש בתמונות פנים או נתונים אישיים.',
      ar: 'يتم التدريب محلياً في المتصفح: يمنع استخدام صور الوجوه أو البيانات الشخصية.',
      ru: 'Обучение локально в браузере: запрещено использовать лица или личные фото.'
    }),
    zeroPiiNoteHe: 'כל האימון מתבצע מקומית בדפדפן: אין להשתמש בתמונות פנים או נתונים אישיים.',
    zeroPiiNoteAr: 'يتم التدريب محلياً في المتصفح: يمنع استخدام صور الوجوه أو البيانات الشخصية.',
    zeroPiiNoteRu: 'Обучение локально в браузере: запрещено использовать лица или личные фото.'
  }),
  Object.freeze({
    id: 'blockly-ai',
    name: 'Blockly AI',
    title: 'Blockly AI',
    toolTitle: 'Blockly AI',
    topic: 'AI_STEM_CODE',
    aiTopic: 'AI_STEM_CODE',
    description: Object.freeze({
      he: 'סביבת תכנות בלוקים לתרגול אלגוריתמים והפעלת פקודות למידת מכונה פשוטות.',
      ar: 'بيئة برمجة كتلية لممارسة الخوارزميات وتطبيق أوامر تعلم الآلة البسيطة.',
      ru: 'Блочное программирование для изучения алгоритмов и простого машинного обучения.'
    }),
    descriptionHe: 'סביבת תכנות בלוקים לתרגול אלגוריתמים והפעלת פקודות למידת מכונה פשוטות.',
    descriptionAr: 'بيئة برمجة كتلية لممارسة الخوارزميات وتطبيق أوامر تعلم الآلة البسيطة.',
    descriptionRu: 'Блочное программирование для изучения алгоритмов и простого машинного обучения.',
    zeroPiiNote: Object.freeze({
      he: 'סביבה סגורה: קוד התלמיד נשמר מקומית בלבד ללא שיתוף ברשת.',
      ar: 'بيئة مغلقة: يتم حفظ كود الطالب محلياً فقط دون مشاركته على الشبكة.',
      ru: 'Закрытая среда: код сохраняется локально без передачи по сети.'
    }),
    zeroPiiNoteHe: 'סביבה סגורה: קוד התלמיד נשמר מקומית בלבד ללא שיתוף ברשת.',
    zeroPiiNoteAr: 'بيئة مغلقة: يتم حفظ كود الطالب محلياً فقط دون مشاركته على الشبكة.',
    zeroPiiNoteRu: 'Закрытая среда: код сохраняется локально без передачи по сети.'
  })
]);

const APPROVED_TOOLS_AI_ETHICS_SEC = Object.freeze([
  Object.freeze({
    id: 'ai-bias-detective',
    name: 'AI Bias Detective',
    title: 'AI Bias Detective',
    toolTitle: 'AI Bias Detective',
    topic: 'AI_ETHICS_SEC',
    aiTopic: 'AI_ETHICS_SEC',
    description: Object.freeze({
      he: 'סימולטור אינטראקטיבי לזיהוי הטיות נתונים והבנת עקרונות הוגנות במודלים.',
      ar: 'محاكي تفاعلي لاكتشاف الانحياز في البيانات وفهم مبادئ العدالة في النماذج.',
      ru: 'Интерактивный симулятор для выявления смещений в данных и проверки справедливости.'
    }),
    descriptionHe: 'סימולטור אינטראקטיבי לזיהוי הטיות נתונים והבנת עקרונות הוגנות במודלים.',
    descriptionAr: 'מחאקי تفاعلي لاكتشاف الانحياز في البيانات وفهم مبادئ العدالة في النماذج.',
    descriptionRu: 'Интерактивный симулятор для выявления смещений в данных и проверки справедливости.',
    zeroPiiNote: Object.freeze({
      he: 'אימון סינתטי בלבד: כל הדוגמאות מומצאות ואינן מכילות שום מידע אמיתי.',
      ar: 'تدريب اصطناعي فقط: جميع الأمثلة افتراضية ولا تحتوي على أي معلومات حقيقية.',
      ru: 'Только синтетические данные: примеры вымышлены и не содержат реальных данных.'
    }),
    zeroPiiNoteHe: 'אימון סינתטי בלבד: כל הדוגמאות מומצאות ואינן מכילות שום מידע אמיתי.',
    zeroPiiNoteAr: 'تدريب اصطناعي فقط: جميع الأمثلة افتراضية ولا تحتوي على أي معلومات حقيقية.',
    zeroPiiNoteRu: 'Только синтетические данные: примеры вымышлены и не содержат реальных данных.'
  }),
  Object.freeze({
    id: 'privacy-guard-sim',
    name: 'Privacy Guard Simulator',
    title: 'Privacy Guard Simulator',
    toolTitle: 'Privacy Guard Simulator',
    topic: 'AI_ETHICS_SEC',
    aiTopic: 'AI_ETHICS_SEC',
    description: Object.freeze({
      he: 'סדנת סימולציה לזיהוי דליפת מידע אישי ואימון הגנת פרטיות במערכות בינה מלאכותית.',
      ar: 'ورشة محاكاة لاكتشاف تسريب البيانات الشخصية وتدريب حماية الخصوصية في أنظمة الذكاء الاصطناعي.',
      ru: 'Симулятор для обнаружения утечек персональных данных и защиты приватности в ИИ.'
    }),
    descriptionHe: 'סדנת סימולציה לזיהוי דליפת מידע אישי ואימון הגנת פרטיות במערכות בינה מלאכותית.',
    descriptionAr: 'ورشة محاكاة لاكتشاف تسريب البيانات الشخصية وتדريب حماية الخصوصية في أنظمة الذكاء الاصطناعي.',
    descriptionRu: 'Симулятор для обнаружения утечек персональных данных и защиты приватности в ИИ.',
    zeroPiiNote: Object.freeze({
      he: 'משחק בדיקה בטוח: לא מזינים נתוני אמת של משתמשים בשום שלב.',
      ar: 'لعبة فحص آمنة: لا يتم إدخال بيانات حقيقية للمستخدمين في أي مرحلة.',
      ru: 'Безопасная игра-тест: реальные данные пользователей никогда не вводятся.'
    }),
    zeroPiiNoteHe: 'משחק בדיקה בטוח: לא מזינים נתוני אמת של משתמשים בשום שלב.',
    zeroPiiNoteAr: 'لعبة فحص آمنة: لا يتم إدخال بيانات حقيقية للمستخدمين في أي مرحلة.',
    zeroPiiNoteRu: 'Безопасная игра-тест: реальные данные пользователей никогда не вводятся.'
  })
]);

const APPROVED_FREE_AI_TOOLS = Object.freeze({
  AI_LIT_PROMPT: APPROVED_TOOLS_AI_LIT_PROMPT,
  AI_CREATIVE: APPROVED_TOOLS_AI_CREATIVE,
  AI_STEM_CODE: APPROVED_TOOLS_AI_STEM_CODE,
  AI_ETHICS_SEC: APPROVED_TOOLS_AI_ETHICS_SEC
});

function allApprovedTools() {
  const all = [];
  Object.keys(APPROVED_FREE_AI_TOOLS).forEach((key) => {
    const list = APPROVED_FREE_AI_TOOLS[key];
    if (Array.isArray(list)) all.push(...list);
  });
  return all;
}

function toolsForTopic(topic) {
  if (typeof topic !== 'string') return [];
  if (!Object.prototype.hasOwnProperty.call(APPROVED_FREE_AI_TOOLS, topic)) return [];
  const tools = APPROVED_FREE_AI_TOOLS[topic];
  return Array.isArray(tools) ? tools : [];
}

function addUniqueTools(out, seenIds, tools) {
  tools.forEach((tool) => {
    const id = tool && tool.id;
    if (!id || seenIds[id]) return;
    seenIds[id] = true;
    out.push(tool);
  });
}

function wantsAllTopics(topics) {
  if (topics === undefined || topics === null) return true;
  return topics === 'all';
}

function getRecommendedToolsForTopics(topics) {
  if (wantsAllTopics(topics)) {
    return Object.freeze(allApprovedTools());
  }
  const listToFilter = Array.isArray(topics) ? topics : [topics];
  const out = [];
  const seenIds = Object.create(null);
  listToFilter.forEach((topic) => {
    addUniqueTools(out, seenIds, toolsForTopic(topic));
  });
  return Object.freeze(out);
}

module.exports = {
  TRACKS, TRACK_GRADES, ALL_LESSONS,
  lessonsForTrack, getLesson, lessonById, trackForGrade, flowMinutes, flowTimeline,
  assignLessons, todayLesson, makeDeliveryLog, setDelivered, isDelivered, deliveryKey, lessonProgress, progressToCsv,
  VALID_AI_TOPICS, submitChallengeEntry, rankChallengeLeaderboard, filterChallengeEntriesByTopic, buildChallengeWinnersSummary,
  AI_CHALLENGE_TEMPLATES, generateChallengeCertificateText,
  addJudgeEvaluation, selectChallengeFinalists, VALID_JUDGE_ROLES, JUDGE_ROLE_WEIGHTS,
  APPROVED_FREE_AI_TOOLS, getRecommendedToolsForTopics
};
