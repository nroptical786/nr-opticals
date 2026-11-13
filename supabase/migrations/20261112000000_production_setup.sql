-- ==============================================================================
-- OPTICARE COMPLETE PRODUCTION DATABASE SETUP & SECURITY MIGRATION
-- Migration: 20261112000000_production_setup.sql
-- Database: PostgreSQL 15+ / Supabase
-- ==============================================================================
-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- 2. ENUMS
DO $$ BEGIN IF NOT EXISTS (
  SELECT 1
  FROM pg_type
  WHERE typname = 'user_role'
) THEN CREATE TYPE user_role AS ENUM (
  'guest',
  'customer',
  'staff',
  'supervisor',
  'admin',
  'master_admin'
);
ELSE BEGIN ALTER TYPE user_role
ADD VALUE IF NOT EXISTS 'staff';
ALTER TYPE user_role
ADD VALUE IF NOT EXISTS 'supervisor';
ALTER TYPE user_role
ADD VALUE IF NOT EXISTS 'master_admin';
EXCEPTION
WHEN duplicate_object THEN NULL;
END;
END IF;
END $$;
DO $$ BEGIN IF NOT EXISTS (
  SELECT 1
  FROM pg_type
  WHERE typname = 'account_status'
) THEN CREATE TYPE account_status AS ENUM ('active', 'disabled', 'locked');
END IF;
END $$;
DO $$ BEGIN IF NOT EXISTS (
  SELECT 1
  FROM pg_type
  WHERE typname = 'subscription_status'
) THEN CREATE TYPE subscription_status AS ENUM (
  'pending_auth',
  'active',
  'past_due',
  'cancelled',
  'expired',
  'failed'
);
END IF;
END $$;
DO $$ BEGIN IF NOT EXISTS (
  SELECT 1
  FROM pg_type
  WHERE typname = 'payment_status'
) THEN CREATE TYPE payment_status AS ENUM ('paid', 'failed', 'pending', 'refunded');
END IF;
END $$;
DO $$ BEGIN IF NOT EXISTS (
  SELECT 1
  FROM pg_type
  WHERE typname = 'appointment_status'
) THEN CREATE TYPE appointment_status AS ENUM ('scheduled', 'completed', 'cancelled');
END IF;
END $$;
-- 3. PROFILES TABLE (Linked to auth.users in Supabase or in-store walk-in customers)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'customer',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT DEFAULT '',
  address TEXT DEFAULT '',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 4. ACCOUNTS TABLE (Supports PIN mobile auth, lockout protection, salted credentials)
