-- ============================================================================
-- NROptical Security Hardening & Performance Migration
-- Date: 2026-11-25
-- Fixes:
--   1. rls_disabled_in_public on public.membership_card_photos
--   2. Wide-open RLS policies on membership_plans, services, subscription_cancellation_requests
--   3. Broken accounts.id = auth.uid()::text predicates in compliance/activation policies
--   4. Helper functions is_admin/is_master_admin/is_staff/is_supervisor checking auth_user_id + user_roles
--   5. Over-broad TRUNCATE/TRIGGER/REFERENCES/anon-write table grants
--   6. Storage bucket membership-card-photos size & MIME restrictions
--   7. Missing performance indexes on hot query paths
-- ============================================================================

-- 1. Fix helper functions to reliably check user_roles, accounts.auth_user_id, and profiles
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin'), false)
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role::text IN ('admin', 'master_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.accounts
      WHERE (auth_user_id = auth.uid() OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text)
        AND status = 'active'
        AND role IN ('admin', 'master_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE (id = auth.uid() OR auth_user_id = auth.uid())
        AND role IN ('admin', 'master_admin')
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_master_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role')::text = 'master_admin', false)
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role::text = 'master_admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.accounts
      WHERE (auth_user_id = auth.uid() OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text)
        AND status = 'active'
        AND role = 'master_admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE (id = auth.uid() OR auth_user_id = auth.uid())
        AND role = 'master_admin'
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_staff()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin', 'supervisor', 'staff'), false)
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role::text IN ('admin', 'master_admin', 'supervisor', 'staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.accounts
      WHERE (auth_user_id = auth.uid() OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text)
        AND status = 'active'
        AND role::text IN ('admin', 'master_admin', 'supervisor', 'staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE (id = auth.uid() OR auth_user_id = auth.uid())
        AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_supervisor()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin', 'supervisor'), false)
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role::text IN ('admin', 'master_admin', 'supervisor')
    )
    OR EXISTS (
      SELECT 1 FROM public.accounts
      WHERE (auth_user_id = auth.uid() OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text)
        AND status = 'active'
        AND role::text IN ('admin', 'master_admin', 'supervisor')
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE (id = auth.uid() OR auth_user_id = auth.uid())
        AND role IN ('admin', 'master_admin', 'supervisor')
    )
  );
END;
$function$;

-- 2. CRITICAL: Enable RLS on public.membership_card_photos (resolves rls_disabled_in_public)
ALTER TABLE public.membership_card_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "membership_card_photos_select" ON public.membership_card_photos;
DROP POLICY IF EXISTS "membership_card_photos_insert" ON public.membership_card_photos;
DROP POLICY IF EXISTS "membership_card_photos_update" ON public.membership_card_photos;
DROP POLICY IF EXISTS "membership_card_photos_delete" ON public.membership_card_photos;

CREATE POLICY "membership_card_photos_select"
  ON public.membership_card_photos FOR SELECT TO authenticated
  USING (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_staff()
  );

CREATE POLICY "membership_card_photos_insert"
  ON public.membership_card_photos FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff()
    OR customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "membership_card_photos_update"
  ON public.membership_card_photos FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE POLICY "membership_card_photos_delete"
  ON public.membership_card_photos FOR DELETE TO authenticated
  USING (public.is_staff());

-- 3. CRITICAL: Fix wide-open policies on membership_plans
DROP POLICY IF EXISTS "Staff can manage membership_plans" ON public.membership_plans;
DROP POLICY IF EXISTS "Anyone can read membership_plans" ON public.membership_plans;
DROP POLICY IF EXISTS "plans_read" ON public.membership_plans;
DROP POLICY IF EXISTS "plans_master_modify" ON public.membership_plans;

CREATE POLICY "plans_read"
  ON public.membership_plans FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_staff());

CREATE POLICY "plans_master_modify"
  ON public.membership_plans FOR ALL TO authenticated
  USING (public.is_master_admin())
  WITH CHECK (public.is_master_admin());

-- 4. CRITICAL: Fix wide-open policies on services
DROP POLICY IF EXISTS "Staff can manage services" ON public.services;
DROP POLICY IF EXISTS "Anyone can read services" ON public.services;
DROP POLICY IF EXISTS "services_read" ON public.services;
DROP POLICY IF EXISTS "services_admin" ON public.services;

CREATE POLICY "services_read"
  ON public.services FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_staff());

CREATE POLICY "services_admin"
  ON public.services FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. CRITICAL: Remove wide-open anon fallback on subscription_cancellation_requests
DROP POLICY IF EXISTS "cancellation_requests_anon_fallback" ON public.subscription_cancellation_requests;

-- 6. Fix broken accounts.id = (auth.uid())::text predicates in compliance & activation tables
DROP POLICY IF EXISTS "activations_admin_all" ON public.customer_activations;
CREATE POLICY "activations_admin_all"
  ON public.customer_activations FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "autopay_admin_manage" ON public.customer_autopay_authorizations;
CREATE POLICY "autopay_admin_manage"
  ON public.customer_autopay_authorizations FOR ALL TO authenticated
  USING (public.is_master_admin())
  WITH CHECK (public.is_master_admin());

DROP POLICY IF EXISTS "autopay_customer_read" ON public.customer_autopay_authorizations;
CREATE POLICY "autopay_customer_read"
  ON public.customer_autopay_authorizations FOR SELECT TO authenticated
  USING (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "consent_customer_insert" ON public.customer_consent_events;
CREATE POLICY "consent_customer_insert"
  ON public.customer_consent_events FOR INSERT TO authenticated
  WITH CHECK (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "marketing_customer_manage" ON public.customer_marketing_consents;
CREATE POLICY "marketing_customer_manage"
  ON public.customer_marketing_consents FOR ALL TO authenticated
  USING (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "privacy_req_customer_manage" ON public.customer_privacy_requests;
CREATE POLICY "privacy_req_customer_manage"
  ON public.customer_privacy_requests FOR ALL TO authenticated
  USING (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    customer_id::text IN (
      SELECT p.id::text FROM public.profiles p WHERE p.id = auth.uid() OR p.auth_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "legal_docs_master_all" ON public.legal_documents;
CREATE POLICY "legal_docs_master_all"
  ON public.legal_documents FOR ALL TO authenticated
  USING (public.is_master_admin())
  WITH CHECK (public.is_master_admin());

-- 7. Revoke dangerous table-level privileges (TRUNCATE bypasses RLS!)
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM anon;

-- 8. Harden membership-card-photos storage bucket limits & MIME types
UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'membership-card-photos';

-- 9. Performance indexes for hot queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at_desc ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_payments_status_created ON public.payments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cancellation_req_customer ON public.subscription_cancellation_requests (customer_id);
CREATE INDEX IF NOT EXISTS idx_cancellation_req_status_created ON public.subscription_cancellation_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_services_active_order ON public.services (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_offers_active ON public.offers (is_active);

NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';
