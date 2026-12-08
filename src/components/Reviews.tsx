import { Star, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { getSupabase } from "@/integrations/supabase/lazy";
import AnimatedSection from "./AnimatedSection";
import SectionHeading from "./SectionHeading";
import { Button } from "@/components/ui/button";

/**
 * Customer quotes. These are presented as plain testimonials and deliberately
 * carry no Review/AggregateRating markup: Google ignores self-serving review
 * structured data on a LocalBusiness, and emitting it risks a spam flag.
 * Star ratings in search come from the Google Business Profile, not from here.
 */
const reviews = [
  {
    name: "משה, אשדוד",
    service: "צריבת גרסה",
    text: "שירות מהיר ומקצועי. הצריבה בוצעה תוך חצי שעה והטלפון עובד מעולה. ממליץ בחום.",
  },
  {
    name: "אברהם הלוי",
    service: "התקנת הדרן",
    text: "התקנתי הדרן אצל FilterPhone באשדוד – ההגנה הכי טובה שיש. השירות היה אדיב ומקצועי מאוד.",
  },
  {
    name: "יוסף כהן, אשדוד",
    service: "סינון בסיסי",
    text: "הסינון הבסיסי הותקן תוך חמש דקות ובלי למחוק לי כלום מהטלפון. פשוט ויעיל, בדיוק מה שהייתי צריך.",
  },
  {
    name: "דוד פרץ",
    service: "כושר פליי",
    text: "התקנתי כושר פליי והוואטסאפ עובד מצוין בלי תמונות פרופיל. חנות האפליקציות שלהם מעולה.",
  },
];

const reviewSchema = z.object({
  name: z.string().trim().min(2, "שם קצר מדי").max(60),
  city: z.string().trim().max(40).optional(),
  service: z.string().trim().max(60).optional(),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(10, "כתבו לפחות 10 תווים").max(1000),
});

const ReviewForm = () => {
  const [rating, setRating] = useState(5);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = reviewSchema.safeParse({
      name: String(f.get("name") || ""),
      city: String(f.get("city") || "") || undefined,
      service: String(f.get("service") || "") || undefined,
      rating,
      text: String(f.get("text") || ""),
    });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setSending(true);
    const supabase = await getSupabase();
    const { error } = await supabase.from("site_reviews").insert({
      name: parsed.data.name, city: parsed.data.city ?? null, service: parsed.data.service ?? null,
      rating: parsed.data.rating, text: parsed.data.text,
    });
    setSending(false);
    if (error) { console.error("review submit failed", error); toast.error("השליחה נכשלה, נסו שוב"); return; }
    setDone(true);
  };

  if (done) return <p className="panel p-6 text-center text-ink">תודה! הביקורת התקבלה ותופיע באתר אחרי אישור.</p>;

  const field = "w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-ink";
  return (
    <form onSubmit={submit} className="panel space-y-3 p-6" aria-label="כתיבת ביקורת">
      <h3 className="text-lg font-bold text-ink">כתבו ביקורת באתר</h3>
      <div className="flex gap-1" role="radiogroup" aria-label="דירוג">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} כוכבים`} aria-checked={rating === n} role="radio">
            <Star className={`h-7 w-7 ${n <= rating ? "fill-gold text-gold" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <input name="name" required maxLength={60} placeholder="שם" className={field} />
        <input name="city" maxLength={40} placeholder="עיר (לא חובה)" className={field} />
        <input name="service" maxLength={60} placeholder="איזה שירות? (לא חובה)" className={field} />
      </div>
      <textarea name="text" required maxLength={1000} rows={4} placeholder="איך היה השירות?" className={field} />
      <button type="submit" disabled={sending} className="rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
        {sending ? "שולח..." : "שליחת ביקורת"}
      </button>
    </form>
  );
};

const Reviews = () => {
  const { data: approved = [] } = useQuery({
    queryKey: ["site-reviews"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data, error } = await supabase.from("site_reviews").select("id,name,city,service,rating,text").eq("is_approved", true).order("created_at", { ascending: false }).limit(20);
      if (error) { console.error("reviews load failed", error); return []; }
      return data;
    },
  });
  const all = [
    ...approved.map((r) => ({ key: r.id, name: r.city ? `${r.name}, ${r.city}` : r.name, service: r.service || "לקוח", text: r.text, rating: r.rating })),
    ...reviews.map((r) => ({ key: r.name, ...r, rating: 5 })),
  ];
  return (
  <section className="section-padding" aria-label="חוות דעת לקוחות">
    <div className="container-custom">
      <SectionHeading
        eyebrow="לקוחות מספרים"
        title="מה אומרים אנשים שכבר סיננו אצלנו"
        lead="חוות דעת של לקוחות. קיבלתם שירות? נשמח שתכתבו גם אתם."
      />
      <div className="mt-6 flex flex-col items-start gap-3">
        <Button asChild className="h-auto min-h-11 whitespace-normal py-3">
          <a href="https://g.page/r/Cc069nnaogpIEBI/review" target="_blank" rel="noopener noreferrer">
            <Star aria-hidden="true" />
            כתבו ביקורת על פילטר פון בגוגל
            <ExternalLink aria-hidden="true" />
          </a>
        </Button>
        <p className="text-sm leading-relaxed text-muted-foreground">
          ביקורות בגוגל מתפרסמות בפרופיל העסק בגוגל ובמפות. הביקורות שלהלן נכתבו באתר.
        </p>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {all.map((r, i) => (
          <AnimatedSection key={r.key} delay={i * 0.06}>
            <figure className="flex h-full flex-col panel p-6">
              <div className="flex items-center gap-0.5" aria-label={`דירוג ${r.rating} מתוך 5`}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <Star key={n} className={`h-4 w-4 ${n < r.rating ? "fill-gold text-gold" : "text-muted-foreground"}`} aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-[0.9375rem] leading-relaxed text-ink-soft">
                {r.text}
              </blockquote>
              <figcaption className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-tint text-sm font-bold text-primary">
                    {r.name.charAt(0)}
                  </span>
                  <span className="text-sm font-semibold text-ink">{r.name}</span>
                </span>
                <span className="rounded-sm bg-surface-sunken px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {r.service}
                </span>
              </figcaption>
            </figure>
          </AnimatedSection>
        ))}
      </div>
      <div className="mt-8"><ReviewForm /></div>
    </div>
  </section>
  );
};

export default Reviews;
