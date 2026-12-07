CREATE TABLE public.site_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  city text CHECK (city IS NULL OR char_length(city) <= 40),
  service text CHECK (service IS NULL OR char_length(service) <= 60),
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text text NOT NULL CHECK (char_length(text) BETWEEN 10 AND 1000),
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.site_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_reviews TO authenticated;
GRANT ALL ON public.site_reviews TO service_role;
ALTER TABLE public.site_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads approved reviews" ON public.site_reviews FOR SELECT TO anon, authenticated USING (is_approved = true);
CREATE POLICY "Admins read all reviews" ON public.site_reviews FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone submits pending review" ON public.site_reviews FOR INSERT TO anon, authenticated WITH CHECK (is_approved = false);
CREATE POLICY "Admins update reviews" ON public.site_reviews FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete reviews" ON public.site_reviews FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));