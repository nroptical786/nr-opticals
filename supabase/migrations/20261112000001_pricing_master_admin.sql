-- ==============================================================================
-- OPTICARE PRODUCTION MIGRATION: ₹20 PRICING & MASTER ADMIN GOVERNANCE
-- ==============================================================================

-- 1. Create Immutable Pricing History Table
CREATE TABLE IF NOT EXISTS public.pricing_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code TEXT NOT NULL DEFAULT 'opticare_monthly_20',
  old_price NUMERIC(10, 2) NOT NULL,
  new_price NUMERIC(10, 2) NOT NULL,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by TEXT NOT NULL,
  changed_by_role TEXT NOT NULL DEFAULT 'master_admin',
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pricing_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pricing_history_read" ON public.pricing_history;
CREATE POLICY "pricing_history_read" ON public.pricing_history
  FOR SELECT USING (is_admin() OR is_master_admin());

DROP POLICY IF EXISTS "pricing_history_insert" ON public.pricing_history;
CREATE POLICY "pricing_history_insert" ON public.pricing_history
  FOR INSERT WITH CHECK (
    is_master_admin() OR coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
  );

-- 2. Update Active Plans & Settings to ₹20
UPDATE public.membership_plans
SET plan_code = 'opticare_monthly_20',
    name = 'OptiCare Care Plus Membership',
    description = 'Full eye checkups every 6 months, lens power history in your portal, member-only discounts, and priority appointments.',
    amount_inr = 20.00
WHERE is_active = true;

UPDATE public.shop_settings
SET membership_price = 20.00;

-- 3. Restrict membership_plans Modification Exclusively to Master Admin
DROP POLICY IF EXISTS "plans_admin" ON public.membership_plans;
DROP POLICY IF EXISTS "plans_read" ON public.membership_plans;
DROP POLICY IF EXISTS "plans_master_modify" ON public.membership_plans;

CREATE POLICY "plans_read" ON public.membership_plans
  FOR SELECT USING (true);

CREATE POLICY "plans_master_modify" ON public.membership_plans
  FOR ALL USING (
    is_master_admin() OR coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
  )
  WITH CHECK (
    is_master_admin() OR coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
  );

-- 4. Database Trigger on shop_settings to Prevent Non-Master Admin Pricing Changes
CREATE OR REPLACE FUNCTION check_pricing_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.membership_price IS DISTINCT FROM NEW.membership_price) THEN
    IF coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' AND NOT public.is_master_admin() THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify subscription pricing.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_pricing ON public.shop_settings;
CREATE TRIGGER trg_protect_pricing
  BEFORE UPDATE ON public.shop_settings
  FOR EACH ROW
  EXECUTE FUNCTION check_pricing_modification();

-- 5. Record initial migration in pricing_history
INSERT INTO public.pricing_history (plan_code, old_price, new_price, changed_by, changed_by_role, reason)
VALUES (
  'opticare_monthly_20',
  10.00,
  20.00,
  'master_admin',
  'master_admin',
  'Platform-wide update to ₹20/month Care Plus Membership tier'
);

