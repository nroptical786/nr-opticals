-- Migration: Add hero image and dynamic social media columns to shop_settings
ALTER TABLE public.shop_settings 
  ADD COLUMN IF NOT EXISTS desktop_hero_image text,
  ADD COLUMN IF NOT EXISTS mobile_hero_image text,
  ADD COLUMN IF NOT EXISTS social_heading text,
  ADD COLUMN IF NOT EXISTS social_greeting text,
  ADD COLUMN IF NOT EXISTS social_subtitle text,
  ADD COLUMN IF NOT EXISTS social_columns integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS social_platforms jsonb;

-- Update public shop details function to return hero and social fields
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
         s.updated_at
  FROM public.shop_settings s
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_shop_settings() TO anon, authenticated, service_role;

-- Reload schema cache in PostgREST
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';
