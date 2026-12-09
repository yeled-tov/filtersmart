// Post-build prerender: generate per-route static HTML files so Google (and any bot)
// receives unique <title>, <meta description>, canonical, and readable fallback content
// for every indexable URL - even before any JavaScript executes.
//
// Output: dist/<route>/index.html (Vercel serves static files before applying SPA rewrites)

import { readFile, writeFile, mkdir, readdir, stat, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { landingSchema } from "../src/lib/landingSchema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "..", "dist");
const indexPath = path.join(distDir, "index.html");

const SITE_URL = "https://www.filterphone.com";
const OG_IMAGE = "https://www.filterphone.com/hero.jpg";
// Served from FilterTube's own site, not from GitHub: a GitHub release link
// stops working the moment that repository is made private, and this URL is
// baked into prerendered HTML and structured data that search engines keep.
const APK_URL = "https://filter-tube-52d8e.web.app/download/FilterTube.apk";

const readJson = (rel) => JSON.parse(readFileSync(path.resolve(__dirname, "..", rel), "utf8"));

// The install guide's steps live in one JSON file that the page renders from
// too, so what crawlers read here is, word for word, what the page shows.
function buildInstallRoute() {
  const guide = readJson("src/data/installGuide.json");
  const plain = (t) => t.replace(/\*\*/g, "");
  const makers = [
    ["samsung", "סמסונג גלקסי"],
    ["xiaomi", "שיאומי, רדמי ופוקו"],
    ["other", "כל טלפון אנדרואיד אחר"],
  ];
  const stepsFor = (m) => guide.steps.filter((s) => !s.makers || s.makers.includes(m));
  const itemsFor = (s, m) => (Array.isArray(s.items) ? s.items : s.items[m]);

  const sections = makers.map(([m, label]) => ({
    h2: `התקנת FilterPhone ב${label} – צעד אחרי צעד`,
    items: stepsFor(m).map((s, i) => `שלב ${i + 1} – ${plain(s.title)}: ${itemsFor(s, m).map(plain).join(" ")}`),
  }));
  sections.push({ h2: "בעיות נפוצות בהתקנה", items: guide.faqs.map((f) => `${f.q} ${f.a}`) });

  // Hosted by Lovable; the same origin the page plays them from.
  const asset = (name) => readJson(`src/assets/videos/${name}.mp4.asset.json`);
  const video = (file, seconds, name, description, thumb) => {
    const a = asset(file);
    return {
      "@type": "VideoObject",
      name,
      description,
      thumbnailUrl: `${SITE_URL}${thumb}`,
      uploadDate: a.created_at,
      duration: `PT${Math.floor(seconds / 60)}M${Math.round(seconds % 60)}S`,
      contentUrl: a.url.startsWith("/") ? `https://filtersmart.lovable.app${a.url}` : a.url,
      inLanguage: "he",
    };
  };

  return {
    path: "/install",
    title: "מדריך התקנה – FilterPhone | סמסונג, שיאומי וכל אנדרואיד",
    image: "/og-install.jpg",
    imageAlt: "מדריך התקנה – FilterPhone",
    description:
      "מתקינים את FilterPhone צעד אחרי צעד, עם סרטונים קצרים: Play Protect, החסימה האוטומטית של סמסונג, התקנה, הרשמה והצריבה בלי מחשב ובלי איפוס.",
    keywords:
      "מדריך התקנה FilterPhone, התקנת סינון לטלפון, סינון לסמסונג, סינון לשיאומי, כיבוי Play Protect, חסימה אוטומטית סמסונג, ניפוי באגים אלחוטי, קוד התאמה, סינון בלי איפוס",
    h1: "מדריך התקנה ל-FilterPhone – צעד אחרי צעד",
    lead: "מתקינים מהטלפון עצמו, בלי טכנאי: פעולה אחת בכל מסך, עם סרטונים קצרים שמראים איפה ללחוץ. מההורדה, דרך ההרשמה, ועד הצריבה (ניהול המכשיר) שנועלת את הסינון.",
    sections,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: "איך מתקינים את FilterPhone – סינון לטלפון אנדרואיד",
        description:
          "מדריך התקנה צעד-צעד ל-FilterPhone: כיבוי Play Protect, הורדה והתקנה, הרשמה, והצריבה (ניהול המכשיר) בלי מחשב — כולל הצעדים המיוחדים לסמסונג ולשיאומי.",
        inLanguage: "he",
        tool: [
          { "@type": "HowToTool", name: "טלפון אנדרואיד 8 ומעלה" },
          { "@type": "HowToTool", name: "דפדפן כרום" },
          { "@type": "HowToTool", name: "חיבור Wi-Fi" },
        ],
        step: stepsFor("other").map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: plain(s.title),
          text: itemsFor(s, "other").map(plain).join(" "),
          url: `${SITE_URL}/install#other-${s.id}`,
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "מדריך התקנה", item: `${SITE_URL}/install` },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: guide.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@context": "https://schema.org",
        "@graph": [
          video("install_general", 105.1, "התקנת FilterPhone בטלפון אנדרואיד – סרטון הדרכה", "הורדה והתקנה של FilterPhone בכל טלפון אנדרואיד: האזהרה של כרום, כיבוי זמני של Play Protect, התקנה ממקור לא מוכר והרשמה לשירות.", "/install/poster-all.webp"),
          video("install_samsung", 108.5, "התקנת FilterPhone בסמסונג גלקסי – סרטון הדרכה", "התקנת FilterPhone בסמסונג גלקסי: כיבוי החסימה האוטומטית (Auto Blocker) ו-Play Protect, הורדה, התקנה והפעלת אפשרויות המפתחים.", "/install/poster-samsung.webp"),
          video("install_xiaomi", 85.3, "התקנת FilterPhone בשיאומי, רדמי ופוקו – סרטון הדרכה", "התקנת FilterPhone בשיאומי: Play Protect, התקנת אפליקציות לא ידועות, סריקת האבטחה של שיאומי, אפשרויות מפתחים והרשאות ריצה ברקע.", "/install/poster-xiaomi.webp"),
        ],
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — סינון לטלפון אנדרואיד" },
      { href: "/filterphone", text: "סינון תמונות – איך זה עובד" },
      { href: "/filtertube", text: "FilterTube – יוטיוב מסונן" },
      { href: "https://api.filterphone.com/download/FilterPhone.apk", text: "הורדת FilterPhone (APK)" },
    ],
  };
}

// The search-topic pages (internet filtering, Samsung, Xiaomi, kosher phone) are
// written once, in src/data/landings.json, and rendered from it here and in the app.
function buildLandingRoutes() {
  const { pages } = readJson("src/data/landings.json");
  const guide = readJson("src/data/installGuide.json");
  const web = readJson("src/data/webLevels.json");
  // `**bold**` → <strong>; `[text](/path)` → a link.
  const html = (t) =>
    escapeHtml(t)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  const plain = (t) => t.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  return pages.map((page) => {
    const sections = page.sections.map((s) => {
      const items = [...(s.p || []), ...(s.list || [])].map(html);
      if (s.block === "webLevels") {
        items.push(...web.levels.map((l) => `<strong>${escapeHtml(l.name)}</strong> – ${escapeHtml(l.short)}: ${escapeHtml(l.desc)}`));
        items.push(`תוספות לכל לקוח: ${escapeHtml(web.extras.join(", "))}.`);
      }
      if (s.block === "installSteps" && page.maker) {
        const steps = guide.steps.filter((st) => !st.makers || st.makers.includes(page.maker));
        items.push(...steps.map((st, i) => `שלב ${i + 1}: ${escapeHtml(plain(st.title))}`));
      }
      return { h2: s.h2, items };
    });
    sections.push({ h2: "שאלות נפוצות", items: page.faqs.map((f) => `<strong>${escapeHtml(f.q)}</strong> ${escapeHtml(f.a)}`) });

    return {
      path: `/${page.slug}`,
      title: page.title,
      image: "/og-home.jpg",
      imageAlt: page.h1,
      description: page.description,
      keywords: page.keywords,
      h1: page.h1,
      lead: page.lead,
      sections,
      jsonLd: [
        landingSchema(page, SITE_URL),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "בית", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: page.crumb, item: `${SITE_URL}/${page.slug}` },
          ],
        },
        ...(page.slug === "phone-filtering" ? [] : [{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: page.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }]),
      ],
      links: [
        ...page.related,
        { href: "/", text: "FilterPhone — סינון לטלפון אנדרואיד" },
        { href: "/install", text: "מדריך התקנה" },
        { href: "https://api.filterphone.com/download/FilterPhone.apk", text: "הורדת FilterPhone (APK)" },
      ],
    };
  });
}

// Shown on /services; the page reads the same questions from the same file.
const SERVICE_FAQS = readJson("src/data/serviceFaqs.json");
const LAB_PROCESS = [
  { title: "מאבחנים את הצורך", body: "בטלפון, בוואטסאפ או דרך יועץ הסינון באתר – מבינים למי המכשיר, מה חייב להישאר פתוח ומה חייב להיחסם." },
  { title: "בוחרים את המערכת", body: "מסבירים בשקיפות מה כל פתרון עושה, כמה הוא עולה, כמה זמן ההתקנה לוקחת ומה קורה לתוכן שבמכשיר." },
  { title: "מתקינים ומוסרים", body: "מבצעים את ההתקנה או הצריבה במעבדה שלנו באשדוד, בודקים איתכם שהכול עובד ומסבירים איך להמשיך מכאן." },
];

