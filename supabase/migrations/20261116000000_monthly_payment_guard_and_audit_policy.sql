-- ==============================================================================
-- OPTICARE MONTHLY PAYMENT PROTECTION & AUDIT POLICY MIGRATION
-- 1. Adds billing_period to public.payments (IST-based YYYY-MM)
-- 2. Enforces unique index on (customer_id, billing_period) for membership payments
-- 3. Opens audit_logs INSERT policy for append-only logging
-- ==============================================================================

-- 1. ADD billing_period TO payments TABLE IF NOT EXISTS
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS billing_period VARCHAR(7);

-- Backfill billing_period from created_at in Asia/Kolkata timezone (IST is UTC + 5:30)
UPDATE public.payments
SET billing_period = to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')
WHERE billing_period IS NULL;

-- 2. ATOMIC DATABASE CONSTRAINT: STRICT ONE PAYMENT PER CUSTOMER PER BILLING MONTH
-- Prevents race conditions, double clicks, and concurrent duplicate charges
DROP INDEX IF EXISTS idx_payments_one_per_customer_month;
CREATE UNIQUE INDEX idx_payments_one_per_customer_month
ON public.payments (customer_id, billing_period)
WHERE status = 'paid' AND (purpose = 'Membership' OR purpose LIKE '%Membership%');

-- 3. AUDIT LOGS APPEND-ONLY INSERT POLICY
-- Allows logging of all authentication, security, and administrative events
DROP POLICY IF EXISTS audit_logs_insert ON public.audit_logs;
CREATE POLICY audit_logs_insert ON public.audit_logs
  FOR INSERT TO anon, authenticated, service_role
  WITH CHECK (true);
