# פרויקט TWA — PeerEd

התיקייה הזו מחזיקה את הגדרות האריזה של האפליקציה ל־Android (TWA — האתר עצמו, עטוף כאפליקציית Play), לפי אותה תבנית כמו ב־MelodyMath וב־ParkWiz. הקובץ `twa-manifest.json` הוא הקלט של Bubblewrap לבניית ה־AAB.

## מאיפה כל שדה

| שדה | ערך | מקור |
|---|---|---|
| `packageId` | `com.swissystem.peered` | הרשומה החיה ב־`https://swissystem7.github.io/.well-known/assetlinks.json` |
| `host` | `swissystem7.github.io` | הדומיין שמגיש את האפליקציה |
| `name` / `launcherName` | `PeerEd` / לפי `short_name` | `manifest.webmanifest` של האפליקציה (שורש הריפו) |
| `startUrl` | `/PeerEd/` | `start_url` שב־`manifest.webmanifest`, מתורגם לנתיב מוחלט על הדומיין |
| `themeColor` / `backgroundColor` | `#0f1117` / `#0f1117` | `theme_color` / `background_color` שב־`manifest.webmanifest` |
| `iconUrl` / `maskableIconUrl` | כתובות מוחלטות על הדומיין | `icons/icon-512.png` ו־`icons/maskable-512.png` שבמניפסט, כקישורים מלאים |
| `webManifestUrl` | `https://swissystem7.github.io/PeerEd/manifest.webmanifest` | המניפסט החי של האפליקציה |

כל השדות באים מהקבצים האמיתיים של האפליקציה ומהרשומה החיה; שום ערך לא הומצא. לא חסר שדה מהתבנית.

## חתימה — ה־keystore אינו בריפו

`signingKey` מצביע על `./android.keystore` עם alias ‏`peered` — לפי המוסכמה של הפרויקטים הקיימים. **קובץ ה־keystore לא נמצא בריפו ולא ייכנס אליו:** הוא נוצר במחשב הבעלים בזמן הבנייה, בסיסמה שהוא בוחר. איבוד ה־keystore פירושו שאי אפשר לעדכן את האפליקציה באותו שם חבילה — שומרים אותו כמו סיסמה.

## בנייה והעלאה (תקציר)

1. במחשב הבעלים: `bubblewrap init --manifest https://swissystem7.github.io/PeerEd/manifest.webmanifest` או שימוש ישיר ב־`twa-manifest.json` שבתיקייה זו, ואז `bubblewrap build` — נוצר AAB חתום ב־keystore המקומי.
2. יוצרים את האפליקציה ב־Play Console עם שם החבילה `com.swissystem.peered` ומעלים את ה־AAB למסלול סגור.
3. אחרי ההעלאה הראשונה: מעתיקים את טביעת ה־SHA-256 מ־Play Console ← App integrity ← App signing key certificate, ומעדכנים את רשומת ה־assetlinks דרך ריפו השורש (`npm run set-fingerprint`) — הרשומה הקיימת נושאת את טביעת מפתח ההעלאה המשותף; אם Play App Signing חותם במפתח אחר, הרשומה חייבת להתעדכן לטביעה שלו.
