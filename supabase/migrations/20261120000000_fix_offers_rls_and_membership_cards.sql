-- OptiCare Production Migration: Fix Offers RLS, Security Functions & Membership Card Photos
-- 1. Updates is_admin(), is_master_admin(), is_supervisor(), and is_staff() to verify accounts.auth_user_id and user_roles
-- 2. Restores granular, robust RLS policies on public.offers (SELECT, INSERT, UPDATE, DELETE)
-- 3. Adds membership_card_url column to profiles and card_photo_url to subscriptions
-- 4. Creates public.membership_card_photos tracking table
-- 5. Configures membership-card-photos storage bucket and RLS policies

-- 1. Security role helper functions update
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
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role = 'master_admin'
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          auth_user_id = auth.uid()
          OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role = 'master_admin'
      )),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role = 'master_admin'
      )),
      false
    )
  );
END;
$$;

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
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role IN ('admin', 'master_admin')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          auth_user_id = auth.uid()
          OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin')
      )),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin')
      )),
      false
    )
  );
END;
$$;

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
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role IN ('admin', 'master_admin', 'supervisor')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          auth_user_id = auth.uid()
          OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin', 'supervisor')
      )),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin', 'supervisor')
      )),
      false
    )
  );
END;
$$;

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
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
      )),
      (EXISTS (
        SELECT 1 FROM public.accounts
        WHERE (
          auth_user_id = auth.uid()
          OR id = (auth.jwt() -> 'app_metadata' ->> 'account_id')::text
          OR id = (auth.uid())::text
          OR mobile = (auth.jwt() ->> 'phone')::text
        ) AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
      )),
      (EXISTS (
        SELECT 1 FROM public.profiles
        WHERE (id = auth.uid() OR auth_user_id = auth.uid())
          AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
      )),
      false
    )
  );
END;
$$;

-- 2. Offers table and RLS policies
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "offers_admin" ON public.offers;
DROP POLICY IF EXISTS "offers_read" ON public.offers;
DROP POLICY IF EXISTS "Anyone can view published offers" ON public.offers;
DROP POLICY IF EXISTS "Admins can manage offers" ON public.offers;
DROP POLICY IF EXISTS "offers_admin_insert" ON public.offers;
DROP POLICY IF EXISTS "offers_admin_update" ON public.offers;
DROP POLICY IF EXISTS "offers_admin_delete" ON public.offers;

-- Public read: Anyone can read published offers; Admin/Master Admin can read all
CREATE POLICY "offers_read" ON public.offers
  FOR SELECT TO public
  USING (is_active = true OR public.is_admin());

-- Admin / Master Admin insert
CREATE POLICY "offers_admin_insert" ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- Admin / Master Admin update
CREATE POLICY "offers_admin_update" ON public.offers
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Admin / Master Admin delete
CREATE POLICY "offers_admin_delete" ON public.offers
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 3. Membership card columns on profiles and subscriptions
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS membership_card_url text;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS card_photo_url text;

-- 4. Membership card photos tracking table
CREATE TABLE IF NOT EXISTS public.membership_card_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  photo_url text NOT NULL,
  file_size int,
  mime_type text DEFAULT 'image/webp',
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_card_photos_customer ON public.membership_card_photos (customer_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.membership_card_photos TO authenticated;
GRANT ALL ON public.membership_card_photos TO service_role;

ALTER TABLE public.membership_card_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "membership_card_photos_read" ON public.membership_card_photos;
CREATE POLICY "membership_card_photos_read" ON public.membership_card_photos
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR customer_id IN (
      SELECT id FROM public.profiles WHERE id = auth.uid() OR auth_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "membership_card_photos_manage" ON public.membership_card_photos;
CREATE POLICY "membership_card_photos_manage" ON public.membership_card_photos
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Supabase storage bucket for membership card photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('membership-card-photos', 'membership-card-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Card photos public read" ON storage.objects;
CREATE POLICY "Card photos public read" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'membership-card-photos');

DROP POLICY IF EXISTS "Card photos admin insert" ON storage.objects;
CREATE POLICY "Card photos admin insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'membership-card-photos' AND public.is_admin());

DROP POLICY IF EXISTS "Card photos admin update" ON storage.objects;
CREATE POLICY "Card photos admin update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'membership-card-photos' AND public.is_admin())
  WITH CHECK (bucket_id = 'membership-card-photos' AND public.is_admin());

DROP POLICY IF EXISTS "Card photos admin delete" ON storage.objects;
CREATE POLICY "Card photos admin delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'membership-card-photos' AND public.is_admin());
