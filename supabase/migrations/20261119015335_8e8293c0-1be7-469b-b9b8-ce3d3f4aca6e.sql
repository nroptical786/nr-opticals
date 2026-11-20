-- 1. payments.billing_period (missing on the live database; the app writes it on every verified payment)
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS billing_period varchar(7);
UPDATE public.payments
   SET billing_period = to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')
 WHERE billing_period IS NULL;
CREATE INDEX IF NOT EXISTS idx_payments_customer_period ON public.payments (customer_id, billing_period);
CREATE INDEX IF NOT EXISTS idx_payments_created ON public.payments (created_at);

-- 2. profiles.age (optional; replaces email as the second field on Create Customer)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS age integer;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_age_range;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_age_range CHECK (age IS NULL OR (age BETWEEN 1 AND 120));
ALTER TABLE public.profiles ALTER COLUMN email SET DEFAULT '';

-- 3. Shop settings: contact and timing fields shown on the public website
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS whatsapp text;
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS opening_time text;
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS closing_time text;
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS weekly_holiday text;

-- 4. Subscriptions: when the membership was activated by a verified payment
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS activated_at timestamptz;

-- 5. Public shop details function returns the new fields
DROP FUNCTION IF EXISTS public.get_public_shop_settings();
CREATE FUNCTION public.get_public_shop_settings()
RETURNS TABLE(id uuid, shop_name text, tagline text, address text, phone text, email text, hours text,
              map_query text, membership_price numeric, razorpay_key_id text, membership_terms text,
              whatsapp text, opening_time text, closing_time text, weekly_holiday text,
              updated_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT s.id, s.shop_name, s.tagline, s.address, s.phone, s.email, s.hours,
         s.map_query, s.membership_price, s.razorpay_key_id, s.membership_terms,
         s.whatsapp, s.opening_time, s.closing_time, s.weekly_holiday, s.updated_at
  FROM public.shop_settings s
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_public_shop_settings() TO anon, authenticated, service_role;

-- 6. Partnership & Revenue: Admin can read, Master Admin manages
DROP POLICY IF EXISTS partner_dist_master_only ON public.partner_distributions;
DROP POLICY IF EXISTS partner_dist_admin_read ON public.partner_distributions;
DROP POLICY IF EXISTS partner_dist_master_manage ON public.partner_distributions;
CREATE POLICY partner_dist_admin_read ON public.partner_distributions FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY partner_dist_master_manage ON public.partner_distributions FOR ALL TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());

DROP POLICY IF EXISTS partner_agreement_master_only ON public.partnership_agreement;
DROP POLICY IF EXISTS partner_agreement_admin_read ON public.partnership_agreement;
DROP POLICY IF EXISTS partner_agreement_master_manage ON public.partnership_agreement;
CREATE POLICY partner_agreement_admin_read ON public.partnership_agreement FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY partner_agreement_master_manage ON public.partnership_agreement FOR ALL TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());

-- 7. Consent records: admins read all, customers read their own
DROP POLICY IF EXISTS consent_customer_read ON public.customer_consent_events;
CREATE POLICY consent_customer_read ON public.customer_consent_events FOR SELECT TO authenticated
  USING (
    customer_id IN (SELECT p.id FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid())
    OR public.is_admin()
  );