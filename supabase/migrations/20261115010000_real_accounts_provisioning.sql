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

-- 2. REMOVE OBSOLETE DEMO ACCOUNTS (PRESERVE AUTHORITATIVE REAL ACCOUNTS)
DELETE FROM public.accounts WHERE mobile IN ('9876543211', '9876543212');

-- 3. PROVISION MASTER ADMIN (Md Ibrahim - 9505349618)
-- Initial Temporary PIN: 123456 (PBKDF2 SHA-256 100k iterations)
-- Salt: opti_salt_master_9505349618
-- Hash: 82da2d61cc66fef42c68393a86125cb8ab7ed65215366d5f503bb14150894ce4
-- IDEMPOTENT: Never overwrites an established user's PIN on migration rerun!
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
  updated_at = now()
WHERE public.accounts.pin_hash IS NULL;

-- 4. PROVISION SHOP ADMIN (Store Admin - 7093772238)
-- Initial Temporary PIN: 123456 (PBKDF2 SHA-256 100k iterations)
-- Salt: opti_salt_admin_7093772238
-- Hash: 9023af1428dbeb18abe8958bd3e21a038716e23d72ff7781b58dee15845bee83
-- IDEMPOTENT: Never overwrites an established user's PIN on migration rerun!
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
  updated_at = now()
WHERE public.accounts.pin_hash IS NULL;

-- 5. UPDATE PROFILES FOR MASTER ADMIN & ADMIN
UPDATE public.profiles
SET role = 'master_admin', name = 'Md Ibrahim (Master Admin)'
WHERE phone = '9505349618';

-- 6. ENSURE RLS POLICIES REMAIN ACTIVE AND SOUND
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