CREATE TABLE IF NOT EXISTS public.accounts (
  id TEXT PRIMARY KEY,
  customer_id UUID REFERENCES public.profiles(id) ON DELETE
  SET NULL,
    mobile TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'customer',
    status account_status NOT NULL DEFAULT 'active',
    pin_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    failed_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 5. STAFF & EMPLOYEE MANAGEMENT TABLE
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id TEXT REFERENCES public.accounts(id) ON DELETE
  SET NULL,
    profile_id UUID REFERENCES public.profiles(id) ON DELETE
  SET NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Optometrist',
    phone TEXT NOT NULL,
    email TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 6. OPTICAL PRODUCTS & INVENTORY TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE,
  category TEXT NOT NULL DEFAULT 'Frames',
  brand TEXT,
  model_number TEXT,
  frame_type TEXT,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  stock_quantity INT NOT NULL DEFAULT 0,
  min_stock_alert INT NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT true,
  image_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 7. SERVICES TABLE
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Eye Care',
  price NUMERIC(10, 2) DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 8. OFFERS TABLE
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  valid_until DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_members_only BOOLEAN NOT NULL DEFAULT false,
  discount_percentage INT DEFAULT 0,
  terms TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 9. VIDEOS TABLE
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  youtube_url TEXT NOT NULL,
  category TEXT DEFAULT 'Educational',
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 10. MEMBERSHIP PLANS TABLE
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  amount_inr NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  billing_interval TEXT NOT NULL DEFAULT 'monthly',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 11. SUBSCRIPTIONS TABLE
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.membership_plans(id),
  status subscription_status NOT NULL DEFAULT 'active',
  provider_subscription_id TEXT UNIQUE,
  price_inr NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  plan_name TEXT DEFAULT 'Care Plus Membership',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  next_billing_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 12. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE
  SET NULL,
    amount_inr NUMERIC(10, 2) NOT NULL,
    status payment_status NOT NULL DEFAULT 'paid',
    purpose TEXT NOT NULL DEFAULT 'Membership',
    provider_payment_id TEXT UNIQUE,
    reference TEXT NOT NULL,
    method TEXT DEFAULT 'UPI',
    failure_reason TEXT,
    receipt_number TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 13. VISITS TABLE (Refractive tests and checkup logs)
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  visit_type TEXT NOT NULL DEFAULT 'Computerised Eye Checkup',
  notes TEXT NOT NULL,
  staff TEXT NOT NULL DEFAULT 'Staff Optometrist',
  follow_up_recommendation DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 14. PRESCRIPTIONS TABLE (Optical Power & Refraction)
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE
  SET NULL,
    prescription_date DATE NOT NULL DEFAULT CURRENT_DATE,
    -- Right eye (OD)
    od_sph NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
    od_cyl NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
    od_axis INT NOT NULL DEFAULT 0 CHECK (
      od_axis >= 0
      AND od_axis <= 180
    ),
    -- Left eye (OS)
    os_sph NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
    os_cyl NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
    os_axis INT NOT NULL DEFAULT 0 CHECK (
      os_axis >= 0
      AND os_axis <= 180
    ),
    -- Common measurements
    pd_mm NUMERIC(4, 1) NOT NULL DEFAULT 63.0,
    near_add NUMERIC(4, 2) DEFAULT NULL,
    prescribing_optometrist TEXT DEFAULT 'Staff Optometrist',
    follow_up_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 15. APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'Eye Checkup',
  status appointment_status NOT NULL DEFAULT 'scheduled',
  staff TEXT DEFAULT 'Staff Optometrist',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 16. PURCHASES / ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  item TEXT NOT NULL,
  amount_inr NUMERIC(10, 2) NOT NULL,
  invoice_id TEXT,
  payment_id UUID REFERENCES public.payments(id) ON DELETE
  SET NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE
  SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 17. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 18. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE
  SET NULL,
    actor TEXT NOT NULL DEFAULT 'System',
    actor_role TEXT,
    target_customer_id UUID REFERENCES public.profiles(id) ON DELETE
  SET NULL,
    target_account_id TEXT,
    action TEXT NOT NULL,
    details TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 19. WEBHOOK EVENTS TABLE (Idempotency guarantee for Razorpay)
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'processed'
);
-- 20. SHOP SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.shop_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_name TEXT NOT NULL DEFAULT 'OptiCare',
  tagline TEXT DEFAULT 'Eye checkups & eyewear, done with care.',
  address TEXT DEFAULT '12 MG Road, Near City Market, Bengaluru 560001',
  phone TEXT DEFAULT '+91 98765 43210',
  email TEXT DEFAULT 'hello@opticare.example',
  hours TEXT DEFAULT 'Mon–Sat, 10:00 AM – 8:30 PM · Sun closed',
  map_query TEXT DEFAULT 'MG Road Bengaluru',
  membership_price NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  razorpay_key_id TEXT,
  membership_terms TEXT,
  lockout_threshold INT DEFAULT 5,
  lockout_duration_minutes INT DEFAULT 15,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 21. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_auth_user ON public.profiles(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_mobile ON public.accounts(mobile);
CREATE INDEX IF NOT EXISTS idx_accounts_role ON public.accounts(role);
CREATE INDEX IF NOT EXISTS idx_accounts_status ON public.accounts(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON public.subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_visits_customer ON public.visits(customer_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_customer ON public.prescriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON public.appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_customer ON public.purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_customer ON public.notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_webhook_event_id ON public.webhook_events(event_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
-- 22. AUTHORIZATION HELPER FUNCTIONS (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$ BEGIN RETURN (
    coalesce(
      (auth.jwt()->'user_metadata'->>'role')::text IN ('admin', 'master_admin'),
      (
        EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE (
              id = auth.uid()
              OR auth_user_id = auth.uid()
            )
            AND role IN ('admin', 'master_admin')
        )
      ),
      (
        EXISTS (
          SELECT 1
          FROM public.accounts
          WHERE (
              id = (auth.jwt()->'user_metadata'->>'account_id')::text
              OR mobile = (auth.jwt()->>'phone')::text
            )
            AND role IN ('admin', 'master_admin')
        )
      ),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION is_supervisor() RETURNS BOOLEAN AS $$ BEGIN RETURN (
    coalesce(
      (auth.jwt()->'user_metadata'->>'role')::text IN ('admin', 'master_admin', 'supervisor'),
      (
        EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE (
              id = auth.uid()
              OR auth_user_id = auth.uid()
            )
            AND role IN ('admin', 'master_admin', 'supervisor')
        )
      ),
      (
        EXISTS (
          SELECT 1
          FROM public.accounts
          WHERE (
              id = (auth.jwt()->'user_metadata'->>'account_id')::text
              OR mobile = (auth.jwt()->>'phone')::text
            )
            AND role IN ('admin', 'master_admin', 'supervisor')
        )
      ),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION is_staff() RETURNS BOOLEAN AS $$ BEGIN RETURN (
    coalesce(
      (auth.jwt()->'user_metadata'->>'role')::text IN ('admin', 'master_admin', 'supervisor', 'staff'),
      (
        EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE (
              id = auth.uid()
              OR auth_user_id = auth.uid()
            )
            AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
        )
      ),
      (
        EXISTS (
          SELECT 1
          FROM public.accounts
          WHERE (
              id = (auth.jwt()->'user_metadata'->>'account_id')::text
              OR mobile = (auth.jwt()->>'phone')::text
            )
            AND role IN ('admin', 'master_admin', 'supervisor', 'staff')
        )
      ),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION is_master_admin() RETURNS BOOLEAN AS $$ BEGIN RETURN (
    coalesce(
      (auth.jwt()->'user_metadata'->>'role')::text = 'master_admin',
      (
        EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE (
              id = auth.uid()
              OR auth_user_id = auth.uid()
            )
            AND role = 'master_admin'
        )
      ),
      (
        EXISTS (
          SELECT 1
          FROM public.accounts
          WHERE (
              id = (auth.jwt()->'user_metadata'->>'account_id')::text
              OR mobile = (auth.jwt()->>'phone')::text
            )
            AND role = 'master_admin'
        )
      ),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- 23. ROW LEVEL SECURITY (RLS) ENFORCEMENT
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
-- 24. RLS POLICIES
-- PROFILES
DROP POLICY IF EXISTS "Public profiles can be created upon registration" ON public.profiles;
CREATE POLICY "Public profiles can be created upon registration" ON public.profiles FOR
INSERT WITH CHECK (
    auth.uid() = id
    OR auth.uid() = auth_user_id
    OR is_staff()
    OR auth.uid() IS NULL
  );
DROP POLICY IF EXISTS "Customers can view their own profile" ON public.profiles;
CREATE POLICY "Customers can view their own profile" ON public.profiles FOR
SELECT USING (
    auth.uid() = id
    OR auth.uid() = auth_user_id
    OR is_staff()
  );
DROP POLICY IF EXISTS "Customers can update their own personal info" ON public.profiles;
CREATE POLICY "Customers can update their own personal info" ON public.profiles FOR
UPDATE USING (
    auth.uid() = id
    OR auth.uid() = auth_user_id
    OR is_admin()
  ) WITH CHECK (
    (
      (
        auth.uid() = id
        OR auth.uid() = auth_user_id
      )
      AND role = (
        SELECT p.role
        FROM public.profiles p
        WHERE p.id = profiles.id
      )
    )
    OR is_admin()
  );
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
CREATE POLICY "Admins can delete profiles" ON public.profiles FOR DELETE USING (is_admin());
-- ACCOUNTS
DROP POLICY IF EXISTS accounts_select_self ON public.accounts;
CREATE POLICY accounts_select_self ON public.accounts FOR
SELECT USING (
    id = (auth.jwt()->'user_metadata'->>'account_id')::text
    OR mobile = (auth.jwt()->>'phone')::text
    OR is_staff()
  );
DROP POLICY IF EXISTS accounts_update_self ON public.accounts;
CREATE POLICY accounts_update_self ON public.accounts FOR
UPDATE USING (
    id = (auth.jwt()->'user_metadata'->>'account_id')::text
    OR is_supervisor()
  );
DROP POLICY IF EXISTS accounts_master_management ON public.accounts;
CREATE POLICY accounts_master_management ON public.accounts FOR ALL USING (is_master_admin()) WITH CHECK (is_master_admin());
-- STAFF
DROP POLICY IF EXISTS staff_select ON public.staff;
CREATE POLICY staff_select ON public.staff FOR
SELECT USING (is_staff());
DROP POLICY IF EXISTS staff_manage ON public.staff;
CREATE POLICY staff_manage ON public.staff FOR ALL USING (is_admin());
-- PRODUCTS
DROP POLICY IF EXISTS products_public_read ON public.products;
CREATE POLICY products_public_read ON public.products FOR
SELECT USING (
    is_active = true
    OR is_staff()
  );
DROP POLICY IF EXISTS products_admin_all ON public.products;
CREATE POLICY products_admin_all ON public.products FOR ALL USING (is_admin());
-- PUBLIC CONTENT (Services, Offers, Videos, Plans, Settings)
DROP POLICY IF EXISTS "services_read" ON public.services;
CREATE POLICY "services_read" ON public.services FOR
SELECT USING (
    is_active = true
    OR is_staff()
  );
DROP POLICY IF EXISTS "services_admin" ON public.services;
CREATE POLICY "services_admin" ON public.services FOR ALL USING (is_admin());
DROP POLICY IF EXISTS "offers_read" ON public.offers;
CREATE POLICY "offers_read" ON public.offers FOR
SELECT USING (
    is_active = true
    OR is_staff()
  );
DROP POLICY IF EXISTS "offers_admin" ON public.offers;
CREATE POLICY "offers_admin" ON public.offers FOR ALL USING (is_admin());
DROP POLICY IF EXISTS "videos_read" ON public.videos;
CREATE POLICY "videos_read" ON public.videos FOR
SELECT USING (
    is_active = true
    OR is_staff()
  );
DROP POLICY IF EXISTS "videos_admin" ON public.videos;
CREATE POLICY "videos_admin" ON public.videos FOR ALL USING (is_admin());
DROP POLICY IF EXISTS "plans_read" ON public.membership_plans;
CREATE POLICY "plans_read" ON public.membership_plans FOR
SELECT USING (
    is_active = true
    OR is_staff()
  );
DROP POLICY IF EXISTS "plans_admin" ON public.membership_plans;
CREATE POLICY "plans_admin" ON public.membership_plans FOR ALL USING (is_admin());
DROP POLICY IF EXISTS "settings_read" ON public.shop_settings;
CREATE POLICY "settings_read" ON public.shop_settings FOR
SELECT USING (true);
DROP POLICY IF EXISTS "settings_admin" ON public.shop_settings;
CREATE POLICY "settings_admin" ON public.shop_settings FOR ALL USING (is_admin());
-- SUBSCRIPTIONS
DROP POLICY IF EXISTS "subscriptions_select" ON public.subscriptions;
CREATE POLICY "subscriptions_select" ON public.subscriptions FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "subscriptions_manage" ON public.subscriptions;
CREATE POLICY "subscriptions_manage" ON public.subscriptions FOR ALL USING (is_admin());
-- PAYMENTS
DROP POLICY IF EXISTS "payments_select" ON public.payments;
CREATE POLICY "payments_select" ON public.payments FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "payments_manage" ON public.payments;
CREATE POLICY "payments_manage" ON public.payments FOR ALL USING (is_admin());
-- VISITS
DROP POLICY IF EXISTS "visits_select" ON public.visits;
CREATE POLICY "visits_select" ON public.visits FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "visits_manage" ON public.visits;
CREATE POLICY "visits_manage" ON public.visits FOR ALL USING (is_staff());
-- PRESCRIPTIONS (Medical/vision sensitive records)
DROP POLICY IF EXISTS "prescriptions_select" ON public.prescriptions;
CREATE POLICY "prescriptions_select" ON public.prescriptions FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "prescriptions_manage" ON public.prescriptions;
CREATE POLICY "prescriptions_manage" ON public.prescriptions FOR ALL USING (is_staff());
-- APPOINTMENTS
DROP POLICY IF EXISTS "appointments_select" ON public.appointments;
CREATE POLICY "appointments_select" ON public.appointments FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "appointments_insert" ON public.appointments;
CREATE POLICY "appointments_insert" ON public.appointments FOR
INSERT WITH CHECK (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "appointments_update" ON public.appointments;
CREATE POLICY "appointments_update" ON public.appointments FOR
UPDATE USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "appointments_delete" ON public.appointments;
CREATE POLICY "appointments_delete" ON public.appointments FOR DELETE USING (is_admin());
-- PURCHASES
DROP POLICY IF EXISTS "purchases_select" ON public.purchases;
CREATE POLICY "purchases_select" ON public.purchases FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "purchases_manage" ON public.purchases;
CREATE POLICY "purchases_manage" ON public.purchases FOR ALL USING (is_admin());
-- NOTIFICATIONS
DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications FOR
SELECT USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications FOR
UPDATE USING (
    customer_id IN (
      SELECT p.id
      FROM public.profiles p
      WHERE p.id = auth.uid()
        OR p.auth_user_id = auth.uid()
    )
    OR is_staff()
  );
DROP POLICY IF EXISTS "notifications_manage" ON public.notifications;
CREATE POLICY "notifications_manage" ON public.notifications FOR ALL USING (is_admin());
-- AUDIT LOGS (Immutable security log)
DROP POLICY IF EXISTS "audit_logs_select" ON public.audit_logs;
CREATE POLICY "audit_logs_select" ON public.audit_logs FOR
SELECT USING (is_admin());
DROP POLICY IF EXISTS "audit_logs_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_insert" ON public.audit_logs FOR
INSERT WITH CHECK (true);
-- WEBHOOK EVENTS
DROP POLICY IF EXISTS "webhooks_select" ON public.webhook_events;
CREATE POLICY "webhooks_select" ON public.webhook_events FOR
SELECT USING (is_admin());
DROP POLICY IF EXISTS "webhooks_insert" ON public.webhook_events;
CREATE POLICY "webhooks_insert" ON public.webhook_events FOR
INSERT WITH CHECK (true);
-- 25. STORAGE BUCKET FOR DOCUMENTS & SENSITIVE PRESCRIPTIONS
INSERT INTO storage.buckets (
    id,
    name,
    public,
    avif_autodetection,
    file_size_limit,
    allowed_mime_types
  )
VALUES (
    'opticare-documents',
    'opticare-documents',
    false,
    false,
    10485760,
    -- 10MB limit
    ARRAY ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ) ON CONFLICT (id) DO
UPDATE
SET public = false;
-- Storage Policies
DROP POLICY IF EXISTS "opticare_documents_customer_read" ON storage.objects;
CREATE POLICY "opticare_documents_customer_read" ON storage.objects FOR
SELECT USING (
    bucket_id = 'opticare-documents'
    AND (
      (
        auth.uid() IS NOT NULL
        AND (storage.foldername(name)) [1] = auth.uid()::text
      )
      OR is_staff()
    )
  );
DROP POLICY IF EXISTS "opticare_documents_customer_insert" ON storage.objects;
CREATE POLICY "opticare_documents_customer_insert" ON storage.objects FOR
INSERT WITH CHECK (
    bucket_id = 'opticare-documents'
    AND (
      (
        auth.uid() IS NOT NULL
        AND (storage.foldername(name)) [1] = auth.uid()::text
      )
      OR is_staff()
    )
  );
DROP POLICY IF EXISTS "opticare_documents_admin_all" ON storage.objects;
CREATE POLICY "opticare_documents_admin_all" ON storage.objects FOR ALL USING (
  bucket_id = 'opticare-documents'
  AND is_admin()
);
-- 26. INITIAL PRODUCTION SEEDS (Settings, Plans, Services, Videos, Offers, Accounts)
INSERT INTO public.shop_settings (
    shop_name,
    tagline,
    address,
    phone,
    email,
    hours,
    map_query,
    membership_price,
    lockout_threshold,
    lockout_duration_minutes
  )
VALUES (
    'OptiCare',
    'Eye checkups & eyewear, done with care.',
    '12 MG Road, Near City Market, Bengaluru 560001',
    '+91 98765 43210',
    'hello@opticare.example',
    'Mon–Sat, 10:00 AM – 8:30 PM · Sun closed',
    'MG Road Bengaluru',
    10.00,
    5,
    15
  ) ON CONFLICT DO NOTHING;
INSERT INTO public.membership_plans (
    id,
    plan_code,
    name,
    description,
    amount_inr,
    billing_interval,
    is_active
  )
VALUES (
    'c1111111-1111-1111-1111-111111111111',
    'opticare_monthly_10',
    'OptiCare Care Plus Membership',
    'Full eye checkups every 6 months, lens power history in your portal, member-only discounts, and priority appointments.',
    10.00,
    'monthly',
    true
  ) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.services (
    id,
    title,
    description,
    category,
    price,
    is_active,
    display_order
  )
VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'Computerised Eye Checkup',
    'Quick, comprehensive vision testing with high-precision autorefractor and power recording.',
    'Eye Care',
    150.00,
    true,
    1
  ),
  (
    'a1111111-1111-1111-1111-111111111112',
    'Designer Spectacle Frames',
    'Curated collection of titanium, acetate, and lightweight metal frames fitted to your facial profile.',
    'Eyewear',
    799.00,
    true,
    2
  ),
  (
    'a1111111-1111-1111-1111-111111111113',
    'Blue-Cut & Anti-Glare Lenses',
    'High-index optical lenses with blue light filter and hydrophobic anti-reflective coating.',
    'Lenses',
    950.00,
    true,
    3
  ),
  (
    'a1111111-1111-1111-1111-111111111114',
    'Progressive & Bifocal Lenses',
    'Seamless vision transition for near, intermediate, and distance without visual lines.',
    'Lenses',
    2400.00,
    true,
    4
  ),
  (
    'a1111111-1111-1111-1111-111111111115',
    'Contact Lens Fitting & Trials',
    'Daily and monthly disposable soft contact lenses with personalized fitting guidance.',
    'Contact Lenses',
    450.00,
    true,
    5
  ),
  (
    'a1111111-1111-1111-1111-111111111116',
    'Frame Repairs & Adjustments',
    'Complimentary screw tightening, ultrasonic frame cleaning, and silicone nose pad replacements.',
    'Support',
    0.00,
    true,
    6
  ) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.offers (
    id,
    title,
    description,
    valid_until,
    is_active,
    is_members_only,
    discount_percentage
  )
VALUES (
    'b1111111-1111-1111-1111-111111111111',
    'Buy One Frame, Get Lens 50% Off',
    'Purchase any branded spectacle frame and receive 50% discount on premium anti-glare lenses.',
    '2026-12-31',
    true,
    false,
    50
  ),
  (
    'b1111111-1111-1111-1111-111111111112',
    'Member Exclusive: Free Anti-Glare Upgrade',
    'Active OptiCare members receive a complimentary anti-glare coating upgrade on all single-vision lenses.',
    '2026-11-30',
    true,
    true,
    100
  ),
  (
    'b1111111-1111-1111-1111-111111111113',
    'Family Eye Health Screening Package',
    'Bring up to 3 family members for simultaneous vision testing and prescription check for just ₹250.',
    '2026-12-15',
    true,
    false,
    40
  ) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.videos (
    id,
    title,
    youtube_url,
    category,
    description,
    display_order,
    is_active
  )
VALUES (
    'd1111111-1111-1111-1111-111111111111',
    'How to Clean and Care for Your Spectacle Lenses',
    'https://www.youtube.com/watch?v=y2qN7617bY4',
    'Care Tips',
    'Daily maintenance and lens cleaning tips.',
    1,
    true
  ),
  (
    'd1111111-1111-1111-1111-111111111112',
    'Choosing Frames for Your Face Shape',
    'https://www.youtube.com/watch?v=k2dqcCIKQG4',
    'Guides',
    'Guide to selecting the best spectacles.',
    2,
    true
  ),
  (
    'd1111111-1111-1111-1111-111111111113',
    'What Happens During an Eye Checkup',
    'https://www.youtube.com/watch?v=3AIL5kwnoZo',
    'Tutorials',
    'Step by step computerized vision test walkthrough.',
    3,
    true
  ) ON CONFLICT (id) DO NOTHING;
-- Initial default authorized accounts for PIN auth
INSERT INTO public.accounts (
    id,
    mobile,
    name,
    role,
    status,
    pin_hash,
    salt,
    failed_attempts,
    created_at,
    updated_at
  )
VALUES (
    'master_admin',
    '9876543212',
    'Ibrahim Labs (Chief Admin)',
    'master_admin',
    'active',
    '46e2aa8ad0ef5faf17baa41b271029a0d8fdd37d1a7aeeca807ec435a6052405',
    -- PIN: 999888
    'opti_salt_mstr_3',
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
    '55ae7f2df3edc346277d5ec9a999d22c6af63fd48619541826e27b5800da8df3',
    -- PIN: 654321
    'opti_salt_adm_2',
    0,
    now(),
    now()
  ),
  (
    'cust_priya',
    '9876543210',
    'Priya Sharma',
    'customer',
    'active',
    '96e92aae41214399b95859674cbef45313a6d18dfb48f9b885c309736aeb4d95',
    -- PIN: 123456
    'opti_salt_cust_1',
    0,
    now(),
    now()
  ) ON CONFLICT (id) DO NOTHING;
-- Initial optical products inventory seed
INSERT INTO public.products (
    id,
    name,
    sku,
    category,
    brand,
    model_number,
    frame_type,
    price,
    stock_quantity,
    min_stock_alert,
    is_active,
    description
  )
VALUES (
    'e1111111-1111-1111-1111-111111111111',
    'OptiCare Titanium Classic Aviator',
    'OPT-TIT-001',
    'Frames',
    'OptiCare Signature',
    'OC-701',
    'Full Rim',
    2499.00,
    15,
    3,
    true,
    'Ultra-light aerospace-grade titanium frame with flexible spring hinges.'
  ),
  (
    'e1111111-1111-1111-1111-111111111112',
    'Matte Black Acetate Wayfarer',
    'OPT-ACE-002',
    'Frames',
    'OptiCare Urban',
    'OC-405',
    'Full Rim',
    1499.00,
    22,
    5,
    true,
    'Handcrafted cellulose acetate frame with sculpted keyhole bridge.'
  ),
  (
    'e1111111-1111-1111-1111-111111111113',
    'Sleek Half-Rim Business Steel',
    'OPT-STL-003',
    'Frames',
    'OptiCare Executive',
    'OC-202',
    'Half Rim',
    1899.00,
    12,
    4,
    true,
    'Surgical stainless steel semi-rimless frame with silicone adjustable nose pads.'
  ),
  (
    'e1111111-1111-1111-1111-111111111114',
    'Blue-Block 1.56 AR Lenses (Pair)',
    'LNS-BB-156',
    'Lenses',
    'OptiView',
    'OV-156',
    NULL,
    950.00,
    50,
    10,
    true,
    'Digital blue light filter with anti-reflective coating.'
  ),
  (
    'e1111111-1111-1111-1111-111111111115',
    'Anti-Fog Lens Cleaning Spray (50ml)',
    'ACC-SPR-001',
    'Accessories',
    'OptiClean',
    'OC-SP50',
    NULL,
    150.00,
    40,
    8,
    true,
    'Streak-free optical cleaning formula with microfiber cloth included.'
  ) ON CONFLICT (id) DO NOTHING;