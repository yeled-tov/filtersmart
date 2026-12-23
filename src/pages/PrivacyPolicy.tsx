import SEOHead from "@/components/SEOHead";
import Breadcrumbs from "@/components/Breadcrumbs";

const PrivacyPolicy = () => (
  <>
    <SEOHead title="מדיניות פרטיות – FilterPhone" description="מדיניות הפרטיות של FilterPhone פילטר פון" path="/privacy" />
    <Breadcrumbs items={[{ label: "מדיניות פרטיות" }]} />
    <section className="section-padding">
      <div className="container-custom max-w-3xl">
        <h1 className="text-display-lg mb-8">מדיניות פרטיות</h1>
        <div className="prose-fp">
          <p><strong>FilterPhone (פילטר פון)</strong> מחויבת להגן על פרטיות המשתמשים באתר שלנו.</p>
          <h2 className="text-xl">איסוף מידע</h2>
          <p>אנו אוספים מידע שאתם מספקים לנו באופן ישיר בעת יצירת קשר, כגון שם, מספר טלפון וכתובת דוא"ל. אנו לא אוספים מידע אישי ללא הסכמתכם.</p>
          <h2 className="text-xl">שימוש במידע</h2>
          <p>המידע שנאסף משמש אך ורק לצורך מתן שירות, יצירת קשר חוזרת, ושיפור השירותים שלנו. איננו מעבירים מידע אישי לצדדים שלישיים ללא הסכמתכם.</p>
          <h2 className="text-xl">עוגיות (Cookies)</h2>
          <p>האתר עשוי להשתמש בעוגיות לצורך שיפור חוויית המשתמש וניתוח סטטיסטי. ניתן לחסום עוגיות דרך הגדרות הדפדפן.</p>
          <h2 className="text-xl">אבטחת מידע</h2>
          <p>אנו נוקטים באמצעי אבטחה סבירים כדי להגן על המידע האישי שלכם מפני גישה בלתי מורשית, שינוי או מחיקה.</p>
          <h2 className="text-xl">סינון למחשב – התוסף FilterPhone בכרום</h2>
          <p>כדי לסנן תמונות, התוסף שולח לשרת של FilterPhone את כתובות התמונות שבדפים שנפתחים. השרת מוריד את התמונה, בודק אם להציג אותה לפי רמת הסינון ומחזיר תשובה. שם האתר שנפתח (בלי כתובת הדף ובלי תוכנו) נשלח לסינון האתרים ולרמת הגלישה שנבחרה.</p>
          <p>כתובות התמונות אינן נשמרות. בשרת נשמרת ליממה רק תוצאת הבדיקה, תחת קוד שאי אפשר לשחזר ממנו את הכתובת ובלי קשר למשתמש. תמונות שהשרת לא יכול לבדוק, וכל הסרטונים, נבדקים במחשב עצמו ולא נשלחים.</p>
          <p>המידע משמש רק לסינון. הוא לא נמכר, לא מועבר לאחרים ולא משמש לפרסום.</p>
          <h2 className="text-xl">יצירת קשר</h2>
          <p>לשאלות בנושא מדיניות הפרטיות, ניתן לפנות אלינו בטלפון <a href="tel:0527186881" className="font-semibold text-primary underline underline-offset-4" dir="ltr">052-718-6881</a> או בדוא"ל <a href="mailto:ywldyld@gmail.com" className="font-semibold text-primary underline underline-offset-4">ywldyld@gmail.com</a>.</p>
        </div>
      </div>
    </section>
  </>
);

export default PrivacyPolicy;