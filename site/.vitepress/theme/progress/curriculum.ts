// The study plan shown on /progress. Weeks, labs and checkpoints follow docs/roadmap.md
// (tests/progress.test.ts fails if a week's lab is no longer in the roadmap row).
// Lesson ids are storage keys in the visitor's browser: never rename one, only add.

export type LessonKind = 'build' | 'lab' | 'knowledge'

export interface Source {
  title: string
  url: string
  /** What to read or do there, so a link is never just "go read the whole site". */
  focus: string
}

export interface Lesson {
  id: string
  kind: LessonKind
  title: string
  /** Why this matters for the investigator role. */
  why: string
  topics: string[]
  sources: Source[]
  /** What exists at the end of the lesson. */
  output: string
}

export interface Week {
  n: number
  /** ISO date of the Monday the week starts on. */
  start: string
  title: string
  summary: string
  lessons: Lesson[]
  checkpoint: string
}

export interface Stage {
  n: number
  title: string
  summary: string
  gate: string
  weeks: Week[]
}

export const KIND_LABEL: Record<LessonKind, string> = {
  build: 'פיתוח',
  lab: 'מעבדה',
  knowledge: 'ידע',
}

const cd = (slug: string, title: string, focus: string): Source => ({
  title: `CyberDefenders: ${title}`,
  url: `https://cyberdefenders.org/blueteam-ctf-challenges/${slug}/`,
  focus,
})
const law = (name: string, focus: string): Source => ({
  title: name,
  url: `https://he.wikisource.org/wiki/${encodeURIComponent(name.replaceAll(' ', '_'))}`,
  focus,
})
/** Links into this site. The leading slash marks them as internal; the component adds the base path. */
const own = (path: string, title: string, focus: string): Source => ({ title, url: path, focus })

const WIRESHARK_GUIDE: Source = {
  title: 'Wireshark User’s Guide',
  url: 'https://www.wireshark.org/docs/wsug_html_chunked/',
  focus: 'הפרקים על display filters ועל Follow TCP Stream',
}
const VOLATILITY_DOCS: Source = {
  title: 'תיעוד Volatility 3',
  url: 'https://volatility3.readthedocs.io/',
  focus: 'רשימת ה־plugins של Windows והפרמטרים שלהם',
}
const LAB_TEMPLATE: Source = {
  title: 'תבנית ה־write-up',
  url: 'https://github.com/EdenAlon23/investigation-suite/blob/main/labs/_template.md',
  focus: 'להעתיק לתיקייה חדשה תחת labs/ לפני שמתחילים',
}

