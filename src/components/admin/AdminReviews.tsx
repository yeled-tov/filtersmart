import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AdminReviews = () => {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_reviews").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-reviews"] }); qc.invalidateQueries({ queryKey: ["site-reviews"] }); };
  const setApproved = async (id: string, v: boolean) => {
    const { error } = await supabase.from("site_reviews").update({ is_approved: v }).eq("id", id);
    if (error) return toast.error("הפעולה נכשלה");
    toast.success(v ? "הביקורת פורסמה" : "הביקורת הוסתרה"); refresh();
  };
  const remove = async (id: string) => {
    if (!confirm("למחוק את הביקורת?")) return;
    await supabase.from("site_reviews").delete().eq("id", id); refresh();
  };
  if (isLoading) return <p>טוען...</p>;
  if (!data.length) return <p className="text-muted-foreground">עדיין אין ביקורות.</p>;
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">ביקורות לקוחות</h2>
      {data.map((r) => (
        <div key={r.id} className="rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>{r.name}{r.city ? `, ${r.city}` : ""} · {"★".repeat(r.rating)}</strong>
            <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("he-IL")} · {r.is_approved ? "מפורסם" : "ממתין לאישור"}</span>
          </div>
          {r.service && <p className="text-xs text-muted-foreground">{r.service}</p>}
          <p className="mt-2 text-sm">{r.text}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => setApproved(r.id, !r.is_approved)}>{r.is_approved ? "הסתרה" : "אישור ופרסום"}</Button>
            <Button size="sm" variant="destructive" onClick={() => remove(r.id)}>מחיקה</Button>
          </div>
        </div>
      ))}
    </div>
  );
};
export default AdminReviews;