// Per-route SEO metadata + fallback body content
// Every route here will get its own prerendered HTML shell.
const routes = [
  {
    path: "/",
    title: "FilterPhone – סינון לטלפון, סינון אינטרנט וסינון תמונות",
    image: "/og-home.jpg",
    imageAlt: "FilterPhone – הטלפון נשאר חכם, התוכן נשאר נקי",
    description:
      "סינון לטלפון אנדרואיד שלא חונק אותו: סינון תמונות חכם, 4 רמות סינון אינטרנט, וואטסאפ מסונן וניהול מלא. לסמסונג, לשיאומי ולכל סמארטפון. ברוב הטלפונים בלי איפוס.",
    keywords:
      "סינון טלפון, סינון לטלפון, סינון טלפונים, סינון אינטרנט, סינון סמארטפון, סינון לאנדרואיד, סינון תמונות, סינון גלקסי, סינון לסמסונג, סינון לשיאומי, סינון אינטרנט כשר, טלפון כשר עם אינטרנט, סמארטפון כשר, אפליקציית סינון, סינון וואטסאפ, פילטר פון, FilterPhone",
    h1: "FilterPhone — סינון לטלפון ולסמארטפון אנדרואיד: הטלפון נשאר חכם, התוכן נשאר נקי",
    lead: "סינון תמונות חכם בזמן אמת, רמות גלישה לבחירה, וואטסאפ מסונן — ניהול מלא מרחוק, והתקנה אוטומטית ברוב הטלפונים בלי איפוס ובלי מחיקת חשבונות. אנדרואיד 8 ומעלה.",
    sections: [
      {
        h2: "למה FilterPhone שונה",
        items: [
          "סינון רגיל חוסם כמעט הכול; ב-FilterPhone הטלפון נשאר פתוח — אפליקציות, חנות, כרום, וואטסאפ — עם סינון",
          "סינון תמונות חכם: כל תמונה נבדקת בזמן אמת, בשלוש רמות",
          "אתר חסום? ״שליחה לבדיקה״ בלחיצה, ואתר נקי נפתח תוך שניות",
          "התקנה אוטומטית מהטלפון עצמו, ברוב המכשירים בלי איפוס",
          "ניהול מכשיר מלא — אי אפשר להסיר או לכבות בלי אישור",
        ],
      },
      {
        h2: "3 רמות סינון תמונות",
        items: [
          "מחמיר — הרמה השמורה ביותר: נופים, מוצרים ותמונות של גברים עוברים; כל השאר נחסם. ברירת המחדל ללקוח חדש",
          "בינוני — תמונות צנועות עוברות; חשיפה מוסתרת אוטומטית (נצבעת באפור לפי הצורה), ותמונה חשופה ברובה נחסמת כולה",
          "בסיסי — רק תוכן בוטה ומפורש נחסם, כל השאר עובר",
          "בנוסף, למי שרוצה: בלי תמונות בכלל (כל תמונה מוחלפת במלבן אפור) ובלי וידאו בדפדפן",
        ],
      },
      {
        h2: "4 רמות גלישה בכרום",
        items: [
          "חיוני בלבד — ממשלה ורשויות, בנקים ואשראי, קופות חולים, חשמל, תחבורה ציבורית, סלולר וביטוח ודפי תשלום. בלי חיפוש ובלי שום אתר אחר",
          "נקי לגמרי — החיוני, ועוד תורה ויהדות, כלים ושירותים, קניות נקיות, חיפוש גוגל מסונן, וכל אתר שהבוט בדק ומצא נקי",
          "נקי + קניות — כמו נקי, ועוד קניות כלליות (אליאקספרס, שיין, טמו, אמזון, יד 2) עם סינון תמונות",
          "פתוח עם סינון — הכול פתוח חוץ מהקטגוריות שנחסמו, עם סינון התמונות המלא",
          "תוספות לכל לקוח: חדשות לציבור החרדי, חדשות כלליות, ספורט, קניות. מה שלא ברמה לא מופיע גם בתוצאות החיפוש בגוגל ובבינג",
        ],
      },
      {
        h2: "מה מקבלים",
        items: [
          "גלישה: סינון תמונות חכם, 4 רמות גלישה, תוצאות חיפוש נקיות, שליחה לבדיקה, כפתור דיווח צף בכרום, חסימת מילות חיפוש, כרום כדפדפן היחיד",
          "וואטסאפ: חסימת תמונות פרופיל, סטטוסים, ערוצים או כל טאב העדכונים, חסימת מדיה, וקישורים שנפתחים בכרום המסונן",
          "אפליקציות: Google Play מנוהל עם בקשת אישור, חנות FilterPhone, חסימה לפי קטגוריות, יוטיוב מסונן (FilterTube), מסלולים ״כשר בלי אינטרנט״ ו״ניווט בלבד״",
          "הגנה: ניהול מכשיר מלא (MDM), חסימת נקודה חמה, קוד הורים, הגנה עצמית, תאימות לנטפרי ולאתרוג, חיסכון בסוללה, החלפת מכשיר לפי מספר טלפון",
          "שירות: תמיכה באפליקציה ובוואטסאפ, בוט שעונה מיד, ועדכון על כל בקשה",
        ],
      },
      {
        h2: "התקנה ב-3 צעדים",
        text: "מורידים את האפליקציה, מתקינים — האפליקציה מובילה צעד-צעד ופותחת לבד כל מסך בהגדרות — ובוחרים רמת סינון, ואנחנו מאשרים ומפעילים. שלוש דרכי התקנה: אוטומטי בלי מחשב דרך ניפוי באגים אלחוטי (אנדרואיד 11 ומעלה, מומלץ), עם Root, או ידני. ברוב הטלפונים בלי איפוס ובלי מחיקת חשבונות: FilterPhone משביתה את החשבונות לכמה שניות, מפעילה את הניהול ומחזירה אותם. נתמך: אנדרואיד 8 ומעלה — סמסונג, שיאומי, רדמי, פוקו, OnePlus, OPPO, פיקסל ועוד. קישור הורדה ישיר: https://api.filterphone.com/download/FilterPhone.apk",
      },
      {
        h2: "שירותים נוספים",
        items: [
          "סינון בסיסי – 100₪ – התקנה תוך 5 דקות לאייפון ואנדרואיד",
          "כושר פליי (Kosher Play) – 70₪ – חנות אפליקציות כשרה + MDM",
          "הדרן (Hadran) – 300₪ – ההגנה ההרמטית ביותר, לא ניתן להסרה",
          "עסקן (Askan) – 300₪ – סינון AI חכם לאנשי עסקים",
          "צריבת גרסה Qin F21 Pro / F25 – 70₪ – גרסה כשרה לשיאומי Qin",
        ],
      },
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": "https://www.filterphone.com/#filterphone-app",
        name: "FilterPhone",
        alternateName: ["פילטר פון", "FilterPhone – סינון לטלפון"],
        operatingSystem: "Android 8.0+",
        applicationCategory: "SecurityApplication",
        inLanguage: "he",
        url: "https://www.filterphone.com/",
        downloadUrl: "https://api.filterphone.com/download/FilterPhone.apk",
        installUrl: "https://api.filterphone.com/download/FilterPhone.apk",
        softwareHelp: "https://www.filterphone.com/install",
        publisher: { "@id": "https://www.filterphone.com/#business" },
        offers: { "@type": "Offer", price: "150", priceCurrency: "ILS", availability: "https://schema.org/InStock" },
        description:
          "אפליקציית סינון לטלפון אנדרואיד: סינון תמונות חכם בשלוש רמות, ארבע רמות גלישה, וואטסאפ מסונן, Google Play מנוהל וניהול מכשיר מלא.",
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "האם הטלפון ״נחסם״?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "לא. הטלפון עובד כרגיל — אפליקציות, וואטסאפ, חנות, כרום — רק עם סינון."
            }
          },
          {
            "@type": "Question",
            "name": "צריך לאפס את הטלפון?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "ברוב הטלפונים לא. ההתקנה האוטומטית לא מוחקת חשבונות ולא מאפסת: FilterPhone משביתה את החשבונות לכמה שניות בלבד, מפעילה את הניהול ומחזירה אותם."
            }
          },
          {
            "@type": "Question",
            "name": "אפשר לשנות רמה אחר כך?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "כן, בכל רגע — דרכנו, ועם קוד הורים אם הוגדר."
            }
          },
          {
            "@type": "Question",
            "name": "אתר נחסם בטעות?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "לוחצים ״שליחה לבדיקה״ — אתר נקי נפתח תוך שניות, ואחרת הבקשה מגיעה אלינו לאישור."
            }
          },
          {
            "@type": "Question",
            "name": "זה עובד בוואטסאפ?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "כן — תמונות פרופיל, סטטוסים, ערוצים, ואפשרות לחסום מדיה. הקישורים נפתחים בכרום המסונן."
            }
          },
          {
            "@type": "Question",
            "name": "על אילו טלפונים?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "אנדרואיד 8 ומעלה — סמסונג, שיאומי, OnePlus, OPPO, פיקסל ועוד. ההתקנה האוטומטית בלי מחשב עובדת מאנדרואיד 11."
            }
          },
          {
            "@type": "Question",
            "name": "זה מאט את הטלפון או את הסוללה?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "לא באופן מורגש — הסינון בנוי לחסוך בסוללה."
            }
          },
          {
            "@type": "Question",
            "name": "אפשר להסיר?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "רק באישור — זה מה שהופך את הסינון לאמין."
            }
          }
        ]
      },
    ],
    links: [
      { href: "/install", text: "מדריך התקנה – סמסונג, שיאומי וכל אנדרואיד" },
      { href: "/filterphone", text: "סינון תמונות – איך זה עובד" },
      { href: "/services", text: "כל שירותי הסינון" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "/pricing", text: "מחירון" },
      { href: "/filtertube", text: "FilterTube – יוטיוב מסונן" },
      { href: "https://api.filterphone.com/download/FilterPhone.apk", text: "הורדת FilterPhone (APK)" },
    ],
  },
  {
    path: "/services",
    title:
      "שירותי סינון טלפון באשדוד | אייפון, גלקסי, אנדרואיד – FilterPhone",
    description:
      "כל שירותי הסינון של FilterPhone במקום אחד: סינון בסיסי 100₪, כושר פליי 70₪, הדרן 300₪, עסקן 300₪ וצריבת גרסה למכשירי Qin 70₪. לכל מכשיר – אייפון, גלקסי, שיאומי ואנדרואיד.",
    keywords:
      "סינון טלפון אשדוד, סינון אייפון, סינון גלקסי, סינון סמסונג, התקנת הדרן, כושר פליי התקנה, עסקן התקנה, צריבת גרסה שיאומי",
    h1: "השירותים שלנו",
    lead: "פתרונות סינון וצריבת גרסאות מקצועיים לכל סוגי המכשירים – שירות מהיר ואמין באשדוד.",
    sections: [
      {
        h2: "סינון טלפונים והגנה דיגיטלית",
        items: [
          "סינון בסיסי לאייפון ואנדרואיד – 100₪",
          "מערכת כושר פליי (Kosher Play) – 70₪",
          "מערכת הדרן (Hadran) – 300₪ – ההגנה ההרמטית ביותר",
          "מערכת סינון עסקן (Askan) – 300₪",
        ],
      },
      {
        h2: "צריבת גרסאות למכשירי שיאומי Qin",
        items: [
          "צריבת גרסה Qin F21 Pro – 70₪",
          "צריבת גרסה Qin F25 – 70₪",
        ],
      },
      {
        h2: "הסינון שלנו – FilterPhone",
        text: "FilterPhone – סינון לטלפון אנדרואיד, 150₪ לשנה למכשיר: סינון תמונות בשלוש רמות, ארבע רמות גלישה, וואטסאפ מסונן וניהול מכשיר מלא. התקנה מהטלפון עצמו, ברוב הטלפונים בלי איפוס. ההמלצה שלנו כיום.",
      },
      {
        h2: "למה לבחור בנו",
        items: [
          "משווק מורשה, לא מתווך: אנחנו מורשים רשמית להתקין הדרן, עסקן וכושר פליי. הצריבה נעשית כאן, במעבדה, ולא נשלחת לאף אחד אחר.",
          "כל מכשיר, כל פלטפורמה: אייפון, סמסונג גלקסי, שיאומי, וואווי וכל אנדרואיד. גם טאבלטים, מחשבים ומכשירי Qin כשרים.",
          "התקנה ביום הפנייה: סינון בסיסי מוכן תוך חמש דקות. צריבה מלאה של הדרן או עסקן – בין 45 ל-90 דקות, בתיאום מראש.",
          "מלווים גם אחרי ההתקנה: רוצים לשנות רמת סינון, לפתוח אפליקציה או להבין איך משהו עובד? מרימים טלפון ופותרים.",
        ],
      },
      {
        h2: "איך זה עובד – שלושה שלבים",
        items: LAB_PROCESS.map((s) => `${s.title}: ${s.body}`),
      },
      {
        h2: "שאלות נפוצות על סינון טלפונים",
        items: SERVICE_FAQS.map((f) => `<strong>${f.q}</strong> ${f.a}`),
      },
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: SERVICE_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: "איך מזמינים סינון טלפון ב-FilterPhone אשדוד",
        description: "שלושה שלבים מפנייה ראשונה ועד מכשיר מסונן ומוכן לשימוש.",
        totalTime: "PT1H",
        estimatedCost: { "@type": "MonetaryAmount", currency: "ILS", value: "100" },
        step: LAB_PROCESS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.body })),
      },
    ],
  },
  {
    path: "/pricing",
    title: "מחירון סינון טלפון 2026 – כמה עולה סינון באשדוד | FilterPhone",
    description:
      "מחירון מלא ושקוף: סינון בסיסי 100₪, כושר פליי 70₪, הדרן 300₪, עסקן 300₪, צריבת גרסה Qin 70₪. מה כלול בכל פתרון, כמה זמן ההתקנה לוקחת ומה קורה לנתונים שבמכשיר.",
    keywords:
      "מחיר סינון טלפון, כמה עולה סינון טלפון, מחירון סינון, מחיר הדרן, מחיר עסקן, מחיר כושר פליי",
    h1: "כמה עולה סינון לטלפון? מחירון סינון טלפונים וצריבת גרסאות",
    lead: "כל המחירים כוללים התקנה, בלי עלויות נסתרות.",
    sections: [
      {
        h2: "מחירון מלא",
        items: [
          "מערכת כושר פליי (Kosher Play) – 70₪ – התקנה כ-30 דקות, ללא מחיקת נתונים",
          "צריבת גרסה Qin F21 Pro – 70₪ – ביצוע 30–60 דקות, נדרש מכשיר מאופס",
          "צריבת גרסה Qin F25 – 70₪ – ביצוע 30–60 דקות, נדרש מכשיר מאופס",
          "סינון בסיסי לאייפון ואנדרואיד – 100₪ – התקנה כ-5 דקות, ללא מחיקת נתונים",
          "מערכת הדרן (Hadran) – 300₪ – צריבה 45–90 דקות, נדרש מכשיר מאופס",
          "מערכת סינון עסקן (Askan) – 300₪ – צריבה 45–90 דקות, נדרש מכשיר מאופס",
        ],
      },
    ],
    links: [
      { href: "/compare", text: "השוואה בין מערכות הסינון" },
      { href: "/services", text: "כל השירותים" },
    ],
  },
  {
    path: "/compare",
    title: "הדרן או עסקן או כושר פליי? השוואת מערכות סינון | FilterPhone",
    description:
      "השוואה מלאה בין מערכות הסינון בישראל: הדרן, עסקן, כושר פליי וסינון בסיסי. רמת סינון, עמידות לאיפוס, מה קורה לנתונים, מחיר ולמי כל מערכת מתאימה.",
    keywords:
      "הדרן או עסקן, השוואת מערכות סינון, מה ההבדל בין הדרן לעסקן, כושר פליי מול הדרן, איזה סינון הכי טוב",
    h1: "הדרן או עסקן, או כושר פליי? השוואת מערכות סינון",
    lead: "אנחנו עובדים מול כל חברות הסינון, ולכן ההשוואה כאן אומרת את זה כמו שזה.",
    sections: [
      {
        h2: "מה ההבדל בין המערכות",
        items: [
          "הדרן (300₪) – רמת הסינון הגבוהה ביותר, לא ניתן להסרה גם באיפוס יצרן, נדרש מכשיר מאופס. מתאים במיוחד לילדים ולנוער.",
          "עסקן (300₪) – צריבה עמוקה עם סינון תמונות מבוסס AI, נבנתה כדי שהמכשיר ימשיך לתפקד לעבודה. נדרש מכשיר מאופס.",
          "כושר פליי (70₪) – חנות אפליקציות כשרה, וואטסאפ מסונן וצריבת MDM שמונעת איפוס. אינה מוחקת נתונים.",
          "סינון בסיסי (100₪) – חסימת אתרים ברמה לבחירה, התקנה תוך 5 דקות, ניתן לשינוי ולהסרה.",
        ],
      },
    ],
    links: [
      { href: "/pricing", text: "מחירון מלא" },
      { href: "/services", text: "כל השירותים" },
    ],
  },
  {
    path: "/services/basic-filtering",
    title: "סינון בסיסי לאייפון ואנדרואיד – 100₪ | FilterPhone אשדוד",
    description:
      "סינון אינטרנט בסיסי לאייפון וגלקסי – התקנה תוך 5 דקות בלבד, חסימת אתרים לא רצויים, מחיר 100₪ בלבד. שירות מהיר באשדוד ☎ 052-718-6881",
    keywords: "סינון בסיסי, מחיר סינון אייפון, סינון זול, חסימת אתרים",
    h1: "סינון בסיסי לאייפון ואנדרואיד – 100₪",
    lead: "פתרון מהיר ויעיל לחסימת תוכן לא רצוי – התקנה תוך 5 דקות בלבד.",
    sections: [
      {
        h2: "רוצים סינון מלא, כולל תמונות?",
        text: "סינון בסיסי חוסם אתרים, אבל לא בודק את התמונות עצמן. מי שרוצה סינון מלא — סינון תמונות בשלוש רמות, רמות גלישה, וואטסאפ מסונן וניהול מכשיר — יכול לבחור ב-FilterPhone, הסינון שפיתחנו, שמותקן מהטלפון עצמו וברוב הטלפונים בלי איפוס. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "/pricing", text: "מחירון סינון טלפונים" },
    ],
  },
  {
    path: "/services/kosher-play",
    title: "כושר פליי (Kosher Play) – 70₪ | חנות אפליקציות כשרה – FilterPhone",
    description:
      "מערכת Kosher Play: חנות אפליקציות כשרה, צריבת MDM למניעת איפוס, וואטסאפ מסונן ללא תמונות פרופיל. התקנה מקצועית באשדוד – 70₪.",
    keywords: "כושר פליי, Kosher Play, MDM, אפליקציות כשרות, וואטסאפ מסונן",
    h1: "מערכת כושר פליי (Kosher Play) – 70₪",
    lead: "חנות אפליקציות כשרה עם צריבת MDM, וואטסאפ מסונן – התקנה מקצועית באשדוד.",
    sections: [
      {
        h2: "כושר פליי, או FilterPhone?",
        text: "כושר פליי נותנת חנות כשרה וצריבת MDM. מי שמחפש חלופה עם סינון תמונות בשלוש רמות, ארבע רמות גלישה ו-Google Play מנוהל יכול לבחור ב-FilterPhone, הסינון שפיתחנו — גם הוא עם ניהול מכשיר מלא, וברוב הטלפונים בלי איפוס. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "/pricing", text: "מחירון סינון טלפונים" },
    ],
  },
  {
    path: "/services/hadran",
    title: "הדרן (Hadran) – 300₪ | ההגנה ההרמטית ביותר – FilterPhone",
    description:
      "מערכת הדרן – ההגנה החזקה וההרמטית ביותר בישראל. צריבה שלא ניתנת להסרה גם באיפוס יצרן. מושלם לילדים ונוער. התקנה ב-300₪.",
    keywords: "הדרן, Hadran, סינון לילדים, הגנה הרמטית, התקנת הדרן אשדוד",
    h1: "מערכת הדרן (Hadran) – 300₪",
    lead: "ההגנה החזקה וההרמטית ביותר בשוק – צריבה מוסמכת שלא ניתנת להסרה בשום צורה.",
    sections: [
      {
        h2: "הדרן או סינון בלי איפוס?",
        text: "הדרן נצרבת עמוק, דורשת מכשיר חדש או מאופס, ושורדת גם איפוס יצרן. מי שלא יכול לאפס את המכשיר יכול לבחור ב-FilterPhone, הסינון שפיתחנו: סינון תמונות בשלוש רמות, ארבע רמות גלישה, וואטסאפ מסונן וניהול מכשיר מלא — מותקן מהטלפון עצמו, ברוב הטלפונים בלי איפוס. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "/pricing", text: "מחירון סינון טלפונים" },
    ],
  },
  {
    path: "/services/askan",
    title: "עסקן (Askan) – 300₪ | סינון AI חכם לאנשי עסקים – FilterPhone",
    description:
      "מערכת עסקן – סינון AI חכם עם צריבה עמוקה, מיועד לאנשי עסקים. מסנן תמונות מתקדם, מקום אמין באשדוד ☎ 052-718-6881",
    keywords: "עסקן, Askan, סינון AI, סינון לאנשי עסקים",
    h1: "מערכת סינון עסקן (Askan) – 300₪",
    lead: "צריבה מקצועית עם מסנן AI חכם – לאנשי עסקים שמחפשים סינון ברמה הגבוהה ביותר.",
    sections: [
      {
        h2: "עסקן, או סינון בלי איפוס?",
        text: "עסקן היא צריבה עמוקה שנבנתה כדי שהמכשיר ימשיך לתפקד, והיא דורשת מכשיר מאופס. מי שלא רוצה לאפס יכול לבחור ב-FilterPhone, הסינון שפיתחנו וההמלצה שלנו כיום: הטלפון נשאר חכם ופתוח, עם סינון תמונות בשלוש רמות, רמות גלישה וניהול מכשיר מלא. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "/pricing", text: "מחירון סינון טלפונים" },
    ],
  },
  {
    path: "/services/qin-f21-pro",
    title: "צריבת גרסה Qin F21 Pro – 70₪ | FilterPhone אשדוד",
    description:
      "צריבת גרסה כשרה ומותאמת למכשיר שיאומי Qin F21 Pro. גרסה יציבה, סינון מובנה. התקנה מקצועית באשדוד – 70₪.",
    keywords: "Qin F21 Pro, צריבת גרסה שיאומי, שיאומי כשר",
    h1: "צריבת גרסה Qin F21 Pro – 70₪",
    lead: "צריבת גרסה כשרה ומותאמת למכשיר שיאומי Qin F21 Pro.",
    sections: [
      {
        h2: "וגם לטלפון החכם שבבית",
        text: "מכשיר Qin מגיע מסונן מהרגע הראשון. לטלפון החכם שבבית יש לנו את FilterPhone, הסינון שפיתחנו — סינון תמונות, רמות גלישה ווואטסאפ מסונן, וברוב הטלפונים בלי איפוס. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
    ],
  },
  {
    path: "/services/qin-f25",
    title: "צריבת גרסה Qin F25 – 70₪ | FilterPhone אשדוד",
    description:
      "צריבת גרסה כשרה ומותאמת למכשיר שיאומי Qin F25. גרסה יציבה, סינון מובנה. התקנה מקצועית באשדוד – 70₪.",
    keywords: "Qin F25, צריבת גרסה שיאומי, שיאומי כשר",
    h1: "צריבת גרסה Qin F25 – 70₪",
    lead: "צריבת גרסה כשרה ומותאמת למכשיר שיאומי Qin F25.",
    sections: [
      {
        h2: "וגם לטלפון החכם שבבית",
        text: "מכשיר Qin מגיע מסונן מהרגע הראשון. לטלפון החכם שבבית יש לנו את FilterPhone, הסינון שפיתחנו — סינון תמונות, רמות גלישה ווואטסאפ מסונן, וברוב הטלפונים בלי איפוס. 150₪ לשנה.",
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — הסינון שלנו לטלפון אנדרואיד" },
      { href: "/compare", text: "השוואת מערכות סינון" },
    ],
  },
  {
    path: "/about",
    title: "אודות FilterPhone – פילטר פון | מעבדת סינון טלפונים באשדוד",
    description:
      "FilterPhone (פילטר פון) היא מעבדה באשדוד לסינון טלפונים וצריבת גרסאות. משווק מורשה של הדרן, עסקן וכושר פליי, עם ניסיון בכל סוגי המכשירים.",
    keywords: "אודות FilterPhone, פילטר פון אשדוד, מעבדת סינון אשדוד",
    h1: "אודות FilterPhone",
    lead: "מעבדה באשדוד לסינון טלפונים, טאבלטים ומחשבים. משווק מורשה של חברות הסינון המובילות בישראל – ולכן ההמלצה נקבעת לפי הצורך, לא לפי מוצר.",
  },
  {
    path: "/contact",
    title: "צור קשר – FilterPhone פילטר פון אשדוד | 052-718-6881",
    description:
      "יצירת קשר עם FilterPhone באשדוד לשירותי סינון טלפון. טלפון 052-718-6881, וואטסאפ זמין, חטיבת גבעתי 2, כניסה ו׳, רובע ג׳. שירות בתיאום מראש, בדרך כלל ביום הפנייה.",
    keywords: "צור קשר FilterPhone, טלפון פילטר פון, כתובת סינון אשדוד",
    h1: "צור קשר – FilterPhone",
    lead: "טלפון: 052-718-6881 | כתובת: חטיבת גבעתי 2, כניסה ו׳, רובע ג׳, אשדוד | שעות: א׳-ה׳ 09:00-19:00, ו׳ 09:00-13:00",
  },
  {
    path: "/filterphone",
    title: "סינון תמונות לטלפון – שלוש רמות | FilterPhone פילטר פון",
    image: "/filterphone-og.jpg",
    imageAlt: "FilterPhone – סינון תמונות בשלוש רמות",
    description:
      "איך סינון התמונות של FilterPhone עובד: כל תמונה נבדקת בשרת לפני שהיא מוצגת, בשלוש רמות — מחמיר, בינוני ובסיסי. חשיפה נצבעת באפור לפי הצורה, בכרום ובאפליקציות.",
    keywords:
      "סינון תמונות, סינון תמונות לטלפון, סינון תמונות אנדרואיד, מסנן תמונות, חסימת תמונות, אפליקציה לסינון תמונות, סינון תמונות בכרום, סינון תמונות וואטסאפ, FilterPhone, פילטר פון",
    h1: "סינון תמונות לטלפון – איך זה עובד ב-FilterPhone",
    lead: "ב-FilterPhone כל תמונה נבדקת בשרת לפני שהיא מגיעה למסך — בכל אתר בכרום ובאפליקציות שאפשר לסנן. שלוש רמות לבחירה, וברמה הבינונית לא חוסמים תמונה שלמה: מסתירים רק את מה שצריך.",
    sections: [
      {
        h2: "שלוש רמות סינון תמונות",
        items: [
          "מחמיר — הרמה השמורה ביותר: נופים, מוצרים ותמונות של גברים עוברים, כל השאר נחסם. ברירת המחדל ללקוח חדש",
          "בינוני — תמונות צנועות עוברות; חשיפה מוסתרת אוטומטית ונצבעת באפור לפי הצורה, ותמונה חשופה ברובה נחסמת כולה",
          "בסיסי — רק תוכן בוטה ומפורש נחסם",
          "בנוסף: בלי תמונות בכלל, ובלי וידאו בדפדפן",
        ],
      },
      {
        h2: "מה קורה לתמונה בדרך למסך",
        items: [
          "תמונה שכבר נבדקה עוברת מיד מהזיכרון, בלי בדיקה חוזרת",
          "סיווג — המנוע מזהה מה יש בתמונה",
          "זיהוי תוכן בוטה — נחסם בכל רמה",
          "ברמה הבינונית: זיהוי הצורה וצביעה באפור רק של מה שצריך, כל אדם בנפרד",
          "תמונה שלא נבדקה לא מוצגת — ברמות מחמיר ובינוני היא נחסמת",
          "השרת שלנו, בישראל; התעבורה מוצפנת מהטלפון אל השרת",
        ],
      },
      {
        h2: "45 חסימות ב-12 נושאים",
        text: "מלבד רמת התמונות, כל מכשיר מקבל רשימת מתגים: תמונות ווידאו, וואטסאפ והודעות, רשתות חברתיות, גוגל ואנדרואיד, דפדפנים, וידאו ומוזיקה, קניות, חדשות וספורט, בינה מלאכותית, משחקים, היכרויות והגנה מפני עקיפה. השינוי חל תוך שניות.",
      },
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": "https://www.filterphone.com/#filterphone-app",
        name: "FilterPhone",
        operatingSystem: "Android 8.0+",
        applicationCategory: "SecurityApplication",
        inLanguage: "he",
        url: "https://www.filterphone.com/",
        downloadUrl: "https://api.filterphone.com/download/FilterPhone.apk",
        offers: { "@type": "Offer", price: "150", priceCurrency: "ILS", availability: "https://schema.org/InStock" },
        description: "סינון תמונות לטלפון אנדרואיד בשלוש רמות: כל תמונה נבדקת בשרת לפני שהיא מוצגת.",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "בית",
            "item": "https://www.filterphone.com/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "סינון תמונות",
            "item": "https://www.filterphone.com/filterphone"
          }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "מה ההבדל בין שלוש רמות סינון התמונות?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "מחמיר — הרמה השמורה ביותר: נופים, מוצרים ותמונות של גברים עוברים, וכל השאר נחסם. זו ברירת המחדל ללקוח חדש. בינוני — תמונות צנועות עוברות, חשיפה מוסתרת אוטומטית ונצבעת באפור לפי הצורה, ותמונה חשופה ברובה נחסמת כולה. בסיסי — רק תוכן בוטה ומפורש נחסם."
            }
          },
          {
            "@type": "Question",
            "name": "מה זה ״נצבע באפור לפי הצורה״?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "במקום לחסום או לטשטש תמונה שלמה, המנוע מזהה את הצורה בתוך התמונה וצובע באפור רק את מה שצריך להסתיר. כל אדם בתמונה מסווג בנפרד, כך שהצביעה חלה רק על מי שצריך."
            }
          },
          {
            "@type": "Question",
            "name": "איפה סינון התמונות פועל?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "בכל אתר בכרום, ובאפליקציות שאפשר לסנן. באפליקציות שאי אפשר לסנן, ברמות מחמיר ובינוני התמונות פשוט לא נטענות. תמונות פרופיל בוואטסאפ מכוסות בנפרד, גם אלה שכבר שמורות בטלפון."
            }
          },
          {
            "@type": "Question",
            "name": "מה קורה אם המנוע לא מצליח לבדוק תמונה?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "ברמות מחמיר ובינוני — התמונה נחסמת. המערכת לא מציגה תמונה שלא נבדקה."
            }
          },
          {
            "@type": "Question",
            "name": "אפשר לחסום את כל התמונות?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "כן. מעבר לרמה אפשר לבחור ״בלי תמונות בכלל״ — כל תמונה מוחלפת במלבן אפור — וגם ״בלי וידאו בדפדפן״."
            }
          }
        ]
      },
    ],
    links: [
      { href: "/", text: "FilterPhone — כל מה שיש בסינון" },
      { href: "/install", text: "מדריך התקנה" },
      { href: "/compare", text: "השוואת מערכות סינון" },
      { href: "https://api.filterphone.com/download/FilterPhone.apk", text: "הורדת FilterPhone (APK)" },
    ],
  },
  buildInstallRoute(),
  ...buildLandingRoutes(),
  {
    path: "/filtertube",
    title: "FilterTube (פילטר טיוב) – יוטיוב ויוטיוב מיוזיק מסוננים להורדה APK",
    image: "/filtertube-og.jpg",
    imageAlt: "FilterTube – יוטיוב ויוטיוב מיוזיק מסוננים, אפליקציה לאנדרואיד",
    description:
      "FilterTube – אפליקציה אחת בעברית לאנדרואיד ובה יוטיוב מסונן וגם יוטיוב מיוזיק מסונן, להורדה חינם. שלוש רמות סינון, מצב הכל כאודיו, מיקסים, נגן ברקע, הורדות אופליין, קוד הורים וללא פרסומות. חלופה חוקית לאפליקציות יוטיוב פרוצות.",
    keywords:
      "יוטיוב מסונן, יוטיוב מסונן להורדה, יוטיוב כשר, יוטיוב פרוץ, יוטיוב פרוץ להורדה, יוטיוב APK, FilterTube, FilterTube APK, FilterMusic, פילטר טיוב, יוטיוב מיוזיק מסונן, יוטיוב עם מיוזיק, יוטיוב מיוזיק כשר, מוזיקה כשרה אפליקציה, נגן מוזיקה כשר, YouTube Vanced חלופה, YouTube ReVanced עברית, NewPipe עברית, סינון יוטיוב, סינון ליוטיוב, יוטיוב לילדים, יוטיוב לחרדים, יוטיוב דתי, יוטיוב ללא פרסומות, נגן יוטיוב ברקע, יוטיוב אופליין, אפליקציית יוטיוב מסונן לאנדרואיד",
    h1: "FilterTube — יוטיוב כשר ומסונן להורדה, ללא פרסומות: יוטיוב ומיוזיק, אחרי סינון",
    lead: "FilterTube היא אפליקציית אנדרואיד אחת ובה שני עולמות: FilterTube – יוטיוב מסונן, ו-FilterMusic – יוטיוב מיוזיק מסונן. מחליפים ביניהם במתג אחד. שלוש רמות סינון, קוד הורים שנועל אותן, מצב ״הכל כאודיו״ ונגן ברקע – וללא פרסומות ותגובות. חלופה חוקית לאפליקציות יוטיוב פרוצות. 30 יום פרימיום חינם.",
    sections: [
      {
        h2: "אפליקציה אחת, שני בתים: FilterTube ו-FilterMusic",
        items: [
          "FilterTube – יוטיוב מסונן: פיד, חיפוש, שורטס, שידורים חיים וערוצי תורה",
          "FilterMusic – יוטיוב מיוזיק מסונן: בחירה מהירה, מיקס יומי אישי ומיקס לכל זמר",
          "רדיו שממשיך מכל שיר, ותור ניגון עם ״הבא בתור״",
          "מחליפים בין השניים במתג אחד בראש המסך – אותה רמת סינון ואותו קוד הורים",
        ],
      },
      {
        h2: "התכונות המרכזיות של FilterTube",
        items: [
          "רמת מחמיר: כל התוכן מוצג כווידאו, המוזיקה נשמעת כאודיו בלבד בלי קליפים, וערוצי ״דתי לייט״ אינם מוצגים",
          "רמת רגיל: כמו מחמיר, אבל גם המוזיקה מוצגת כווידאו",
          "רמת דתי לייט: מוסיפה שירים חילוניים בביצוע גברים בלבד, שמתנגנים כאודיו בלבד",
          "מתג ״הכל כאודיו״ – חל על כל רמות הסינון: גם שיעורים, גם חדשות וגם מוזיקה יישמעו ולא ייראו",
          "נגן ברקע וחלון צף – גם כשהמסך נעול",
          "הורדות לצפייה והאזנה אופליין, עם מנהל הורדות",
          "קוד הורים שנועל את רמת הסינון ואת הצגת השורטס",
          "סנכרון ענן – החשבון, הלייקים והספרייה עוברים איתכם למכשיר הבא",
          "התראה על סרטון חדש בערוץ מאושר בלבד",
          "שיתוף האפליקציה בקישור, בקוד QR או בהעברת קובץ ההתקנה בבלוטות'",
          "ללא פרסומות וללא תגובות",
          "30 יום פרימיום חינם – ללא כרטיס אשראי ובלי חשבון גוגל",
          "אנדרואיד 7.0 ומעלה",
        ],
      },
      {
        h2: "מי מחליט אילו ערוצים נכנסים",
        text: "כל ערוץ ברשימה נבדק ואושר ידנית על ידי אדם – לא על ידי בינה מלאכותית ולא באופן אוטומטי. מה שלא אושר פשוט לא קיים באפליקציה, גם לא בתוצאות החיפוש. זה ההבדל בין סינון אמיתי לבין חסימה לפי מילות מפתח.",
      },
      {
        h2: "יוטיוב מיוזיק מסונן – נגן מוזיקה כשר",
        text: "מי שחיפש יוטיוב עם מיוזיק בגרסה מסוננת מקבל את שניהם בהתקנה אחת. FilterMusic נותן מסך בית מוזיקלי, מיקס יומי שנבנה ממה שאתם שומעים, מיקס נפרד לכל זמר, רדיו לפי שיר וספרייה עם לייקים והורדות. הנגן ממשיך ברקע ובמסך נעול, בלי פרסומות ובלי מנוי.",
      },
      {
        h2: "החלופה הכשרה ליוטיוב פרוץ",
        text: "מחפשים יוטיוב פרוץ להורדה? FilterTube נותנת את כל התכונות של יוטיוב פרימיום ואפליקציות פרוצות – הורדות, נגן ברקע, ללא פרסומות – בסביבה חוקית, בטוחה וכשרה לחלוטין, ללא סיכון של APK ממקור לא מוכר, ועם סינון אנושי אמיתי לפני שהתוכן מוצג.",
      },
      {
        h2: "איך מורידים את יוטיוב המסונן?",
        text: "לוחצים על כפתור ההורדה בעמוד ומקבלים את קובץ ה-APK הרשמי של FilterTube. ההתקנה חינמית, לא דורשת חשבון גוגל ולא דורשת רוט. מתאים לאנדרואיד 7.0 ומעלה. קישור הורדה ישיר: https://filter-tube-52d8e.web.app/download/FilterTube.apk",
      },
      {
        h2: "למי זה מתאים?",
        text: "להורים שרוצים יוטיוב לילדים בלי הפתעות, לבחורי ישיבה ולציבור החרדי והדתי שמחפשים יוטיוב כשר ומוזיקה כשרה, ולכל מי שרוצה יוטיוב ומוזיקה ללא פרסומות בצורה חוקית. מחפשים גם סינון לטלפון עצמו? ראו את שירותי הסינון שלנו – הדרן, עסקן וכושר פליי.",
      },
    ],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "FilterTube – יוטיוב ויוטיוב מיוזיק מסוננים",
        alternateName: [
          "פילטר טיוב", "FilterTube APK", "FilterMusic", "פילטר מיוזיק",
          "יוטיוב כשר", "יוטיוב מסונן", "יוטיוב מיוזיק מסונן",
        ],
        operatingSystem: "Android 7.0+",
        applicationCategory: "MultimediaApplication",
        applicationSubCategory: "VideoApplication",
        inLanguage: "he",
        url: "https://www.filterphone.com/filtertube",
        downloadUrl: APK_URL,
        installUrl: APK_URL,
        offers: { "@type": "Offer", price: "0", priceCurrency: "ILS", availability: "https://schema.org/InStock" },
        description:
          "אפליקציה אחת בעברית לאנדרואיד ובה יוטיוב מסונן ויוטיוב מיוזיק מסונן. חלופה חוקית ליוטיוב פרוץ / YouTube Vanced / NewPipe: 3 רמות סינון, מצב הכל כאודיו, מיקסים, נגן ברקע, חלון צף, הורדות אופליין ואפס פרסומות.",
        publisher: { "@type": "Organization", name: "FilterPhone", url: "https://www.filterphone.com" },
        screenshot: [
          "https://www.filterphone.com/filtertube/feed.jpg",
          "https://www.filterphone.com/filtertube/music.jpg",
          "https://www.filterphone.com/filtertube/levels.jpg",
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: "https://www.filterphone.com/" },
          { "@type": "ListItem", position: 2, name: "יוטיוב מסונן – FilterTube", item: "https://www.filterphone.com/filtertube" },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "מה זה יוטיוב מסונן ואיך מורידים אותו?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "יוטיוב מסונן הוא נגן וידאו שמציג רק תוכן שעבר סינון. FilterTube היא אפליקציית אנדרואיד חינמית להורדה כקובץ APK מהעמוד שלנו, ללא צורך בחשבון וללא רוט.",
            },
          },
          {
            "@type": "Question",
            name: "מה זה FilterMusic, ומה הקשר ליוטיוב מיוזיק?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "FilterMusic הוא מצב המוזיקה של FilterTube, ומחליף בפועל את יוטיוב מיוזיק. מחליפים אליו במתג בראש המסך ומקבלים מסך בית מוזיקלי, מיקס יומי אישי, מיקס לכל זמר, רדיו וספרייה – מתוך אותה רשימת ערוצים מאושרת ובלי פרסומות.",
            },
          },
          {
            "@type": "Question",
            name: "האם FilterTube חלופה ליוטיוב פרוץ?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "כן. FilterTube מספקת את כל התכונות של יוטיוב פרוץ, YouTube Vanced ו-NewPipe – הורדות, נגן ברקע וללא פרסומות – בסביבה מסוננת, כשרה וחוקית.",
            },
          },
          {
            "@type": "Question",
            name: "מי מחליט אילו ערוצים נכנסים לאפליקציה?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "כל ערוץ ברשימה נבדק ואושר ידנית על ידי אדם – לא על ידי בינה מלאכותית ולא באופן אוטומטי. מה שלא אושר פשוט לא קיים באפליקציה.",
            },
          },
          {
            "@type": "Question",
            name: "האם הפרימיום חינם?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "כן, 30 יום פרימיום חינם הכוללים הורדות, נגן ברקע וחלון צף, ללא צורך באמצעי תשלום.",
            },
          },
        ],
      },
    ],
    links: [
      { href: "/services", text: "שירותי סינון טלפונים באשדוד" },
      { href: "/services/hadran", text: "סינון הדרן" },
      { href: "/services/kosher-play", text: "כושר פליי" },
      {
        href: APK_URL,
        text: "הורדת FilterTube APK – יוטיוב ומיוזיק מסוננים",
      },
    ],
  },
  {

    path: "/blog",
    title: "מדריכים על סינון טלפון – הבלוג של FilterPhone",
    description:
      "מדריכים וטיפים על סינון טלפון, חסימת אינטרנט, בחירת מערכת סינון, מכשירי Qin וסינון לילדים. הידע שצברנו במעבדה, בכתב.",
    keywords: "מדריך סינון טלפון, מאמרים סינון, מדריך הדרן, מדריך כושר פליי",
    h1: "מדריכים על סינון טלפון",
    lead: "מדריכים קצרים וענייניים על סינון, חסימת תוכן ובחירת המערכת הנכונה.",
  },
  {
    path: "/privacy",
    title: "מדיניות פרטיות | FilterPhone",
    description:
      "מדיניות הפרטיות של FilterPhone – איך אנו שומרים על הפרטיות שלכם בעת שימוש באתר ובשירותים שלנו.",
    h1: "מדיניות פרטיות",
    lead: "FilterPhone מחויבת לשמירה על פרטיותכם. מסמך זה מפרט את אופן השימוש במידע שאנו אוספים.",
  },
  {
    path: "/refund-policy",
    title: "מדיניות החזרים | FilterPhone",
    description:
      "מדיניות החזרים וביטולים של FilterPhone – מידע על זכויות הצרכן וביטולי עסקה.",
    h1: "מדיניות החזרים",
    lead: "במסמך זה תמצאו את המידע המלא על מדיניות ההחזרים והביטולים שלנו.",
  },
  {
    path: "/my-account",
    title: "אזור אישי – ניהול הסינון שלי | FilterPhone",
    description:
      "התחבר לאזור האישי שלך ב-FilterPhone לניהול רמת הסינון, צפייה בסטטיסטיקות, הורדת קונפיג VPN ושליחת בקשות לשינוי הגדרות.",
    keywords: "אזור אישי, ניהול סינון, FilterPhone login, פילטר פון התחברות",
    h1: "אזור אישי – FilterPhone",
    lead: "התחבר כדי לראות את סטטוס הסינון שלך, לעדכן הגדרות ולשלוח בקשות.",
    noindex: true,
  },
  {
    path: "/crm-dashboard",
    title: "ניהול CRM – פאנל מנהלים | FilterPhone",
    description:
      "פאנל ניהול CRM ל-FilterPhone: ניהול לקוחות, בקשות, לוגים, VPN, AdGuard וסינון תמונות.",
    h1: "פאנל ניהול CRM",
    lead: "כניסה למנהלים בלבד.",
    noindex: true,
  },
];

