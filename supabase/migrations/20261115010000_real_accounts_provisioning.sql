-- ==============================================================================
-- OPTICARE REAL ACCOUNTS & MANDATORY PIN CHANGE MIGRATION
-- Provisions authoritative Master Admin (9505349618) and Shop Admin (7093772238)
-- with initial temporary PIN 123456 and must_change_pin flag.
-- Removes obsolete dummy accounts.
-- Ibrahim Labs for OptiCare
-- ==============================================================================

-- 1. ADD must_change_pin COLUMN TO accounts TABLE
ALTER TABLE public.accounts
ADD COLUMN IF NOT EXISTS must_change_pin BOOLEAN NOT NULL DEFAULT false;

-- 2. REMOVE OBSOLETE DEMO ACCOUNTS AND CONFLICTING OLD ROWS
DELETE FROM public.accounts WHERE mobile IN ('9876543211', '9876543212');
DELETE FROM public.accounts WHERE id = '233a6e42-cdc1-467f-a10e-99ec6ea3e32b' OR mobile = '9505349618';
DELETE FROM public.accounts WHERE mobile = '7093772238' OR id = 'admin_store';

-- 3. PROVISION MASTER ADMIN (Md Ibrahim - 9505349618)
-- Initial Temporary PIN: 123456 (PBKDF2 SHA-256 100k iterations)
-- Salt: opti_salt_master_9505349618
-- Hash: 82da2d61cc66fef42c68393a86125cb8ab7ed65215366d5f503bb14150894ce4
INSERT INTO public.accounts (
  id,
  mobile,
  name,
  role,
  status,
  pin_hash,
  salt,
  must_change_pin,
  failed_attempts,
  locked_until,
  created_at,
  updated_at
) VALUES (
  'master_admin',
  '9505349618',
  'Md Ibrahim (Master Admin)',
  'master_admin',
  'active',
  '82da2d61cc66fef42c68393a86125cb8ab7ed65215366d5f503bb14150894ce4',
  'opti_salt_master_9505349618',
  true,
  0,
  null,
  now(),
  now()
) ON CONFLICT (id) DO UPDATE SET
  mobile = EXCLUDED.mobile,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  status = EXCLUDED.status,
  pin_hash = EXCLUDED.pin_hash,
  salt = EXCLUDED.salt,
  must_change_pin = EXCLUDED.must_change_pin,
  failed_attempts = 0,
  locked_until = null,
  updated_at = now();

-- 4. PROVISION SHOP ADMIN (Store Admin - 7093772238)
-- Initial Temporary PIN: 123456 (PBKDF2 SHA-256 100k iterations)
-- Salt: opti_salt_admin_7093772238
-- Hash: 9023af1428dbeb18abe8958bd3e21a038716e23d72ff7781b58dee15845bee83
INSERT INTO public.accounts (
  id,
  mobile,
  name,
  role,
  status,
  pin_hash,
  salt,
  must_change_pin,
  failed_attempts,
  locked_until,
  created_at,
  updated_at
) VALUES (
  'admin_store',
  '7093772238',
  'OptiCare Store Admin',
  'admin',
  'active',
  '9023af1428dbeb18abe8958bd3e21a038716e23d72ff7781b58dee15845bee83',
  'opti_salt_admin_7093772238',
  true,
  0,
  null,
  now(),
  now()
) ON CONFLICT (id) DO UPDATE SET
  mobile = EXCLUDED.mobile,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  status = EXCLUDED.status,
  pin_hash = EXCLUDED.pin_hash,
  salt = EXCLUDED.salt,
  must_change_pin = EXCLUDED.must_change_pin,
  failed_attempts = 0,
  locked_until = null,
  updated_at = now();

-- 5. UPDATE PROFILES FOR MASTER ADMIN & ADMIN
UPDATE public.profiles
SET role = 'master_admin', name = 'Md Ibrahim (Master Admin)'
WHERE phone = '9505349618';

-- 6. ENSURE RLS POLICIES REMAIN ACTIVE AND SOUND
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
