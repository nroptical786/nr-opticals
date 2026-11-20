-- 1. Profiles: remove the "not signed in" escape on profile creation
DROP POLICY IF EXISTS "Public profiles can be created upon registration" ON public.profiles;
CREATE POLICY "Signed-in users or staff can create profiles" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id OR auth.uid() = auth_user_id OR public.is_staff());

-- 2. Accounts: stop trusting user-editable user_metadata
DROP POLICY IF EXISTS "accounts_select_self" ON public.accounts;
CREATE POLICY "accounts_select_self" ON public.accounts
  FOR SELECT TO authenticated
  USING (
    id = (auth.jwt() -> 'app_metadata' ->> 'account_id')
    OR mobile = (auth.jwt() ->> 'phone')
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "accounts_update_self" ON public.accounts;
CREATE POLICY "accounts_update_supervisor" ON public.accounts
  FOR UPDATE TO authenticated
  USING (public.is_supervisor())
  WITH CHECK (public.is_supervisor());

-- 3. nr_audit_logs: no more open inserts; signed-in users may only log as themselves
DROP POLICY IF EXISTS "nr_audit_insert_policy" ON public.nr_audit_logs;
CREATE POLICY "nr_audit_insert_policy" ON public.nr_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- 4. nr_business_settings: only explicitly public setting keys are readable by everyone
DROP POLICY IF EXISTS "nr_settings_select_policy" ON public.nr_business_settings;
CREATE POLICY "nr_settings_select_policy" ON public.nr_business_settings
  FOR SELECT TO anon, authenticated
  USING (
    setting_key IN ('store_profile', 'membership_config', 'grievance_officer')
    OR public.nr_is_admin()
  );

-- 5. nr_qr_tokens: remove public read of all onboarding tokens (admin policy remains)
DROP POLICY IF EXISTS "nr_qr_tokens_select_policy" ON public.nr_qr_tokens;

-- 6. shop_settings: full row only for staff; public info via a safe function
DROP POLICY IF EXISTS "settings_read" ON public.shop_settings;
CREATE POLICY "settings_read_staff" ON public.shop_settings
  FOR SELECT TO authenticated
  USING (public.is_staff());

CREATE OR REPLACE FUNCTION public.get_public_shop_settings()
RETURNS TABLE (
  id uuid,
  shop_name text,
  tagline text,
  address text,
  phone text,
  email text,
  hours text,
  map_query text,
  membership_price numeric,
  razorpay_key_id text,
  membership_terms text,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.shop_name, s.tagline, s.address, s.phone, s.email, s.hours,
         s.map_query, s.membership_price, s.razorpay_key_id, s.membership_terms, s.updated_at
  FROM public.shop_settings s
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_public_shop_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_shop_settings() TO anon, authenticated, service_role;

-- 7. webhook_events: only the server (service role) records webhooks
DROP POLICY IF EXISTS "webhooks_insert" ON public.webhook_events;