// Generate the fallback body content for a route
function buildFallback(route) {
  const sections = (route.sections || [])
    .map((s) => {
      if (s.items) {
        return `<section><h2>${s.h2}</h2><ul>${s.items
          .map((i) => `<li>${i}</li>`)
          .join("")}</ul></section>`;
      }
      return `<section><h2>${s.h2}</h2><p>${s.text || ""}</p></section>`;
    })
    .join("");

  return `<div id="seo-fallback" aria-hidden="true" style="position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0;">
    <header>
      <h1>${route.h1}</h1>
      <p>${route.lead}</p>
    </header>
    <nav aria-label="ניווט ראשי">
      <ul>
        <li><a href="/">דף הבית</a></li>
        <li><a href="/install">מדריך התקנה ל-FilterPhone</a></li>
        <li><a href="/filterphone">סינון תמונות</a></li>
        <li><a href="/phone-filtering">איך בוחרים סינון לטלפון</a></li>
        <li><a href="/internet-filtering">סינון אינטרנט</a></li>
        <li><a href="/samsung-filtering">סינון לסמסונג גלקסי</a></li>
        <li><a href="/xiaomi-filtering">סינון לשיאומי</a></li>
        <li><a href="/kosher-phone">טלפון כשר עם אינטרנט</a></li>
        <li><a href="/services">שירותים</a></li>
        <li><a href="/pricing">מחירון</a></li>
        <li><a href="/compare">השוואת מערכות סינון</a></li>
        <li><a href="/filtertube">FilterTube – יוטיוב מסונן</a></li>
        <li><a href="/about">אודות</a></li>
        <li><a href="/blog">מדריכים</a></li>
        <li><a href="/contact">צור קשר</a></li>
      </ul>
    </nav>
    ${sections}
    ${(route.links || []).length ? `<nav aria-label="קישורים נוספים"><ul>${route.links
      .map((l) => `<li><a href="${l.href}">${l.text}</a></li>`)
      .join("")}</ul></nav>` : ""}
    <section>
      <h2>צור קשר</h2>
      <p>טלפון: <a href="tel:+972527186881">052-718-6881</a></p>
      <p>כתובת: חטיבת גבעתי 2, כניסה ו׳, רובע ג׳, אשדוד</p>
      <p>שעות: ראשון-חמישי 09:00-19:00, שישי 09:00-13:00</p>
    </section>
  </div>`;
}

