-- OptiCare Production Security Hardening Migration
-- 1. Hardens PostgreSQL SECURITY DEFINER functions with search_path = public, pg_temp
-- 2. Removes untrusted client user_metadata checks in favor of app_metadata and trusted table records
-- 3. Restricts audit_logs INSERT policy to authenticated callers and service_role

-- 1. audit_logs policy hardening
DROP POLICY IF EXISTS audit_logs_insert ON public.audit_logs;
CREATE POLICY audit_logs_insert ON public.audit_logs
  FOR INSERT TO public
  WITH CHECK (
    (auth.uid() IS NOT NULL) OR
    (COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role')
  );

-- 2. is_master_admin function
CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'app_metadata' ->> 'role')::text = 'master_admin',
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role = 'master_admin'
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role = 'master_admin'
      )),
      false
    )
  );
END;
$$;

-- 3. is_admin function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin'),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin')
      )),
      false
    )
  );
END;
$$;

-- 4. is_supervisor function
CREATE OR REPLACE FUNCTION public.is_supervisor()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin', 'supervisor'),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin', 'supervisor')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin', 'supervisor')
      )),
      false
    )
  );
END;
$$;

-- 5. is_staff function
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'app_metadata' ->> 'role')::text IN ('admin', 'master_admin', 'supervisor', 'staff'),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
      )),
      false
    )
  );
END;
$$;

-- 6. check_pricing_modification function
CREATE OR REPLACE FUNCTION public.check_pricing_modification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (OLD.membership_price IS DISTINCT FROM NEW.membership_price) THEN
    IF coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' AND NOT public.is_master_admin() THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify subscription pricing.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
