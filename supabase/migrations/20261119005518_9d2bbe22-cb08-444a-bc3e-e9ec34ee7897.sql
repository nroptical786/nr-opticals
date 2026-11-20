CREATE TABLE public.checkup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  preferred_time text,
  notes text,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz,
  CONSTRAINT checkup_requests_status_check CHECK (status IN ('new', 'handled'))
);
CREATE INDEX idx_checkup_requests_created ON public.checkup_requests (created_at DESC);
CREATE INDEX idx_checkup_requests_customer ON public.checkup_requests (customer_id);

GRANT SELECT, UPDATE ON public.checkup_requests TO authenticated;
GRANT ALL ON public.checkup_requests TO service_role;

ALTER TABLE public.checkup_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff view checkup requests" ON public.checkup_requests
  FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Admins update checkup requests" ON public.checkup_requests
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());