// Each page is its own chunk (see src/App.tsx). Without a hint the browser only
// learns it needs that chunk after the main bundle has run, so the two download one
// after the other. A modulepreload for the page's chunk, and for what it imports,
// lets them download together. Read from Vite's manifest.
const PAGE_MODULES = [
  [/^\/filtertube$/, "src/pages/FilterTube.tsx"],
  [/^\/filterphone$/, "src/pages/FilterPhoneApp.tsx"],
  [/^\/install$/, "src/pages/Install.tsx"],
  [/^\/services$/, "src/pages/Services.tsx"],
  [/^\/services\/.+/, "src/pages/ServiceDetail.tsx"],
  [/^\/pricing$/, "src/pages/Pricing.tsx"],
  [/^\/compare$/, "src/pages/Compare.tsx"],
  [/^\/about$/, "src/pages/About.tsx"],
  [/^\/contact$/, "src/pages/Contact.tsx"],
  [/^\/blog$/, "src/pages/Blog.tsx"],
  [/^\/blog\/.+/, "src/pages/BlogPost.tsx"],
  [/^\/privacy$/, "src/pages/PrivacyPolicy.tsx"],
  [/^\/refund-policy$/, "src/pages/RefundPolicy.tsx"],
  [/^\/(phone-filtering|internet-filtering|samsung-filtering|xiaomi-filtering|kosher-phone)$/, "src/pages/Landing.tsx"],
];

