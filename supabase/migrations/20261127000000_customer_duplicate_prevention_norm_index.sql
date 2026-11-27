-- ============================================================================
-- Migration: Customer Account Duplicate Prevention Rule
-- Rule: Combination of Normalized Mobile Number (last 10 digits) + Normalized Customer Name (lowercase, trimmed)
-- Same Mobile + Same Name -> Block (Unique Constraint)
-- Same Mobile + Different Name -> Allow (Separate accounts for family members)
-- Different Mobile + Same Name -> Allow
-- ============================================================================

-- 1. Drop existing legacy single-column unique constraint on mobile if present
ALTER TABLE public.accounts DROP CONSTRAINT IF EXISTS accounts_mobile_key;

-- 2. Create composite unique index on Normalized Mobile (10 digits) + Normalized Name
DROP INDEX IF EXISTS public.idx_accounts_norm_mobile_norm_name;
CREATE UNIQUE INDEX idx_accounts_norm_mobile_norm_name
ON public.accounts (
  RIGHT(regexp_replace(mobile, '\D', '', 'g'), 10),
  lower(TRIM(name))
);
