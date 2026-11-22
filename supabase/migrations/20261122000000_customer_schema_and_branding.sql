-- Migration: Make email optional in profiles, enhance address, and add dynamic branding to shop_settings

-- 1. Profiles table: Make email optional and handle indexing safely
ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN address SET DEFAULT '';

-- Drop any unique constraint on profiles.email if any
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT conname 
    FROM pg_constraint 
    WHERE conrelid = 'public.profiles'::regclass 
      AND contype = 'u' 
      AND conkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = 'public.profiles'::regclass AND attname = 'email')]
  ) LOOP
    EXECUTE 'ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
  END LOOP;
END $$;

DROP INDEX IF EXISTS public.profiles_email_key;
DROP INDEX IF EXISTS public.profiles_email_unique_idx;
CREATE INDEX IF NOT EXISTS profiles_email_idx 
  ON public.profiles(email) 
  WHERE email IS NOT NULL AND email != '';

-- 2. Shop settings: Add Build By Branding columns if not present
ALTER TABLE public.shop_settings
  ADD COLUMN IF NOT EXISTS build_by_text text DEFAULT 'Build by',
  ADD COLUMN IF NOT EXISTS build_by_brand text DEFAULT 'Ibrahim Labs',
  ADD COLUMN IF NOT EXISTS build_by_url text DEFAULT 'https://ibrahimlabs.com',
  ADD COLUMN IF NOT EXISTS build_by_show boolean DEFAULT true;

-- 3. Update public shop details function to return hero, social, and branding fields
DROP FUNCTION IF EXISTS public.get_public_shop_settings();
CREATE FUNCTION public.get_public_shop_settings()
RETURNS TABLE(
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
  whatsapp text, 
  opening_time text, 
  closing_time text, 
  weekly_holiday text,
  desktop_hero_image text,
  mobile_hero_image text,
  social_heading text,
  social_greeting text,
  social_subtitle text,
  social_columns integer,
  social_platforms jsonb,
  build_by_text text,
  build_by_brand text,
  build_by_url text,
  build_by_show boolean,
  updated_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT s.id, s.shop_name, s.tagline, s.address, s.phone, s.email, s.hours,
         s.map_query, s.membership_price, s.razorpay_key_id, s.membership_terms,
         s.whatsapp, s.opening_time, s.closing_time, s.weekly_holiday,
         s.desktop_hero_image, s.mobile_hero_image,
         s.social_heading, s.social_greeting, s.social_subtitle,
         s.social_columns, s.social_platforms,
         s.build_by_text, s.build_by_brand, s.build_by_url, s.build_by_show,
         s.updated_at
  FROM public.shop_settings s
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_shop_settings() TO anon, authenticated, service_role;

-- 4. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';
