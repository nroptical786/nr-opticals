-- Migration: Ensure billing_period on payments and shop_settings schema alignment
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS billing_period varchar(7);

ALTER TABLE public.shop_settings 
  ADD COLUMN IF NOT EXISTS whatsapp text,
  ADD COLUMN IF NOT EXISTS opening_time text,
  ADD COLUMN IF NOT EXISTS closing_time text,
  ADD COLUMN IF NOT EXISTS weekly_holiday text;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';
