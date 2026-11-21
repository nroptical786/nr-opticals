-- Migration: Create Dynamic QR Code Management Table
CREATE TABLE IF NOT EXISTS public.dynamic_qr_codes (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  permanent_url text NOT NULL,
  destination_url text NOT NULL,
  title text DEFAULT 'OptiCare Official Permanent QR',
  description text DEFAULT 'Permanent physical counter & marketing QR code',
  is_enabled boolean DEFAULT true,
  scan_count integer DEFAULT 0,
  last_scanned_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  updated_by text DEFAULT 'Master Admin'
);

-- Enable Row Level Security
ALTER TABLE public.dynamic_qr_codes ENABLE ROW LEVEL SECURITY;

-- Policies: Anyone can view active QR codes for redirection, only admins can manage
DROP POLICY IF EXISTS "dynamic_qr_select" ON public.dynamic_qr_codes;
CREATE POLICY "dynamic_qr_select" ON public.dynamic_qr_codes FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "dynamic_qr_manage" ON public.dynamic_qr_codes;
CREATE POLICY "dynamic_qr_manage" ON public.dynamic_qr_codes FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Insert default permanent optical QR code if not exists
INSERT INTO public.dynamic_qr_codes (id, slug, permanent_url, destination_url, title, is_enabled, scan_count, updated_by)
VALUES (
  'optical',
  'optical',
  'https://nr-opticals.vercel.app/go/optical',
  'https://nr-opticals.vercel.app/',
  'OptiCare Counter & Print Permanent QR',
  true,
  0,
  'Master Admin'
)
ON CONFLICT (id) DO NOTHING;

-- Reload schema cache in PostgREST
NOTIFY pgrst, 'reload schema';
