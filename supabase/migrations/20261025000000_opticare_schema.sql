-- ==============================================================================
-- OPTICARE DATABASE SCHEMA & ROW LEVEL SECURITY (RLS) POLICIES
-- Target engine: PostgreSQL 15+ / Supabase
-- Built by Ibrahim Labs for OptiCare
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
CREATE TYPE user_role AS ENUM ('guest', 'customer', 'admin');
CREATE TYPE subscription_status AS ENUM ('pending_auth', 'active', 'past_due', 'cancelled', 'expired', 'failed');
CREATE TYPE payment_status AS ENUM ('paid', 'failed', 'pending', 'refunded');
CREATE TYPE appointment_status AS ENUM ('scheduled', 'completed', 'cancelled');

-- Helper function to check if requesting user is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    coalesce(
      (auth.jwt() -> 'user_metadata' ->> 'role')::text = 'admin',
      (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')),
      false
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. PROFILES TABLE (Linked to auth.users in Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'customer',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  city TEXT DEFAULT '',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. SERVICES TABLE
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

-- 5. OFFERS TABLE
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  valid_until DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_members_only BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. VIDEOS TABLE (YouTube embeds)
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  youtube_url TEXT NOT NULL,
  category TEXT DEFAULT 'Educational',
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. MEMBERSHIP PLANS TABLE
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

-- 8. SUBSCRIPTIONS TABLE
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.membership_plans(id),
  status subscription_status NOT NULL DEFAULT 'active',
  provider_subscription_id TEXT UNIQUE, -- Razorpay sub_xxx
  price_inr NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  next_billing_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  amount_inr NUMERIC(10, 2) NOT NULL,
  status payment_status NOT NULL DEFAULT 'paid',
  purpose TEXT NOT NULL DEFAULT 'Membership',
  provider_payment_id TEXT UNIQUE, -- Razorpay pay_xxx
  reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. VISITS TABLE (Administrative Eye Checkups & Consultations)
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

-- 11. PRESCRIPTIONS TABLE (Optical Power Records)
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
  prescription_date DATE NOT NULL DEFAULT CURRENT_DATE,
  -- Right eye (OD)
  od_sph NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
  od_cyl NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
  od_axis INT NOT NULL DEFAULT 0 CHECK (od_axis >= 0 AND od_axis <= 180),
  -- Left eye (OS)
  os_sph NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
  os_cyl NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
  os_axis INT NOT NULL DEFAULT 0 CHECK (os_axis >= 0 AND os_axis <= 180),
  -- Common measurements
  pd_mm NUMERIC(4, 1) NOT NULL DEFAULT 63.0,
  near_add NUMERIC(4, 2) DEFAULT NULL,
  prescribing_optometrist TEXT DEFAULT 'Staff Optometrist',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'Eye Checkup',
  status appointment_status NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. PURCHASES TABLE
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  item TEXT NOT NULL,
  amount_inr NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. WEBHOOK EVENTS TABLE (Idempotent Razorpay event storage)
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'processed'
);

-- 16. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON public.subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_visits_customer ON public.visits(customer_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_customer ON public.prescriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON public.appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_customer ON public.purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_webhook_event_id ON public.webhook_events(event_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Public profiles can be created upon registration"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Customers can view their own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id OR is_admin());

CREATE POLICY "Customers can update their own personal info (non-role)"
  ON public.profiles FOR UPDATE USING (auth.uid() = id OR is_admin())
  WITH CHECK (
    -- Prevent customers from escalating role to admin
    (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
    OR is_admin()
  );

-- PUBLIC CONTENT (Services, Offers, Videos, Membership Plans)
CREATE POLICY "Anyone can view active services"
  ON public.services FOR SELECT USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage services"
  ON public.services FOR ALL USING (is_admin());

CREATE POLICY "Anyone can view published offers"
  ON public.offers FOR SELECT USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage offers"
  ON public.offers FOR ALL USING (is_admin());

CREATE POLICY "Anyone can view active videos"
  ON public.videos FOR SELECT USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage videos"
  ON public.videos FOR ALL USING (is_admin());

CREATE POLICY "Anyone can view active membership plans"
  ON public.membership_plans FOR SELECT USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage membership plans"
  ON public.membership_plans FOR ALL USING (is_admin());

-- CUSTOMER RECORDS (Subscriptions, Payments, Visits, Prescriptions, Appointments, Purchases)
-- Subscriptions
CREATE POLICY "Customers can view their own subscriptions"
  ON public.subscriptions FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage subscriptions"
  ON public.subscriptions FOR ALL USING (is_admin());

-- Payments
CREATE POLICY "Customers can view their own payments"
  ON public.payments FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage payments"
  ON public.payments FOR ALL USING (is_admin());

-- Visits
CREATE POLICY "Customers can view their own visits"
  ON public.visits FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage visits"
  ON public.visits FOR ALL USING (is_admin());

-- Prescriptions
CREATE POLICY "Customers can view their own prescriptions"
  ON public.prescriptions FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage prescriptions"
  ON public.prescriptions FOR ALL USING (is_admin());

-- Appointments
CREATE POLICY "Customers can view their own appointments"
  ON public.appointments FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Customers can create appointments for themselves"
  ON public.appointments FOR INSERT WITH CHECK (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Customers can cancel their scheduled appointments"
  ON public.appointments FOR UPDATE USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage all appointments"
  ON public.appointments FOR ALL USING (is_admin());

-- Purchases
CREATE POLICY "Customers can view their own purchases"
  ON public.purchases FOR SELECT USING (customer_id = auth.uid() OR is_admin());

CREATE POLICY "Admins can manage purchases"
  ON public.purchases FOR ALL USING (is_admin());

-- AUDIT LOGS & WEBHOOK EVENTS (Strictly Admin / Service Role)
CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT USING (is_admin());

CREATE POLICY "Admins can view webhook events"
  ON public.webhook_events FOR SELECT USING (is_admin());
