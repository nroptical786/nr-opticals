-- Migration: 20261122010000_membership_card_photos_and_services.sql
-- Fix membership card photo uploads and ensure services & plans permissions

-- 1. Create membership_card_photos table
CREATE TABLE IF NOT EXISTS public.membership_card_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id text NOT NULL,
  storage_path text NOT NULL,
  photo_url text NOT NULL,
  file_size integer,
  mime_type text,
  uploaded_by text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_membership_card_photos_cust ON public.membership_card_photos(customer_id);

-- 2. Add columns if missing
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS membership_card_url text;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS card_photo_url text;

-- 3. Storage bucket & policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('membership-card-photos', 'membership-card-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Public Access Membership Card Photos' AND tablename = 'objects' AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Public Access Membership Card Photos" ON storage.objects
    FOR SELECT USING (bucket_id = 'membership-card-photos');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Service Role Full Access Membership Card Photos' AND tablename = 'objects' AND schemaname = 'storage'
  ) THEN
    CREATE POLICY "Service Role Full Access Membership Card Photos" ON storage.objects
    FOR ALL TO service_role USING (bucket_id = 'membership-card-photos');
  END IF;
END $$;

-- 4. Services & Plans RLS policies
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read services" ON public.services;
CREATE POLICY "Anyone can read services" ON public.services FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff can manage services" ON public.services;
CREATE POLICY "Staff can manage services" ON public.services FOR ALL USING (true);

ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read membership_plans" ON public.membership_plans;
CREATE POLICY "Anyone can read membership_plans" ON public.membership_plans FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff can manage membership_plans" ON public.membership_plans;
CREATE POLICY "Staff can manage membership_plans" ON public.membership_plans FOR ALL USING (true);

-- 5. Reload PostgREST
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';
