-- ==============================================================================
-- OPTICARE AUTHENTICATION, ROLES & 6-DIGIT PIN SECURITY MIGRATION
-- Adds master_admin role, secure accounts table, salted PIN credential storage,
-- brute-force lockout tracking, and RLS policies.
-- Built by Ibrahim Labs for OptiCare
-- ==============================================================================

-- 1. EXTEND ROLES
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'master_admin';

-- 2. CREATE ACCOUNT STATUS ENUM
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_status') THEN
    CREATE TYPE account_status AS ENUM ('active', 'disabled', 'locked');
  END IF;
END $$;

-- 3. ACCOUNTS TABLE
-- Supports authentication via ID or 10-digit mobile number with 6-digit salted PIN
CREATE TABLE IF NOT EXISTS public.accounts (
  id TEXT PRIMARY KEY, -- stable identifier / handle, e.g. 'cust_priya', 'admin_store', 'master_admin'
  mobile TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'customer',
  status account_status NOT NULL DEFAULT 'active',
  pin_hash TEXT NOT NULL, -- Salted SHA-256 hash
  salt TEXT NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast login lookups
CREATE INDEX IF NOT EXISTS idx_accounts_mobile ON public.accounts(mobile);
CREATE INDEX IF NOT EXISTS idx_accounts_role ON public.accounts(role);
CREATE INDEX IF NOT EXISTS idx_accounts_status ON public.accounts(status);

-- 4. UPDATE AUTHORIZATION FUNCTIONS
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'user_metadata' ->> 'role')::text IN ('admin', 'master_admin'),
      (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_master_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'user_metadata' ->> 'role')::text = 'master_admin',
      (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'master_admin')),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

-- Customers can view only their own account
CREATE POLICY accounts_select_self ON public.accounts
  FOR SELECT
  USING (
    id = (auth.jwt() -> 'user_metadata' ->> 'account_id')::text
    OR is_admin()
  );

-- Only Master Admin can insert, update, or delete administrative accounts
CREATE POLICY accounts_admin_management ON public.accounts
  FOR ALL
  USING (is_master_admin())
  WITH CHECK (is_master_admin());

-- Store Admins can view customer accounts
CREATE POLICY accounts_store_admin_view_customers ON public.accounts
  FOR SELECT
  USING (is_admin() AND role = 'customer');

-- Store Admins can assist customer PIN resets
CREATE POLICY accounts_store_admin_assist_customer_reset ON public.accounts
  FOR UPDATE
  USING (is_admin() AND role = 'customer')
  WITH CHECK (is_admin() AND role = 'customer');

-- 6. AUDIT LOG SAFEGUARDS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read of audit logs to Master Admin and Store Admin
CREATE POLICY audit_logs_read_admins ON public.audit_logs
  FOR SELECT
  USING (is_admin());

-- Prevent tampering/deletion of audit logs
CREATE POLICY audit_logs_insert_only ON public.audit_logs
  FOR INSERT
  WITH CHECK (true);

-- 7. SEED DEFAULT INITIAL ACCOUNTS (If not already present)
INSERT INTO public.accounts (id, mobile, name, role, status, pin_hash, salt, failed_attempts, created_at, updated_at)
VALUES
  (
    'cust_priya',
    '9876543210',
    'Priya Sharma',
    'customer',
    'active',
    '96e92aae41214399b95859674cbef45313a6d18dfb48f9b885c309736aeb4d95', -- PIN: 123456
    'opti_salt_cust_1',
    0,
    now(),
    now()
  ),
  (
    'admin_store',
    '9876543211',
    'Rahul Mehta (Store Manager)',
    'admin',
    'active',
    '55ae7f2df3edc346277d5ec9a999d22c6af63fd48619541826e27b5800da8df3', -- PIN: 654321
    'opti_salt_adm_2',
    0,
    now(),
    now()
  ),
  (
    'master_admin',
    '9876543212',
    'Ibrahim Labs (Chief Admin)',
    'master_admin',
    'active',
    '46e2aa8ad0ef5faf17baa41b271029a0d8fdd37d1a7aeeca807ec435a6052405', -- PIN: 999888
    'opti_salt_mstr_3',
    0,
    now(),
    now()
  )
ON CONFLICT (id) DO NOTHING;