async function loadManifest() {
  const file = path.join(distDir, ".vite", "manifest.json");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

function preloadsFor(routePath, manifest) {
  if (!manifest) return [];
  const entry = PAGE_MODULES.find(([re]) => re.test(routePath));
  if (!entry || !manifest[entry[1]]) return [];
  // The main bundle and what it imports statically are already loaded by index.html.
  const main = Object.values(manifest).find((m) => m.isEntry);
  const loaded = new Set([main?.file, ...(main?.imports ?? []).map((k) => manifest[k]?.file)]);
  const files = new Set();
  const walk = (key) => {
    const m = manifest[key];
    if (!m || files.has(m.file)) return;
    files.add(m.file);
    (m.imports ?? []).forEach(walk);
  };
  walk(entry[1]);
  return [...files].filter((f) => f && !loaded.has(f));
}

// Private pages stay client-rendered. So do the blog pages: their content comes
// from the database, which the build-time render does not query, so their real
// HTML would be an empty shell; the crawler summary built from the posts is better.
function ssrEligible(route) {
  return !route.noindex && route.path !== "/blog" && !route.path.startsWith("/blog/");
}

async function loadRenderer() {
  const file = path.resolve(__dirname, "..", "dist-ssr", "entry-server.js");
  try {
    await stat(file);
  } catch {
    console.warn("[prerender] dist-ssr/entry-server.js not found; pages stay client-rendered.");
    return null;
  }
  try {
    const mod = await import(pathToFileURL(file).href);
    return mod.render;
  } catch (err) {
    console.warn("[prerender] could not load the server renderer; pages stay client-rendered:", err?.message ?? err);
    return null;
  }
}

// The site's single stylesheet, put straight into each page. As a separate file it
// blocks the first paint for a whole extra round trip on a phone; inline, the page
// draws as soon as its HTML arrives. It is about 19KB compressed.
async function inlineStylesheet(template) {
  const m = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
  if (!m) return template;
  try {
    const css = await readFile(path.join(distDir, m[1]), "utf8");
    // A "</style" inside the CSS would end the element early.
    if (/<\/style/i.test(css)) return template;
    return template.replace(m[0], () => `<style>${css}</style>`);
  } catch {
    return template;
  }
}

// Inject route-specific metadata into the built index.html template
function injectRoute(template, route) {
  const fullUrl = `${SITE_URL}${route.path === "/" ? "/" : route.path}`;
  const escTitle = escapeHtml(route.title);
  const escDesc = escapeHtml(route.description);
  const escKw = route.keywords ? escapeHtml(route.keywords) : "";

  let html = template;

  // robots (noindex for private routes)
  if (route.noindex) {
    html = html.replace(
      /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="robots" content="noindex, nofollow" />`,
    );
    html = html.replace(
      /<meta\s+name=["']googlebot["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="googlebot" content="noindex, nofollow" />`,
    );
  }

  // <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escTitle}</title>`);
  // meta description
  html = html.replace(
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${escDesc}" />`,
  );
  // canonical
  html = html.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${fullUrl}" />`,
  );
  // og:title
  html = html.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${escTitle}" />`,
  );
  // og:description
  html = html.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${escDesc}" />`,
  );
  // og:url
  html = html.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:url" content="${fullUrl}" />`,
  );
  // twitter:title
  html = html.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escTitle}" />`,
  );
  // twitter:description
  html = html.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escDesc}" />`,
  );

  // Social preview image. Link-preview bots (WhatsApp, Telegram, Facebook) never
  // run JavaScript, so react-helmet's og:image never reaches them — only this does.
  if (route.image) {
    // A blog post may carry a fully-qualified image URL; site routes use a path.
    const img = escapeHtml(
      /^https?:\/\//i.test(route.image) ? route.image : `${SITE_URL}${route.image}`,
    );
    const imgAlt = escapeHtml(route.imageAlt || route.title);
    const w = String(route.imageWidth || 1200);
    const h = String(route.imageHeight || 630);
    html = html.replace(
      /<meta\s+property=["']og:image["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:image" content="${img}" />`,
    );
    html = html.replace(
      /<meta\s+property=["']og:image:secure_url["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:image:secure_url" content="${img}" />`,
    );
    html = html.replace(
      /<meta\s+property=["']og:image:width["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:image:width" content="${w}" />`,
    );
    html = html.replace(
      /<meta\s+property=["']og:image:height["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:image:height" content="${h}" />`,
    );
    html = html.replace(
      /<meta\s+property=["']og:image:alt["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:image:alt" content="${imgAlt}" />`,
    );
    html = html.replace(
      /<meta\s+name=["']twitter:image["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="twitter:image" content="${img}" />`,
    );
    html = html.replace(
      /<meta\s+name=["']twitter:image:alt["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="twitter:image:alt" content="${imgAlt}" />`,
    );
  }
  // keywords (only for routes that specify)
  if (escKw) {
    html = html.replace(
      /<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="keywords" content="${escKw}" />`,
    );
  }
  // itemprop name / description
  html = html.replace(
    /<meta\s+itemprop=["']name["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta itemprop="name" content="${escTitle}" />`,
  );
  html = html.replace(
    /<meta\s+itemprop=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta itemprop="description" content="${escDesc}" />`,
  );

  // Route-specific JSON-LD (structured data visible without JavaScript).
  //
  // Marked data-rh so react-helmet-async treats these as its own: when the page
  // mounts, Helmet removes them and writes the component's version. Without the
  // marker both copies stayed, and every page that declared FAQPage in both
  // places rendered two of them — the duplicate Search Console reports.
  // The site-wide graph in index.html carries no marker and is left alone.
  if (route.jsonLd && route.jsonLd.length) {
    const blocks = route.jsonLd
      .map((obj) => `<script type="application/ld+json" data-rh="true">${JSON.stringify(obj)}</script>`)
      .join("\n    ");
    html = html.replace("</head>", `  ${blocks}\n  </head>`);
  }

  // Replace the crawler fallback inside #root with the route-specific one.
  // The attributes may be spread over several lines, so match the opening tag
  // by its id rather than by exact spacing; the block itself contains no nested
  // <div>, so the first `</div></div>` pair closes it and then #root.
  if (route.preloads?.length) {
    const links = route.preloads
      .map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`)
      .join("\n    ");
    html = html.replace("</head>", `  ${links}\n  </head>`);
  }

  // A page rendered by src/entry-server.tsx replaces the whole of #root: real,
  // visible content that React takes over in place (data-ssr tells src/main.tsx
  // to hydrate). Nothing else may sit inside #root, or hydration would not match.
  if (route.ssrHtml) {
    const rootPattern = /<div id="root">[\s\S]*?<div\s[^>]*id="seo-fallback"[\s\S]*?<\/div>\s*<\/div>/;
    if (!rootPattern.test(html)) {
      throw new Error(`[prerender] Could not find #root with its fallback for ${route.path}.`);
    }
    return html.replace(rootPattern, () => `<div id="root" data-ssr="${route.path}">${route.ssrHtml}</div>`);
  }

  const fallback = buildFallback(route);
  const fallbackPattern = /<div\s[^>]*id="seo-fallback"[\s\S]*?<\/div>\s*<\/div>/;
  if (!fallbackPattern.test(html)) {
    throw new Error(
      `[prerender] Could not find the #seo-fallback block for ${route.path}. ` +
        "index.html changed shape — every route would otherwise ship the home page's fallback content.",
    );
  }
  html = html.replace(fallbackPattern, `${fallback}\n    </div>`);

  return html;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Blog posts live in Supabase, not in this file, so they have to be pulled in at
 * build time. Without this every /blog/<slug> URL is a hard 404: no static file
 * exists and the SPA fallback never gets a chance to run.
 *
 * A failure here must never break the build - it just means no post pages this
 * time round, and the deploy is still good.
 */
/**
 * Vite loads .env itself, but this script runs as plain Node and would not see
 * it - so a build could silently skip the blog posts. Read it here so every
 * environment agrees on what gets prerendered.
 */
async function loadDotEnv() {
  try {
    const raw = await readFile(path.resolve(__dirname, "..", ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i.exec(line);
      if (!match) continue;
      const [, key, rawValue] = match;
      // Real environment variables always win over the checked-in file.
      if (process.env[key]) continue;
      process.env[key] = rawValue.replace(/^["']|["']$/g, "");
    }
  } catch {
    // No .env is normal on CI, where the variables are already set.
  }
}

async function fetchBlogRoutes() {
  await loadDotEnv();
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) {
    console.warn("[prerender] Supabase env missing - skipping blog post pages.");
    return [];
  }

  let posts;
  try {
    const url =
      `${base}/rest/v1/blog_posts` +
      `?select=slug,title,excerpt,meta_title,meta_description,category,featured_image,created_at,updated_at` +
      `&published=eq.true&order=created_at.desc`;
    const res = await fetch(url, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    posts = await res.json();
  } catch (err) {
    console.warn(`[prerender] Could not load blog posts (${err.message}) - skipping.`);
    return [];
  }

  if (!Array.isArray(posts) || posts.length === 0) return [];

  return posts
    .filter((post) => post && typeof post.slug === "string" && post.slug)
    .map((post) => {
      const url = `${SITE_URL}/blog/${post.slug}`;
      const published = post.created_at || undefined;
      const modified = post.updated_at || post.created_at || undefined;
      const description =
        post.meta_description || post.excerpt || `${post.title} - מדריך מאת FilterPhone.`;
      // A post may carry its own image; otherwise the site card is a safe default.
      const image = post.featured_image?.startsWith("http")
        ? post.featured_image
        : post.featured_image || "/hero.jpg";

      return {
        path: `/blog/${post.slug}`,
        title: post.meta_title || `${post.title} | מדריכי FilterPhone`,
        description,
        keywords: [post.category, "סינון טלפון", "מדריך סינון", "FilterPhone"]
          .filter(Boolean)
          .join(", "),
        h1: post.title,
        lead: post.excerpt || description,
        image,
        imageAlt: post.title,
        links: [
          { href: "/blog", text: "כל המדריכים" },
          { href: "/services", text: "שירותי סינון טלפונים באשדוד" },
          { href: "/pricing", text: "מחירון סינון" },
        ],
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description,
            inLanguage: "he",
            mainEntityOfPage: { "@type": "WebPage", "@id": url },
            url,
            datePublished: published,
            dateModified: modified,
            author: { "@type": "Organization", name: "FilterPhone", url: SITE_URL },
            publisher: { "@id": `${SITE_URL}/#business` },
                image: image.startsWith("http") ? image : `${SITE_URL}${image}`,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "בית", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "מדריכים", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          },
        ],
        lastmod: (modified || published || "").slice(0, 10) || undefined,
      };
    });
}

/**
 * The sitemap used to be a hand-maintained file in public/. It drifted: its
 * lastmod dates froze in the past and it never listed the blog posts at all.
 * Generating it here keeps it in step with whatever was actually prerendered.
 */
const SITEMAP_PRIORITY = {
  "/": "1.0",
  "/services": "0.95",
  "/pricing": "0.9",
  "/filtertube": "0.9",
  "/filterphone": "0.9",
  "/install": "0.9",
  "/phone-filtering": "0.9",
  "/internet-filtering": "0.9",
  "/samsung-filtering": "0.9",
  "/xiaomi-filtering": "0.9",
  "/kosher-phone": "0.9",
  "/compare": "0.85",
  "/contact": "0.8",
  "/about": "0.7",
  "/blog": "0.7",
  "/privacy": "0.3",
  "/refund-policy": "0.3",
};

function sitemapEntry(route, fallbackDate) {
  const loc = `${SITE_URL}${route.path === "/" ? "/" : route.path}`;
  const priority =
    SITEMAP_PRIORITY[route.path] ?? (route.path.startsWith("/blog/") ? "0.6" : "0.8");
  const changefreq = route.path.startsWith("/blog/") ? "monthly" : "weekly";
  return [
    "  <url>",
    `    <loc>${escapeHtml(loc)}</loc>`,
    `    <lastmod>${route.lastmod || fallbackDate}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ].join("\n");
}

async function writeSitemap(allRoutes) {
  const today = new Date().toISOString().slice(0, 10);
  const indexable = allRoutes.filter((r) => !r.noindex);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...indexable.map((r) => sitemapEntry(r, today)),
    "</urlset>",
    "",
  ].join("\n");
  await writeFile(path.join(distDir, "sitemap.xml"), xml, "utf8");
  console.log(`[prerender] wrote sitemap.xml (${indexable.length} URLs).`);
}

// Titles and descriptions of the main pages live in src/data/pageMeta.json, which
// the pages read too, so the static HTML and the rendered page always agree.
function applyPageMeta(list) {
  const meta = readJson("src/data/pageMeta.json");
  for (const r of list) {
    const m = meta[r.path];
    if (!m) continue;
    r.title = m.title;
    r.description = m.description;
    if (m.keywords) r.keywords = m.keywords;
  }
  return list;
}

async function main() {
  let template;
  try {
    template = await inlineStylesheet(await readFile(indexPath, "utf8"));
  } catch (err) {
    console.error(`[prerender] Could not read ${indexPath}:`, err.message);
    process.exit(1);
  }

  const blogRoutes = await fetchBlogRoutes();
  if (blogRoutes.length) {
    console.log(`[prerender] found ${blogRoutes.length} published blog post(s).`);
    // Without this the posts are only reachable once the listing page has run
    // its JavaScript, which leaves them with no crawlable link pointing at them.
    const listing = routes.find((r) => r.path === "/blog");
    if (listing) {
      listing.links = [
        ...blogRoutes.map((r) => ({ href: r.path, text: r.h1 })),
        ...(listing.links ?? []),
      ];
    }
  }
  const allRoutes = applyPageMeta([...routes, ...blogRoutes]);
  const manifest = await loadManifest();
  for (const r of allRoutes) r.preloads = preloadsFor(r.path, manifest);

  // Render each public page to real HTML (see src/entry-server.tsx). A page that
  // fails to render keeps the previous behaviour — drawn in the browser, with the
  // hidden crawler summary — so one broken page can never break the build.
  const render = await loadRenderer();
  if (render) {
    let rendered = 0;
    for (const r of allRoutes) {
      if (!ssrEligible(r)) continue;
      try {
        r.ssrHtml = await render(r.path);
        rendered++;
      } catch (err) {
        console.warn(`[prerender] could not render ${r.path}, keeping the client-rendered page:`, err?.message ?? err);
      }
    }
    console.log(`[prerender] rendered ${rendered} pages to HTML.`);
  }

  let generated = 0;
  for (const route of allRoutes) {
    const html = injectRoute(template, route);
    const outDir =
      route.path === "/" ? distDir : path.join(distDir, route.path);
    const outFile = path.join(outDir, "index.html");

    // Root (/) overwrites dist/index.html; all others write dist/<route>/index.html
    if (route.path !== "/") {
      await mkdir(outDir, { recursive: true });
    }
    await writeFile(outFile, html, "utf8");
    generated++;
    console.log(`[prerender] wrote ${path.relative(distDir, outFile)}`);
  }

  await writeSitemap(allRoutes);

  // The manifest was only needed here; it should not be published with the site.
  await rm(path.join(distDir, ".vite"), { recursive: true, force: true });

  console.log(`[prerender] Generated ${generated} static HTML files.`);
}

main().catch((err) => {
  console.error("[prerender] Failed:", err);
  process.exit(1);
});