export const STAGES: Stage[] = [
  {
    n: 1,
    title: 'יסודות: מערכת, ראיות ומעקב ראשון',
    summary:
      'בשלב הזה לומדים שלושה דברים במקביל: מי מורשה לראות תיק ואיך מוכיחים את זה, איך ראיה דיגיטלית נשמרת כך שתחזיק בבית משפט, ומה אומר החוק על הלבנת הון ומי מקבל את הדיווחים. במעבדות מתחילים מתעבורת רשת, כי שם הכי קל לראות תקיפה מתחילתה ועד סופה.',
    gate: 'אפשר להדגים התחברות, פתיחת תיק ורישום ראיה עם שרשרת משמורת מלאה.',
    weeks: [
      {
        n: 1,
        start: '2026-12-28',
        title: 'זהות והרשאות, ומהי הלבנת הון',
        summary: 'מתחילים מהשאלה מי המשתמש, ומעבירת הבסיס שכל חקירה כלכלית נשענת עליה.',
        lessons: [
          {
            id: 'w1-build',
            kind: 'build',
            title: 'הרשמה, התחברות ורענון טוקנים',
            why: 'במערכת חקירות כל פעולה חייבת להיות משויכת לאדם. בלי אימות חזק, יומן הביקורת לא שווה כלום.',
            topics: [
              'גיבוב סיסמאות ב־Argon2id: מה עושים הזיכרון, האיטרציות וה־salt',
              'JWT קצר מועד מול refresh token שנשמר בשרת',
              'רוטציה וזיהוי שימוש חוזר: מה קורה כשטוקן ישן מוצג שוב',
              'fallback policy שחוסמת כל endpoint שלא הוגדר במפורש',
            ],
            sources: [
              { title: 'OWASP: Password Storage', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html', focus: 'הפרמטרים המומלצים ל־Argon2id' },
              { title: 'Auth0: Refresh Token Rotation', url: 'https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation', focus: 'איך רוטציה עובדת, כולל חלון חפיפה' },
              { title: 'Microsoft: JWT bearer ב־ASP.NET Core', url: 'https://learn.microsoft.com/en-us/aspnet/core/security/authentication/configure-jwt-bearer-authentication', focus: 'אימות issuer, audience ותוקף' },
              own('/docs/security-baseline', 'Security baseline של הפרויקט', 'תוכנית האימות שכבר החלטנו עליה'),
            ],
            output: 'הרשמה, התחברות ורענון עובדים, וכל ניסיון נרשם ביומן הביקורת.',
          },
          {
            id: 'w1-lab',
            kind: 'lab',
            title: 'WebStrike: פריצה לאתר דרך העלאת קובץ',
            why: 'קריאת pcap היא מיומנות בסיס: מתוך הקלטת רשת בלבד משחזרים מה התוקף עשה ומתי.',
            topics: ['סינון תעבורת HTTP ואיתור העלאת הקובץ', 'Follow TCP Stream', 'זיהוי web shell והתקשורת החוצה', 'רישום ציר זמן של האירוע ב־UTC'],
            sources: [cd('webstrike', 'WebStrike', 'המעבדה עצמה'), { title: 'TryHackMe: Wireshark', url: 'https://tryhackme.com/room/wireshark', focus: 'חימום, אם עוד לא עבדת עם Wireshark' }, WIRESHARK_GUIDE, LAB_TEMPLATE],
            output: 'write-up ראשון ב־labs/, עם hash של קובץ ה־pcap לפני תחילת הניתוח.',
          },
          {
            id: 'w1-knowledge',
            kind: 'knowledge',
            title: 'חוק איסור הלבנת הון',
            why: 'זה החוק המרכזי של התפקיד. צריך לדעת להסביר מה הופך כסף לרכוש אסור ומה צריך להוכיח.',
            topics: ['עבירות מקור והתוספת הראשונה (סעיף 2)', 'איסור הלבנת הון (סעיף 3) מול פעולה ברכוש אסור (סעיף 4)', 'מה נחשב רכוש לפי החוק', 'היסוד הנפשי: מה צריך לדעת מי שמבצע את הפעולה'],
            sources: [law('חוק איסור הלבנת הון', 'סעיפים 1 עד 4 והתוספת הראשונה'), own('/notes/law-and-domain', 'דף החוק והתחום', 'טבלת החוקים, ושם גם משלימים את הסיכום')],
            output: 'חצי עמוד במילים שלך: העבירות, הרכוש והיסוד הנפשי.',
          },
        ],
        checkpoint: 'למה רוטציה של refresh token עם זיהוי שימוש חוזר עדיפה על JWT ארוך טווח?',
      },
      {
        n: 2,
        start: '2027-01-04',
        title: 'תיקים והרשאה לתיק, והרשות לאיסור הלבנת הון',
        summary: 'תפקיד במערכת לא מספיק כדי לפתוח תיק, וגם במציאות לא כל גוף רשאי לראות כל מידע.',
        lessons: [
          {
            id: 'w2-build',
            kind: 'build',
            title: 'פתיחת תיקים והרשאה ברמת התיק',
            why: 'חוקר רשאי לראות רק תיקים שהוא חבר בהם. זו הטעות הנפוצה ביותר ב־API: בודקים תפקיד ושוכחים לבדוק את האובייקט.',
            topics: ['IDOR: ניחוש מזהה של תיק אחר, ואיך חוסמים', 'הרשאה מבוססת משאב ב־ASP.NET Core', 'למה מחזירים 404 ולא 403 על תיק שאסור לך לראות', 'שרשור hash ביומן הביקורת ואימות תקופתי שלו'],
            sources: [
              { title: 'OWASP: Authorization', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html', focus: 'deny by default ובדיקה בכל בקשה' },
              { title: 'Microsoft: Resource-based authorization', url: 'https://learn.microsoft.com/en-us/aspnet/core/security/authorization/resourcebased', focus: 'AuthorizationHandler שמקבל את התיק עצמו' },
              own('/docs/domain-model', 'מודל הנתונים של הפרויקט', 'הטבלאות של תיק, חברות בתיק ויומן ביקורת'),
            ],
            output: 'יצירה, רשימה וסגירה של תיקים, ובדיקה שמוכיחה שמשתמש זר לא רואה תיק.',
          },
          {
            id: 'w2-lab',
            kind: 'lab',
            title: 'PsExec Hunt: תנועה רוחבית ברשת',
            why: 'אחרי הפריצה הראשונה תוקף עובר ממחשב למחשב. צריך לדעת לזהות את זה בתעבורה פנימית.',
            topics: ['SMB: שיתופים, IPC$ ו־ADMIN$', 'איך PsExec מתקין שירות מרוחק', 'זיהוי המחשב הראשון שנפרץ ושם המשתמש', 'סימון כל מעבר על ציר זמן'],
            sources: [cd('psexec-hunt', 'PsExec Hunt', 'המעבדה עצמה'), { title: 'MITRE ATT&CK: SMB/Windows Admin Shares', url: 'https://attack.mitre.org/techniques/T1021/002/', focus: 'תיאור הטכניקה ודרכי הזיהוי' }, WIRESHARK_GUIDE],
            output: 'write-up עם תרשים של המעבר בין המחשבים.',
          },
          {
            id: 'w2-knowledge',
            kind: 'knowledge',
            title: 'הרשות לאיסור הלבנת הון ומימון טרור',
            why: 'חלק גדול מתיקי הלבנת ההון מתחיל במידע מהרשות. חשוב לדעת שזה מודיעין ולא ראיה.',
            topics: ['מה זה FIU, ולמה הרשות אינה גוף חוקר', 'דיווח לפי סכום מול דיווח על פעילות בלתי רגילה', 'למי הרשות מעבירה מידע ובאיזו עילה', 'איך הופכים מידע מהרשות לראיה קבילה'],
            sources: [
              law('חוק איסור הלבנת הון', 'סעיף 7 על חובות הדיווח, והסעיפים על מאגר המידע והעברתו'),
              { title: 'אתר הרשות לאיסור הלבנת הון', url: 'https://www.gov.il/he/departments/impa', focus: 'אודות ופרסומים מקצועיים' },
              { title: 'דוח שנתי של הרשות, 2019', url: 'https://www.gov.il/blobFolder/dynamiccollectorresultitem/impa-annual-report-2019/he/periodic-docs_impa_annual_report_2019.pdf', focus: 'סוגי הדיווחים וזרימת המידע. המספרים ישנים' },
            ],
            output: 'תרשים אחד: מי מדווח, מה הרשות עושה, ולמי זה מגיע.',
          },
        ],
        checkpoint: 'איך מאושרת בקשה לצפות בתיק מסוים, שורה אחר שורה?',
      },
      {
        n: 3,
        start: '2027-01-11',
        title: 'ראיות, hash ושרשרת משמורת',
        summary: 'השבוע הכי קרוב ליום יום של התפקיד: לקבל ראיה, לתעד אותה ולהוכיח שלא השתנתה.',
        lessons: [
          {
            id: 'w3-build',
            kind: 'build',
            title: 'רישום ראיה עם SHA-256',
            why: 'המערכת צריכה להראות בכל רגע מי החזיק בראיה, ושהקובץ היום זהה לקובץ שנתפס.',
            topics: ['חישוב hash בזרימה, בלי לטעון קובץ ענק לזיכרון', 'אירועי משמורת שאי אפשר לערוך או למחוק', 'אימות חוזר ומה מציגים כשה־hash לא תואם', 'סיכוני העלאת קבצים: סוג, גודל ומיקום שמירה'],
            sources: [
              { title: 'OWASP: File Upload', url: 'https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html', focus: 'רשימת ההגנות להעלאת קבצים' },
              { title: 'Microsoft: העלאת קבצים ב־ASP.NET Core', url: 'https://learn.microsoft.com/en-us/aspnet/core/mvc/models/file-uploads', focus: 'streaming של קבצים גדולים' },
              own('/docs/domain-model', 'מודל הנתונים של הפרויקט', 'הטבלאות evidence_items ו־custody_events'),
            ],
            output: 'מסך רשימת ראיות, רישום ראיה ואימות חוזר.',
          },
          {
            id: 'w3-lab',
            kind: 'lab',
            title: 'Tomcat Takeover: השתלטות על שרת',
            why: 'תקיפה מלאה בקובץ אחד: סריקה, ניחוש סיסמה, העלאת קוד והתבססות.',
            topics: ['זיהוי סריקת פורטים ותיקיות', 'פענוח Basic Authentication מתוך HTTP', 'קובץ WAR זדוני ו־reverse shell', 'סימני התבססות בשרת'],
            sources: [cd('tomcat-takeover', 'Tomcat Takeover', 'המעבדה עצמה'), WIRESHARK_GUIDE],
            output: 'write-up שמחלק את התקיפה לשלבים.',
          },
          {
            id: 'w3-knowledge',
            kind: 'knowledge',
            title: 'שרשרת משמורת והעתק פורנזי',
            why: 'זה הנושא שהכי סביר שישאלו עליו, ובו טעות קטנה יכולה לפסול ראיה.',
            topics: ['העתק ביט אחר ביט מול העתקת קבצים', 'חוסם כתיבה, והפורמטים raw ו־E01', 'סדר הנדיפות: מה אוספים קודם', 'מה hash מוכיח, ומה הוא לא מוכיח'],
            sources: [
              { title: 'NIST SP 800-86', url: 'https://csrc.nist.gov/pubs/sp/800/86/final', focus: 'שלבי התהליך: איסוף, בחינה, ניתוח ודיווח' },
              { title: 'RFC 3227', url: 'https://www.rfc-editor.org/rfc/rfc3227', focus: 'סדר הנדיפות ועקרונות האיסוף. מסמך קצר' },
              { title: 'TryHackMe: Intro to DFIR', url: 'https://tryhackme.com/room/introductoryroomdfirmodule', focus: 'מבוא מודרך' },
              own('/notes/interview-concepts', 'מושגים לראיון', 'מושגים 8, 9 ו־10'),
            ],
            output: 'טופס שרשרת משמורת שמילאת עבור דיסק און קי שלך.',
          },
        ],
        checkpoint: 'מה קורה לקבילות אם ה־hash החוזר לא תואם, ואיך המערכת מציגה את זה?',
      },
      {
        n: 4,
        start: '2027-01-18',
        title: 'מעקב קריפטו: קליטת נתונים',
        summary: 'מתחילים את ChainTrace. קודם מבינים איך כסף זז בביטקוין ובאתריום, ורק אז כותבים קוד.',
        lessons: [
          {
            id: 'w4-build',
            kind: 'build',
            title: 'ChainTrace 1: מעסקאות לגרף',
            why: 'שתי הרשתות מתעדות כסף אחרת. כדי לחקור אותן יחד צריך לתרגם את שתיהן למודל אחד.',
            topics: ['קליטת עסקאות ציבוריות או סינתטיות', 'נרמול UTXO וחשבונות לישויות ולקשרים', 'דיוק מספרי: למה לא float', 'קליטה חוזרת בלי כפילויות'],
            sources: [
              { title: 'mempool.space API', url: 'https://mempool.space/docs/api', focus: 'מבנה JSON של עסקת ביטקוין' },
              { title: 'Ethereum: Transactions', url: 'https://ethereum.org/developers/docs/transactions/', focus: 'השדות של עסקה, ומה קורה בקריאה לחוזה' },
              own('/docs/domain-model', 'מודל הנתונים של הפרויקט', 'איך מודול מתחבר לישויות ולקשרים'),
            ],
            output: 'קליטה של עסקאות משתי הרשתות לאותו גרף.',
          },
          {
            id: 'w4-lab',
            kind: 'lab',
            title: 'Reveal: ניתוח זיכרון ראשון',
            why: 'נוזקה שלא נשמרת בדיסק קיימת רק בזיכרון. מי שמכבה את המחשב מאבד אותה.',
            topics: ['windows.pslist ו־pstree: תהליך הורה חשוד', 'windows.cmdline: מה הורץ בפועל', 'הרצת קוד משרת מרוחק', 'קישור הממצא למשפחת נוזקה'],
            sources: [cd('reveal', 'Reveal', 'המעבדה עצמה'), { title: 'TryHackMe: Volatility', url: 'https://tryhackme.com/room/volatility', focus: 'חימום לפני המעבדה' }, VOLATILITY_DOCS],
            output: 'write-up עם כל פקודה ומה היא הוכיחה.',
          },
          {
            id: 'w4-knowledge',
            kind: 'knowledge',
            title: 'UTXO מול מודל חשבונות',
            why: 'בלי ההבדל הזה אי אפשר לקרוא עסקה נכון, וקל לייחס כסף לאדם הלא נכון.',
            topics: ['קלטים, פלטים, עודף ועמלה', 'איך מזהים את פלט העודף, ומתי הזיהוי טועה', 'כתובת, ארנק ו־seed: שלושה דברים שונים', 'טוקן ERC-20 כיתרה בתוך חוזה'],
            sources: [
              { title: 'Mastering Bitcoin, מהדורה 3', url: 'https://github.com/bitcoinbook/bitcoinbook', focus: 'פרק 6, Transactions. חינם ב־GitHub' },
              { title: 'Ethereum: Accounts', url: 'https://ethereum.org/developers/docs/accounts/', focus: 'סוגי חשבונות ומה נשמר בכל אחד' },
              own('/notes/interview-concepts', 'מושגים לראיון', 'מושג 1'),
            ],
            output: 'שרטוט ידני של עסקת ביטקוין אמיתית מתוך explorer, עם סימון העודף.',
          },
        ],
        checkpoint: 'צייר עסקת UTXO, סמן את פלט העודף והסבר למה הוא חשוב למעקב.',
      },
    ],
  },
  {
    n: 2,
    title: 'מעקב אחרי הכסף: קריפטו ובנק',
    summary:
      'זה לב התפקיד. לומדים את דפוסי ההלבנה עצמם, בבלוקצ׳יין ובחשבון בנק: פיצול, ערבוב, העברות במעגל וחלפני כספים. לכל דפוס כותבים גלאי, ולכל גלאי יודעים להגיד מתי הוא טועה. במעבדות מעמיקים בזיכרון ועוברים לדיסק.',
    gate: 'ChainTrace ומנתח דפי הבנק עובדים על נתונים סינתטיים, ואפשר לייצא תיק ל־PDF.',
    weeks: [
      {
        n: 5,
        start: '2027-01-25',
        title: 'דפוסי הלבנה בבלוקצ׳יין',
        summary: 'עוברים מאיסוף עסקאות לזיהוי דפוסים, ולומדים להיזהר ממסקנה מהירה מדי.',
        lessons: [
          {
            id: 'w5-build',
            kind: 'build',
            title: 'ChainTrace 2: היוריסטיקות וגרף',
            why: 'גלאי מפנה את תשומת הלב של החוקר. הוא לא קובע אשמה, ולכן חייב להסביר את עצמו.',
            topics: ['בעלות משותפת על קלטים', 'זיהוי peel chain לפי יחס סכומים, קצב וכתובות חד פעמיות', 'תיוג בורסות ו־OTC ורמת ביטחון', 'תצוגת גרף שאפשר לקרוא'],
            sources: [
              own('/notes/interview-concepts', 'מושגים לראיון', 'מושג 2, כולל בקרת false positives'),
              { title: 'Cytoscape.js', url: 'https://js.cytoscape.org/', focus: 'ספריית גרפים: layout וסינון' },
              { title: 'NetworkX', url: 'https://networkx.org/documentation/stable/', focus: 'אלגוריתמים על גרפים בצד ה־Python' },
            ],
            output: 'גרף זרימת כספים שבו כל סימון מסביר על מה הוא מבוסס.',
          },
          {
            id: 'w5-lab',
            kind: 'lab',
            title: 'RedLine: נוזקה שגונבת ארנקים',
            why: 'RedLine גונבת סיסמאות וארנקי קריפטו, ולכן היא מחברת בין פורנזיקה למעקב אחרי כסף.',
            topics: ['windows.malfind: קוד שהוזרק לתהליך', 'windows.netscan: חיבורים החוצה', 'שחזור הנתיב של קובץ הנוזקה', 'חילוץ אינדיקטורים להמשך חקירה'],
            sources: [cd('redline', 'RedLine', 'המעבדה עצמה'), VOLATILITY_DOCS],
            output: 'write-up עם רשימת אינדיקטורים.',
          },
          {
            id: 'w5-knowledge',
            kind: 'knowledge',
            title: 'מיקסרים, גשרים ודסקי OTC',
            why: 'אלה הדרכים הנפוצות לנתק את הקשר בין הכסף לעבירה, וגם הנקודות שבהן אפשר לחבר אותו מחדש.',
            topics: ['CoinJoin, מיקסר מנוהל ומיקסר בחוזה חכם', 'מעבר בין רשתות והתאמת אירועים בשני הצדדים', 'USDT ברשת Tron', 'רשימות סנקציות, ולמה בודקים תאריך'],
            sources: [
              { title: 'FATF: סימני אזהרה בנכסים וירטואליים', url: 'https://www.fatf-gafi.org/en/publications/Methodsandtrends/Virtual-assets-red-flag-indicators.html', focus: 'הפרקים על אנונימיות ועל דפוסי עסקאות' },
              { title: 'TRM: Crypto Tracing Foundations', url: 'https://trmlabs.com/training-and-certifications/trm-cfc-essentials', focus: 'קורס יסודות במעקב. לבדוק את תנאי ההרשמה' },
              { title: 'הרשות לאיסור הלבנת הון: דגלים אדומים במטבע וירטואלי', url: 'https://www.gov.il/blobFolder/dynamiccollectorresultitem/red-flags-01122019-va/he/professional-docs_red_flags_01122019_va.pdf', focus: 'הרשימה הישראלית. מסמך קצר' },
              own('/notes/interview-concepts', 'מושגים לראיון', 'מושגים 3, 4 ו־5'),
            ],
            output: 'טבלה: שיטת הסתרה, איך מזהים, ומה מגביל את הזיהוי.',
          },
        ],
        checkpoint: 'הסבר peel chain, ושתי היוריסטיקות שיכולות לטעות.',
      },
      {
        n: 6,
        start: '2027-02-01',
        title: 'תיק חקירה וקבילות ראיות',
        summary: 'ממצא שלא ניתן להציג בבית משפט לא שווה הרבה. השבוע מחברים בין הייצוא לבין דיני הראיות.',
        lessons: [
          {
            id: 'w6-build',
            kind: 'build',
            title: 'ייצוא תיק ל־PDF',
            why: 'התוצר הסופי של עוזר חוקר הוא תיק מסודר שתובע יכול להבין בלי הסבר בעל פה.',
            topics: ['מבנה: שער, רשימת מוצגים, משמורת וממצאים', 'hash לכל מוצג ולמסמך עצמו', 'עברית ומספרים באותה שורה (RTL)', 'אחסון ראיות שלא ניתן לשינוי'],
            sources: [
              { title: 'QuestPDF', url: 'https://github.com/QuestPDF/QuestPDF', focus: 'יצירת PDF ב־C#. לבדוק את תנאי הרישיון' },
              { title: 'Microsoft: Immutable storage', url: 'https://learn.microsoft.com/en-us/azure/storage/blobs/immutable-storage-overview', focus: 'מדיניות WORM ו־legal hold' },
            ],
            output: 'PDF של תיק לדוגמה, עם hash לכל מוצג.',
          },
          {
            id: 'w6-lab',
            kind: 'lab',
            title: 'Ramnit: תהליך שמתחזה',
            why: 'מתרגלים את אותה שיטה בפחות זמן, עד שהסדר של הבדיקות נהיה אוטומטי.',
            topics: ['תהליך עם שם מוכר בנתיב לא נכון', 'חילוץ קובץ מהזיכרון וחישוב hash', 'כתובות יעד ומיקומן', 'חותמת הזמן של הידור הקובץ'],
            sources: [cd('ramnit', 'Ramnit', 'המעבדה עצמה'), VOLATILITY_DOCS],
            output: 'write-up, ורשימת בדיקות קבועה לניתוח זיכרון.',
          },
          {
            id: 'w6-knowledge',
            kind: 'knowledge',
            title: 'קבילות ראיות דיגיטליות',
            why: 'צריך להבין מה בית המשפט ישאל על הפלט שהפקת.',
            topics: ['רשומה מוסדית ותנאי הקבילות שלה (סעיפים 35 ו־36)', 'פלט מחשב כראיה', 'קבילות מול משקל', 'איך הייצוא שלנו תומך בכל תנאי'],
            sources: [law('פקודת הראיות', 'סעיפים 35 ו־36'), law('חוק המחשבים', 'ההגדרות והעבירות'), own('/notes/law-and-domain', 'דף החוק והתחום', 'להשלים את הסעיף של שבוע 6')],
            output: 'טבלה: תנאי בחוק מול מה שהמערכת מתעדת.',
          },
        ],
        checkpoint: 'מה הופך פלט מחשב לקביל, ואיך הייצוא שלנו תומך בזה?',
      },
      {
        n: 7,
        start: '2027-02-08',
        title: 'דפי בנק ופיצול הפקדות',
        summary: 'עוברים מקריפטו לבנק. הדפוס הראשון הוא הקלאסי ביותר: לפצל סכומים כדי לא להיות מדווח.',
        lessons: [
          {
            id: 'w7-build',
            kind: 'build',
            title: 'קליטת דפי בנק וגלאי פיצול',
            why: 'דפי בנק מגיעים מבולגנים. גלאי טוב מתחיל בנתונים נקיים.',
            topics: ['קליטת CSV סינתטי ונרמול תאריכים וסכומים', 'בדיקת IBAN לפי mod-97', 'חלון זמן נע, סף ומספר פעולות', 'הסף כהגדרה ולא כקבוע בקוד'],
            sources: [
              { title: 'Pandas: Windowing operations', url: 'https://pandas.pydata.org/docs/user_guide/window.html', focus: 'rolling לפי זמן' },
              { title: 'Python for Data Analysis', url: 'https://wesmckinney.com/book/', focus: 'הפרקים על ניקוי נתונים ועל סדרות זמן. חינם באתר' },
              own('/notes/interview-concepts', 'מושגים לראיון', 'מושג 7, מבנה הגלאי'),
            ],
            output: 'גלאי עם בדיקות: מקרה אמיתי, מקרה גבולי ועסק תמים.',
          },
          {
            id: 'w7-lab',
            kind: 'lab',
            title: 'Memory Analysis – Ransomware',
            why: 'כופרה היא מהאירועים הנפוצים, והיא כמעט תמיד מובילה לתשלום בקריפטו.',
            topics: ['זיהוי תהליך ההצפנה ותהליך האב', 'איתור הקובץ ששימש להדבקה', 'סימני מחיקת גיבויים', 'חילוץ כתובת התשלום, אם קיימת'],
            sources: [{ title: 'Blue Team Labs Online', url: 'https://blueteamlabs.online/', focus: 'תחת Challenges, לחפש Memory Analysis - Ransomware' }, VOLATILITY_DOCS],
            output: 'write-up, אם מדיניות הפרסום של הפלטפורמה מתירה.',
          },
          {
            id: 'w7-knowledge',
            kind: 'knowledge',
            title: 'חובות דיווח ופיצול עסקאות',
            why: 'פיצול כדי להתחמק מדיווח הוא עבירה בפני עצמה, גם כשהכסף חוקי.',
            topics: ['מי חייב בדיווח, ועל מה', 'דיווח לפי סכום מול דיווח סובייקטיבי', 'פעולה במטרה למנוע דיווח (סעיף 3(ב))', 'איפה בודקים את הסף העדכני'],
            sources: [law('חוק איסור הלבנת הון', 'סעיפים 3(ב) ו־7'), law('צו איסור הלבנת הון (חובות זיהוי, דיווח וניהול רישומים של תאגידים בנקאיים למניעת הלבנת הון ומימון טרור)', 'חובות הדיווח של בנקים והספים')],
            output: 'טבלת ספים לפי סוג גוף, עם תאריך הבדיקה.',
          },
        ],
        checkpoint: 'תאר גלאי פיצול: קלט, חלון זמן, סף ובקרת false positives.',
      },
      {
        n: 8,
        start: '2027-02-15',
        title: 'העברות במעגל וחלפני כספים',
        summary: 'כסף שיוצא וחוזר, ומי שמאפשר לו לצאת מהמערכת. כאן נפגשים הבנק, המזומן והקריפטו.',
        lessons: [
          {
            id: 'w8-build',
            kind: 'build',
            title: 'גילוי מעגלים וגרף משלמים',
            why: 'העברות במעגל יוצרות מחזור עסקי מזויף. בעין קשה לראות אותן, ובגרף זה פשוט.',
            topics: ['גילוי מעגלים בגרף מכוון', 'הגבלת אורך וזמן כדי שהחישוב לא יתפוצץ', 'חריגות מזומן ביחס להיסטוריה של הלקוח', 'גרף משלם ומקבל'],
            sources: [
              { title: 'NetworkX: simple_cycles', url: 'https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.cycles.simple_cycles.html', focus: 'האלגוריתם, הסיבוכיות והפרמטר length_bound' },
              { title: 'Pandas: GroupBy', url: 'https://pandas.pydata.org/docs/user_guide/groupby.html', focus: 'סיכום לפי לקוח ותקופה' },
            ],
            output: 'שלושה סוגי התראות על נתונים סינתטיים, וגרף אחד.',
          },
          {
            id: 'w8-lab',
            kind: 'lab',
            title: 'Szechuan Sauce, חלק 1: דיסק',
            why: 'התיק המלא הראשון: כמה מקורות ראיה וסיפור אחד. מתחילים מהדיסק.',
            topics: ['פתיחת image ב־Autopsy ואימות hash', 'משתמשים, התחברויות ותוכנות שהותקנו', 'קבצים שנמחקו או שונו', 'אזור הזמן של המחשב'],
            sources: [
              cd('szechuan-sauce', 'Szechuan Sauce', 'שאלות מודרכות על התיק'),
              { title: 'DFIR Madness: Case 001', url: 'https://dfirmadness.com/the-stolen-szechuan-sauce/', focus: 'מקור התיק, הקבצים והשאלות' },
              { title: 'מדריך Autopsy', url: 'https://sleuthkit.org/autopsy/docs/user-docs/4.23.0/quick_start_guide.html', focus: 'יצירת תיק והרצת ingest modules' },
            ],
            output: 'חצי ראשון של write-up, שמבוסס על הדיסק בלבד.',
          },
          {
            id: 'w8-knowledge',
            kind: 'knowledge',
            title: 'חלפני כספים (ציינג׳ים) והפיקוח עליהם',
            why: 'חלפן הוא נקודת יציאה קלאסית לכסף מולבן, וגם מקור מצוין לרישומים.',
            topics: ['מי צריך רישיון, ומי מפקח', 'אילו רישומים חייבים לנהל', 'זיהוי לקוח ודיווח', 'דגלים אדומים: עסקאות צמודות לסף ומחזור שלא מתאים לעסק'],
            sources: [
              law('חוק הפיקוח על שירותים פיננסיים (שירותים פיננסיים מוסדרים)', 'ההגדרות ופרק הרישוי'),
              { title: 'צו איסור הלבנת הון לנותני שירותי מטבע', url: 'https://www.gov.il/BlobFolder/dynamiccollectorresultitem/impa-order-msb-2018/he/regulatory-docs_impa_order_msb_2018.pdf', focus: 'זיהוי, דיווח ורישומים. נוסח 2018, לוודא מול הנוסח העדכני' },
              { title: 'הערכת סיכונים לאומית: שירותים פיננסיים', url: 'https://www.gov.il/BlobFolder/generalpage/risk-nra/en/periodic-docs_financial_services_nra_eng_2017.pdf', focus: 'למה המגזר מסומן בסיכון גבוה' },
            ],
            output: 'עמוד אחד: אילו מסמכים מבקשים מחלפן, ומה מחפשים בהם.',
          },
        ],
        checkpoint: 'למה חלפני כספים הם ערוץ הלבנה קלאסי, ואילו רישומים הם חייבים לנהל?',
      },
    ],
  },
  {
    n: 3,
    title: 'חיבור הראיות לתיק אחד',
    summary:
      'עכשיו מחברים. בונים ציר זמן מכמה מקורות, שולפים ישויות מטקסט בעברית ובאנגלית, ומוצאים את אותו אדם בשני תיקים. משלימים את דיני החיפוש והחקירה, מקשיחים את המערכת ומסיימים בתיק הדגמה מלא ובראיונות דמה.',
    gate: 'כל המודולים פרוסים, תיק הדגמה מוכן ויש לפחות 10 סיכומי מעבדה.',
    weeks: [
      {
        n: 9,
        start: '2027-02-22',
        title: 'ציר זמן אחד מכמה מקורות',
        summary: 'השאלה מה קרה קודם מכריעה חקירות. השבוע לומדים לענות עליה בלי ליפול באזורי זמן.',
        lessons: [
          {
            id: 'w9-build',
            kind: 'build',
            title: 'בונה ציר זמן פורנזי',
            why: 'כל מקור רושם זמן אחרת. כשמאחדים בלי לנרמל, מקבלים סיפור שגוי.',
            topics: ['EXIF, היסטוריית דפדפן ב־SQLite ויומני Windows', 'פורמטים של זמן: Unix, WebKit ו־FILETIME', 'שמירת הזמן המקורי לצד UTC', 'חיפוש וסינון על פני כל המקורות'],
            sources: [
              { title: 'Plaso', url: 'https://plaso.readthedocs.io/', focus: 'איך כלי מוכר בונה super timeline' },
              { title: 'ExifTool', url: 'https://exiftool.org/', focus: 'שדות זמן ומיקום בתמונות' },
              { title: 'DB Browser for SQLite', url: 'https://sqlitebrowser.org/', focus: 'פתיחת קובץ History של הדפדפן שלך, על עותק' },
            ],
            output: 'ציר זמן אחד מלפחות שלושה מקורות.',
          },
          {
            id: 'w9-lab',
            kind: 'lab',
            title: 'Szechuan Sauce, חלק 2: זיכרון ורשת',
            why: 'אותו אירוע נראה אחרת בכל מקור. ההצלבה היא מה שהופך השערה לממצא.',
            topics: ['התאמת כתובת IP בין pcap לזיכרון', 'קישור תהליך לחיבור רשת', 'תיקון הפרשי שעון בין המקורות', 'כתיבת מסקנה עם רמת ביטחון'],
            sources: [
              { title: 'DFIR Madness: ניתוח ה־pcap', url: 'https://dfirmadness.com/case-001-pcap-analysis/', focus: 'להשוות רק אחרי שניסית לבד' },
              { title: 'DFIR Madness: ניתוח הזיכרון', url: 'https://dfirmadness.com/case-001-memory-analysis/', focus: 'להשוות רק אחרי שניסית לבד' },
              cd('szechuan-sauce', 'Szechuan Sauce', 'השאלות שנשארו מהחלק הראשון'),
            ],
            output: 'write-up מלא עם ציר זמן מאוחד.',
          },
          {
            id: 'w9-knowledge',
            kind: 'knowledge',
            title: 'חיפוש ותפיסה של מחשבים',
            why: 'ראיה טובה שהושגה בחיפוש לא חוקי עלולה להיפסל. צריך לדעת איפה הגבול.',
            topics: ['חדירה לחומר מחשב וצו שופט (סעיף 23א)', 'תפיסת מכשיר מול חיפוש בתוכו', 'מי מוסמך לבצע את הפעולה', 'החזרת מכשירים והעתקים'],
            sources: [law('פקודת סדר הדין הפלילי (מעצר וחיפוש)', 'סעיף 23א והסעיפים על תפיסת חפצים'), law('חוק המחשבים', 'הגדרת חומר מחשב'), own('/notes/law-and-domain', 'דף החוק והתחום', 'להשלים את הסעיף של שבוע 9')],
            output: 'רשימת בדיקה: מה מוודאים לפני שנוגעים במכשיר.',
          },
        ],
        checkpoint: 'בנה ציר זמן משלושה מקורות והסבר סטיית שעון ואזורי זמן.',
      },
      {
        n: 10,
        start: '2027-03-01',
        title: 'חילוץ ישויות והצלבה בין תיקים',
        summary: 'ארנק, IBAN או טלפון שמופיעים בשני תיקים הם קצה חוט. השבוע המערכת מוצאת אותם לבד.',
        lessons: [
          {
            id: 'w10-build',
            kind: 'build',
            title: 'חילוץ ישויות מעברית ומאנגלית',
            why: 'חוקר מקבל מאות עמודים של הודעות. חילוץ אוטומטי חוסך ימים, אם הוא לא מציף בזבל.',
            topics: ['ארנקים עם אימות checksum: ‏EIP-55 ו־bech32', 'IBAN וטלפון ישראלי בפורמט E.164', 'סכומים בשקלים ובדולרים בטקסט מעורב', 'הצלבה בין תיקים בלי לעקוף הרשאות'],
            sources: [
              { title: 'EIP-55', url: 'https://eips.ethereum.org/EIPS/eip-55', focus: 'איך אותיות גדולות וקטנות הן checksum' },
              { title: 'BIP-173', url: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki', focus: 'מבנה כתובת bech32 וזיהוי שגיאות' },
              { title: 'libphonenumber', url: 'https://github.com/google/libphonenumber', focus: 'נרמול מספרי טלפון' },
            ],
            output: 'מחלץ עם בדיקות על טקסט סינתטי בשתי השפות.',
          },
          {
            id: 'w10-lab',
            kind: 'lab',
            title: 'Endpoint Forensics: עקבות ב־Windows',
            why: 'רוב המחשבים שנתפסים מריצים Windows. צריך לדעת איפה המערכת שומרת עקבות.',
            topics: ['Prefetch ו־Amcache: מה הורץ', 'Registry: התקנים שחוברו', 'יומני אירועים: התחברויות', 'קבצים אחרונים ו־LNK'],
            sources: [
              { title: 'CyberDefenders: מעבדות חינמיות', url: 'https://cyberdefenders.org/blueteam-ctf-challenges/?content=free', focus: 'לבחור מעבדה בקטגוריה Endpoint Forensics' },
              { title: 'הכלים של Eric Zimmerman', url: 'https://ericzimmerman.github.io/', focus: 'PECmd, ‏AmcacheParser ו־Timeline Explorer' },
              { title: '13Cubed', url: 'https://www.youtube.com/@13cubed', focus: 'סרטונים קצרים על כל artifact' },
            ],
            output: 'write-up, וטבלת artifacts: מה הוא מוכיח ואיפה הוא נמצא.',
          },
          {
            id: 'w10-knowledge',
            kind: 'knowledge',
            title: 'צמצום המזומן, וקריפטו בצווים',
            why: 'הגבלות המזומן דוחפות עבריינים לערוצים אחרים, וחלק מהם הוא קריפטו.',
            topics: ['תקרות המזומן לעסק ולאדם פרטי', 'מה השתנה באוגוסט 2022', 'נכס פיננסי ומטבע וירטואלי בחקיקה', 'חובות של נותני שירות בנכס פיננסי'],
            sources: [
              law('חוק לצמצום השימוש במזומן', 'התקרות שבתוספת, והעיצומים'),
              { title: 'Globes: ההחמרה מאוגוסט 2022', url: 'https://en.globes.co.il/en/article-restrictions-on-cash-use-to-become-tighter-from-august-1-1001419147', focus: 'סיכום קצר של השינוי' },
              { title: 'Herzog: הצו לנותני שירות בנכס פיננסי', url: 'https://herzoglaw.co.il/en/news-and-insights/amendment-to-the-anti-money-laundering-order-application-to-financial-asset-service-providers-and-updating-credit-service-providers-obligations/', focus: 'מה חל על נותני שירותי קריפטו' },
            ],
            output: 'סיכום של התקרות עם תאריך הבדיקה, ב־notes/.',
          },
        ],
        checkpoint: 'למה אימות checksum (EIP-55, ‏bech32, ‏mod-97) מפחית false positives?',
      },
      {
        n: 11,
        start: '2027-03-08',
        title: 'הקשחה, פריסה ותהליך החקירה',
        summary: 'מעבירים את המערכת לענן בצורה בטוחה, ומשלימים את התמונה: איך תיק מתקדם מתלונה לתביעה.',
        lessons: [
          {
            id: 'w11-build',
            kind: 'build',
            title: 'MFA, סקירת אבטחה ו־Azure',
            why: 'מערכת שמחזיקה ראיות היא יעד. צריך לדעת להסביר כל שכבת הגנה ומה היא עוצרת.',
            topics: ['TOTP: איך נוצר הקוד, וקודי שחזור', 'מעבר על ASVS ברמה 2', 'פריסה עם Bicep וזהות מנוהלת בלי סודות', 'נקודות קצה פרטיות למסד הנתונים'],
            sources: [
              { title: 'OWASP ASVS', url: 'https://owasp.org/www-project-application-security-verification-standard/', focus: 'דרישות ברמה 2, מול הטבלה שלנו' },
              { title: 'Microsoft: Private endpoint ל־Container Apps', url: 'https://learn.microsoft.com/en-us/azure/container-apps/how-to-use-private-endpoint', focus: 'חיבור פרטי לסביבה' },
              { title: 'Microsoft: משיכת image עם managed identity', url: 'https://learn.microsoft.com/en-us/azure/container-apps/managed-identity-image-pull', focus: 'פריסה בלי סיסמאות' },
              own('/docs/security-baseline', 'Security baseline של הפרויקט', 'טבלאות STRIDE ו־ASVS'),
            ],
            output: 'סביבה פרוסה, MFA פעיל וטבלת ASVS מעודכנת.',
          },
          {
            id: 'w11-lab',
            kind: 'lab',
            title: 'Bruteforce: ניתוח יומנים',
            why: 'יומנים הם הראיה הנפוצה ביותר בחקירת חשבון שנפרץ.',
            topics: ['אירועי התחברות 4624 ו־4625', 'ספירה לפי כתובת ומשתמש', 'מתי הניסיון הצליח', 'שורת פקודה: grep, ‏sort ו־uniq'],
            sources: [{ title: 'Blue Team Labs Online', url: 'https://blueteamlabs.online/', focus: 'תחת Challenges, לחפש Bruteforce' }, { title: 'MITRE ATT&CK: Brute Force', url: 'https://attack.mitre.org/techniques/T1110/', focus: 'ארבע הטכניקות והזיהוי שלהן' }],
            output: 'write-up עם הפקודות שהובילו לכל תשובה.',
          },
          {
            id: 'w11-knowledge',
            kind: 'knowledge',
            title: 'מתלונה ועד תביעה',
            why: 'צריך לדעת איפה העבודה שלך משתלבת, ומי משתמש בתוצר שלך אחריך.',
            topics: ['פתיחת חקירה ותפקיד היחידה החוקרת', 'חקירת חשודים ותיעודה', 'העברת חומר לתובע והשלמות חקירה', 'חומר חקירה שההגנה זכאית לעיין בו'],
            sources: [law('חוק סדר הדין הפלילי', 'סעיפים 59 עד 62, וסעיף 74 על עיון בחומר חקירה'), law('חוק סדר הדין הפלילי (חקירת חשודים)', 'תיעוד החקירה')],
            output: 'תרשים של חיי תיק, עם סימון המקום של עוזר חוקר.',
          },
        ],
        checkpoint: 'עבור על טבלת STRIDE של גבול אמון אחד, בלי דפים.',
      },
      {
        n: 12,
        start: '2027-03-15',
        title: 'תיק הדגמה וראיונות דמה',
        summary: 'לא לומדים נושא חדש. מוכיחים שהכול עובד יחד, ומתרגלים להסביר את זה בקול.',
        lessons: [
          {
            id: 'w12-build',
            kind: 'build',
            title: 'תיק הדגמה מקצה לקצה',
            why: 'עשר דקות של הדגמה טובה משכנעות יותר מכל שורה בקורות החיים.',
            topics: ['סיפור אחד: קריפטו, בנק, ציר זמן וישויות', 'נתונים סינתטיים בלבד', 'ייצוא התיק המלא', 'שלוש החלטות ארכיטקטורה שתגן עליהן'],
            sources: [own('/docs/architecture', 'מסמך הארכיטקטורה', 'ההחלטות והסיבות שלהן'), own('/docs/roadmap', 'תוכנית 12 השבועות', 'לוודא שלא נשאר פער')],
            output: 'הדגמה של 10 דקות, מוקלטת.',
          },
          {
            id: 'w12-lab',
            kind: 'lab',
            title: 'מעבדת מבחן בשעתיים',
            why: 'בודקים אם השיטה עובדת גם תחת לחץ זמן ובלי רמזים.',
            topics: ['מעבדה שלא ראית, בלי פתרונות', 'שעון של שעתיים', 'תיעוד תוך כדי עבודה', 'תחקיר: איפה נתקעת ולמה'],
            sources: [{ title: 'CyberDefenders: מעבדות חינמיות', url: 'https://cyberdefenders.org/blueteam-ctf-challenges/?content=free', focus: 'לבחור אחת שלא פתחת קודם' }, LAB_TEMPLATE],
            output: 'write-up שנכתב בתוך השעתיים, ותחקיר קצר.',
          },
          {
            id: 'w12-knowledge',
            kind: 'knowledge',
            title: 'חזרה וראיונות דמה',
            why: 'לדעת זה לא מספיק. צריך לענות ברור תוך 30 שניות.',
            topics: ['עשרת המושגים, בקול', 'שאלות המלכודת של כל מושג', 'רשימת השאלות המהירות', 'לומר "לא יודע, וכך הייתי בודק"'],
            sources: [own('/notes/interview-concepts', 'מושגים לראיון', 'כל עשרת המושגים'), own('/notes/law-and-domain', 'דף החוק והתחום', 'שמות החוקים והגופים')],
            output: 'שני ראיונות דמה מוקלטים, ורשימת תיקונים.',
          },
        ],
        checkpoint: 'הדגם את המערכת ב־10 דקות והגן על שלוש החלטות ארכיטקטורה.',
      },
    ],
  },
]

export const WEEKS: Week[] = STAGES.flatMap((s) => s.weeks)
export const LESSONS: Lesson[] = WEEKS.flatMap((w) => w.lessons)
