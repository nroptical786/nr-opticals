-- OptiCare schema for Lovable Cloud (from the original project's final schema)

CREATE TYPE public.account_status AS ENUM ('active', 'disabled', 'locked');
CREATE TYPE public.appointment_status AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE public.payment_status AS ENUM ('paid', 'failed', 'pending', 'refunded');
CREATE TYPE public.subscription_status AS ENUM ('pending_auth', 'active', 'past_due', 'cancelled', 'expired', 'failed');
CREATE TYPE public.user_role AS ENUM ('guest', 'customer', 'staff', 'supervisor', 'admin', 'master_admin');
CREATE TYPE public.app_role AS ENUM ('customer', 'staff', 'supervisor', 'admin', 'master_admin');

-- ===================== TABLES =====================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  role public.user_role NOT NULL DEFAULT 'customer',
  name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  city text DEFAULT '',
  address text DEFAULT '',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_role_check CHECK (role IN ('customer', 'admin', 'master_admin'))
);

CREATE TABLE public.accounts (
  id text PRIMARY KEY,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  auth_user_id uuid UNIQUE,
  mobile text NOT NULL UNIQUE,
  name text NOT NULL,
  role public.user_role NOT NULL DEFAULT 'customer',
  status public.account_status NOT NULL DEFAULT 'active',
  pin_hash text,
  salt text,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  must_change_pin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_role_check CHECK (role IN ('customer', 'admin', 'master_admin'))
);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE TABLE public.membership_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  amount_inr numeric(10,2) NOT NULL DEFAULT 10.00,
  billing_interval text NOT NULL DEFAULT 'monthly',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.membership_plans(id),
  status public.subscription_status NOT NULL DEFAULT 'active',
  provider_subscription_id text UNIQUE,
  price_inr numeric(10,2) NOT NULL DEFAULT 10.00,
  plan_name text DEFAULT 'Care Plus Membership',
  started_at timestamptz NOT NULL DEFAULT now(),
  next_billing_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  amount_inr numeric(10,2) NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'paid',
  purpose text NOT NULL DEFAULT 'Membership',
  provider_payment_id text UNIQUE,
  reference text NOT NULL,
  method text DEFAULT 'UPI',
  failure_reason text,
  receipt_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  payment_date date DEFAULT CURRENT_DATE,
  updated_at timestamptz DEFAULT now(),
  billing_period varchar(7)
);

CREATE TABLE public.visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_type text NOT NULL DEFAULT 'Computerised Eye Checkup',
  notes text NOT NULL,
  staff text NOT NULL DEFAULT 'Staff Optometrist',
  follow_up_recommendation date,
  created_at timestamptz NOT NULL DEFAULT now(),
  summary text,
  optometrist text
);

CREATE TABLE public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  visit_id uuid REFERENCES public.visits(id) ON DELETE SET NULL,
  prescription_date date NOT NULL DEFAULT CURRENT_DATE,
  od_sph numeric(4,2) NOT NULL DEFAULT 0.00,
  od_cyl numeric(4,2) NOT NULL DEFAULT 0.00,
  od_axis integer NOT NULL DEFAULT 0,
  os_sph numeric(4,2) NOT NULL DEFAULT 0.00,
  os_cyl numeric(4,2) NOT NULL DEFAULT 0.00,
  os_axis integer NOT NULL DEFAULT 0,
  pd_mm numeric(4,1) NOT NULL DEFAULT 63.0,
  near_add numeric(4,2),
  prescribing_optometrist text DEFAULT 'Staff Optometrist',
  follow_up_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  right_sph numeric, right_cyl numeric, right_axis integer, right_add numeric,
  left_sph numeric, left_cyl numeric, left_axis integer, left_add numeric,
  pd numeric,
  optometrist text,
  CONSTRAINT prescriptions_od_axis_check CHECK (od_axis >= 0 AND od_axis <= 180),
  CONSTRAINT prescriptions_os_axis_check CHECK (os_axis >= 0 AND os_axis <= 180)
);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_date date NOT NULL,
  appointment_time text NOT NULL,
  purpose text NOT NULL DEFAULT 'Eye Checkup',
  status public.appointment_status NOT NULL DEFAULT 'scheduled',
  staff text DEFAULT 'Staff Optometrist',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  sku text UNIQUE,
  category text NOT NULL DEFAULT 'Frames',
  brand text,
  model_number text,
  frame_type text,
  price numeric(10,2) NOT NULL DEFAULT 0.00,
  stock_quantity integer NOT NULL DEFAULT 0,
  min_stock_alert integer NOT NULL DEFAULT 5,
  is_active boolean NOT NULL DEFAULT true,
  image_url text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  purchase_date date NOT NULL DEFAULT CURRENT_DATE,
  item text NOT NULL,
  amount_inr numeric(10,2) NOT NULL,
  invoice_id text,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'Eye Care',
  price numeric(10,2) DEFAULT 0.00,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  valid_until date NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  is_members_only boolean NOT NULL DEFAULT false,
  discount_percentage integer DEFAULT 0,
  terms text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  youtube_url text NOT NULL,
  category text DEFAULT 'Educational',
  description text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.shop_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name text NOT NULL DEFAULT 'OptiCare',
  tagline text DEFAULT 'Eye checkups & eyewear, done with care.',
  address text DEFAULT '12 MG Road, Near City Market, Bengaluru 560001',
  phone text DEFAULT '+91 98765 43210',
  email text DEFAULT 'hello@opticare.example',
  hours text DEFAULT 'Mon–Sat, 10:00 AM – 8:30 PM · Sun closed',
  map_query text DEFAULT 'MG Road Bengaluru',
  membership_price numeric(10,2) NOT NULL DEFAULT 10.00,
  razorpay_key_id text,
  membership_terms text,
  lockout_threshold integer DEFAULT 5,
  lockout_duration_minutes integer DEFAULT 15,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id text REFERENCES public.accounts(id) ON DELETE SET NULL,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'Optometrist',
  phone text NOT NULL,
  email text,
  is_active boolean NOT NULL DEFAULT true,
  joining_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor text NOT NULL DEFAULT 'System',
  actor_role text,
  target_customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_account_id text,
  action text NOT NULL,
  details text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'razorpay',
  event_id text NOT NULL UNIQUE,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'processed',
  processed boolean DEFAULT true
);

CREATE TABLE public.pricing_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code text NOT NULL DEFAULT 'opticare_monthly_20',
  old_price numeric(10,2) NOT NULL,
  new_price numeric(10,2) NOT NULL,
  effective_from timestamptz NOT NULL DEFAULT now(),
  changed_by text NOT NULL,
  changed_by_role text NOT NULL DEFAULT 'master_admin',
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.customer_activations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  raw_token_display text,
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL,
  activated_at timestamptz,
  device_info text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_activations_status_check CHECK (status IN ('pending', 'activated', 'expired', 'revoked'))
);

CREATE TABLE public.legal_documents (
  id text PRIMARY KEY,
  document_type text NOT NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  version text NOT NULL DEFAULT '1.0',
  content text NOT NULL,
  content_hash text NOT NULL,
  status text NOT NULL DEFAULT 'published',
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_by text NOT NULL DEFAULT 'master_admin',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT legal_documents_status_check CHECK (status IN ('published', 'draft', 'archived'))
);

CREATE TABLE public.customer_consent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id text NOT NULL REFERENCES public.legal_documents(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_version text NOT NULL,
  document_content_hash text NOT NULL,
  action text NOT NULL,
  consent_status text NOT NULL DEFAULT 'active',
  server_timestamp timestamptz NOT NULL DEFAULT now(),
  acceptance_source text NOT NULL DEFAULT 'qr_activation',
  session_reference text,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_consent_events_action_check CHECK (action IN ('accepted', 'acknowledged', 'withdrawn')),
  CONSTRAINT customer_consent_events_consent_status_check CHECK (consent_status IN ('active', 'withdrawn'))
);

CREATE TABLE public.customer_marketing_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel text NOT NULL,
  is_consented boolean NOT NULL DEFAULT false,
  consent_source text NOT NULL DEFAULT 'qr_onboarding',
  consented_at timestamptz,
  withdrawn_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_customer_channel UNIQUE (customer_id, channel),
  CONSTRAINT customer_marketing_consents_channel_check CHECK (channel IN ('whatsapp', 'sms', 'email'))
);

CREATE TABLE public.customer_privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  description text NOT NULL,
  assigned_admin text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  resolution_details text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_privacy_requests_request_type_check CHECK (request_type IN ('access', 'correction', 'deletion', 'grievance')),
  CONSTRAINT customer_privacy_requests_status_check CHECK (status IN ('pending', 'acknowledged', 'under_review', 'resolved', 'rejected'))
);

CREATE TABLE public.customer_autopay_authorizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  razorpay_subscription_id text NOT NULL,
  razorpay_mandate_id text,
  status text NOT NULL DEFAULT 'authorized',
  authorized_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  last_verified_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_autopay_authorizations_status_check CHECK (status IN ('authorized', 'active', 'cancelled', 'failed'))
);

CREATE TABLE public.partner_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  gross_amount numeric(10,2) NOT NULL DEFAULT 20.00,
  gateway_fee numeric(10,2) NOT NULL DEFAULT 0.00,
  tax_deductions numeric(10,2) NOT NULL DEFAULT 0.00,
  net_distributable numeric(10,2) NOT NULL,
  developer_share numeric(10,2) NOT NULL DEFAULT 2.00,
  doctor_share numeric(10,2) NOT NULL DEFAULT 2.00,
  optical_owner_share numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'allocated',
  payout_reference text,
  settled_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT partner_distributions_status_check CHECK (status IN ('allocated', 'adjusted', 'reversed', 'paid_out'))
);

CREATE TABLE public.partnership_agreement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL DEFAULT '1.0',
  developer_name text NOT NULL DEFAULT 'Developer Partner',
  developer_share_inr numeric(10,2) NOT NULL DEFAULT 2.00,
  doctor_name text NOT NULL DEFAULT 'Doctor Partner',
  doctor_share_inr numeric(10,2) NOT NULL DEFAULT 2.00,
  optical_owner_name text NOT NULL DEFAULT 'Optical Shop Owner',
  calculation_order text NOT NULL DEFAULT 'Gross (₹20) -> Deduct Gateway/Taxes -> Remaining Distributable -> Fixed Developer (₹2) -> Fixed Doctor (₹2) -> Optical Owner (Remaining)',
  status text NOT NULL DEFAULT 'active',
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ===================== INDEXES =====================
CREATE INDEX idx_accounts_mobile ON public.accounts (mobile);
CREATE INDEX idx_accounts_role ON public.accounts (role);
CREATE INDEX idx_accounts_status ON public.accounts (status);
CREATE INDEX idx_activations_customer_id ON public.customer_activations (customer_id);
CREATE INDEX idx_appointments_customer ON public.appointments (customer_id);
CREATE INDEX idx_autopay_customer ON public.customer_autopay_authorizations (customer_id);
CREATE INDEX idx_consent_customer ON public.customer_consent_events (customer_id);
CREATE INDEX idx_marketing_customer ON public.customer_marketing_consents (customer_id);
CREATE INDEX idx_notifications_customer ON public.notifications (customer_id);
CREATE INDEX idx_partner_dist_created ON public.partner_distributions (created_at);
CREATE INDEX idx_payments_customer ON public.payments (customer_id);
CREATE UNIQUE INDEX idx_payments_one_per_customer_month ON public.payments (customer_id, billing_period)
  WHERE status = 'paid' AND (purpose = 'Membership' OR purpose LIKE '%Membership%');
CREATE INDEX idx_prescriptions_customer ON public.prescriptions (customer_id);
CREATE INDEX idx_privacy_req_customer ON public.customer_privacy_requests (customer_id);
CREATE INDEX idx_products_category ON public.products (category);
CREATE INDEX idx_profiles_email ON public.profiles (email);
CREATE INDEX idx_profiles_phone ON public.profiles (phone);
CREATE INDEX idx_purchases_customer ON public.purchases (customer_id);
CREATE INDEX idx_subscriptions_customer ON public.subscriptions (customer_id);
CREATE INDEX idx_visits_customer ON public.visits (customer_id);

-- ===================== ROLE HELPERS =====================
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'master_admin')
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'master_admin'))
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('staff', 'supervisor', 'admin', 'master_admin'))
$$;

CREATE OR REPLACE FUNCTION public.current_customer_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1
$$;

-- ===================== TRIGGERS =====================
CREATE OR REPLACE FUNCTION public.sync_prescriptions_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.od_sph IS NULL AND NEW.right_sph IS NOT NULL THEN NEW.od_sph := NEW.right_sph; ELSIF NEW.od_sph IS NOT NULL THEN NEW.right_sph := NEW.od_sph; END IF;
  IF NEW.od_cyl IS NULL AND NEW.right_cyl IS NOT NULL THEN NEW.od_cyl := NEW.right_cyl; ELSIF NEW.od_cyl IS NOT NULL THEN NEW.right_cyl := NEW.od_cyl; END IF;
  IF NEW.od_axis IS NULL AND NEW.right_axis IS NOT NULL THEN NEW.od_axis := NEW.right_axis; ELSIF NEW.od_axis IS NOT NULL THEN NEW.right_axis := NEW.od_axis; END IF;
  IF NEW.os_sph IS NULL AND NEW.left_sph IS NOT NULL THEN NEW.os_sph := NEW.left_sph; ELSIF NEW.os_sph IS NOT NULL THEN NEW.left_sph := NEW.os_sph; END IF;
  IF NEW.os_cyl IS NULL AND NEW.left_cyl IS NOT NULL THEN NEW.os_cyl := NEW.left_cyl; ELSIF NEW.os_cyl IS NOT NULL THEN NEW.left_cyl := NEW.os_cyl; END IF;
  IF NEW.os_axis IS NULL AND NEW.left_axis IS NOT NULL THEN NEW.os_axis := NEW.left_axis; ELSIF NEW.os_axis IS NOT NULL THEN NEW.left_axis := NEW.os_axis; END IF;
  IF NEW.pd_mm IS NULL AND NEW.pd IS NOT NULL THEN NEW.pd_mm := NEW.pd; ELSIF NEW.pd_mm IS NOT NULL THEN NEW.pd := NEW.pd_mm; END IF;
  IF NEW.near_add IS NULL AND (NEW.right_add IS NOT NULL OR NEW.left_add IS NOT NULL) THEN
    NEW.near_add := coalesce(NEW.right_add, NEW.left_add);
  ELSIF NEW.near_add IS NOT NULL THEN
    NEW.right_add := NEW.near_add; NEW.left_add := NEW.near_add;
  END IF;
  IF NEW.prescribing_optometrist IS NULL AND NEW.optometrist IS NOT NULL THEN NEW.prescribing_optometrist := NEW.optometrist;
  ELSIF NEW.prescribing_optometrist IS NOT NULL THEN NEW.optometrist := NEW.prescribing_optometrist; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_sync_prescriptions BEFORE INSERT OR UPDATE ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.sync_prescriptions_columns();

CREATE OR REPLACE FUNCTION public.sync_visits_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.notes IS NULL AND NEW.summary IS NOT NULL THEN NEW.notes := NEW.summary; ELSIF NEW.notes IS NOT NULL THEN NEW.summary := NEW.notes; END IF;
  IF NEW.staff IS NULL AND NEW.optometrist IS NOT NULL THEN NEW.staff := NEW.optometrist; ELSIF NEW.staff IS NOT NULL THEN NEW.optometrist := NEW.staff; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_sync_visits BEFORE INSERT OR UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.sync_visits_columns();

CREATE OR REPLACE FUNCTION public.check_pricing_modification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (OLD.membership_price IS DISTINCT FROM NEW.membership_price) THEN
    IF coalesce(auth.role(), '') <> 'service_role' AND NOT public.is_master_admin() THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify subscription pricing.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_protect_pricing BEFORE UPDATE ON public.shop_settings
  FOR EACH ROW EXECUTE FUNCTION public.check_pricing_modification();

CREATE OR REPLACE FUNCTION public.guard_profile_privileged_columns()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
    RAISE EXCEPTION 'Unauthorized: profile role and account link can only be changed by the shop.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_guard_profile BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileged_columns();

-- ===================== GRANTS =====================
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles, public.accounts, public.membership_plans, public.subscriptions, public.payments,
  public.visits, public.prescriptions, public.appointments, public.products, public.purchases,
  public.services, public.offers, public.videos, public.shop_settings, public.staff, public.notifications,
  public.audit_logs, public.webhook_events, public.pricing_history, public.customer_activations,
  public.legal_documents, public.customer_consent_events, public.customer_marketing_consents,
  public.customer_privacy_requests, public.customer_autopay_authorizations, public.partner_distributions,
  public.partnership_agreement
TO authenticated;
GRANT ALL ON
  public.profiles, public.accounts, public.membership_plans, public.subscriptions, public.payments,
  public.visits, public.prescriptions, public.appointments, public.products, public.purchases,
  public.services, public.offers, public.videos, public.shop_settings, public.staff, public.notifications,
  public.audit_logs, public.webhook_events, public.pricing_history, public.customer_activations,
  public.legal_documents, public.customer_consent_events, public.customer_marketing_consents,
  public.customer_privacy_requests, public.customer_autopay_authorizations, public.partner_distributions,
  public.partnership_agreement
TO service_role;
GRANT SELECT ON public.services, public.offers, public.videos, public.membership_plans, public.products,
  public.shop_settings, public.legal_documents TO anon;

-- ===================== ROW LEVEL SECURITY =====================
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_activations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_consent_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_marketing_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_privacy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_autopay_authorizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_agreement ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

-- Public catalogue
CREATE POLICY "Anyone can view active services" ON public.services FOR SELECT TO anon, authenticated USING (is_active OR public.is_staff());
CREATE POLICY "Admins manage services" ON public.services FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone can view offers" ON public.offers FOR SELECT TO anon, authenticated USING (is_active OR public.is_staff());
CREATE POLICY "Admins manage offers" ON public.offers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone can view videos" ON public.videos FOR SELECT TO anon, authenticated USING (is_active OR public.is_staff());
CREATE POLICY "Admins manage videos" ON public.videos FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone can view membership plans" ON public.membership_plans FOR SELECT TO anon, authenticated USING (is_active OR public.is_staff());
CREATE POLICY "Master admin manages membership plans" ON public.membership_plans FOR ALL TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());
CREATE POLICY "Anyone can view active products" ON public.products FOR SELECT TO anon, authenticated USING (is_active OR public.is_staff());
CREATE POLICY "Admins manage products" ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone can view shop settings" ON public.shop_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage shop settings" ON public.shop_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone can view published legal documents" ON public.legal_documents FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());
CREATE POLICY "Master admin manages legal documents" ON public.legal_documents FOR ALL TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());

-- Profiles
CREATE POLICY "Own or staff read profile" ON public.profiles FOR SELECT TO authenticated USING (auth_user_id = auth.uid() OR public.is_staff());
CREATE POLICY "Customers update own profile, admins update all" ON public.profiles FOR UPDATE TO authenticated USING (auth_user_id = auth.uid() OR public.is_admin()) WITH CHECK (auth_user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admins create profiles" ON public.profiles FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete profiles" ON public.profiles FOR DELETE TO authenticated USING (public.is_admin());

-- Accounts (PINs live in Cloud auth, never here)
CREATE POLICY "Users view own account, admins view all" ON public.accounts FOR SELECT TO authenticated USING (auth_user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Master admin updates accounts" ON public.accounts FOR UPDATE TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());
CREATE POLICY "Admins update customer accounts" ON public.accounts FOR UPDATE TO authenticated USING (public.is_admin() AND role = 'customer') WITH CHECK (public.is_admin() AND role = 'customer');
CREATE POLICY "Master admin deletes accounts" ON public.accounts FOR DELETE TO authenticated USING (public.is_master_admin());

-- Staff directory
CREATE POLICY "Staff view staff directory" ON public.staff FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Admins manage staff directory" ON public.staff FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Audit log
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Staff append audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.is_staff());

-- Finance
CREATE POLICY "Admins read pricing history" ON public.pricing_history FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Master admin reads partner distributions" ON public.partner_distributions FOR SELECT TO authenticated USING (public.is_master_admin());
CREATE POLICY "Master admin manages partnership agreement" ON public.partnership_agreement FOR ALL TO authenticated USING (public.is_master_admin()) WITH CHECK (public.is_master_admin());

-- Customer-owned records
CREATE POLICY "Own or staff read appointments" ON public.appointments FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage appointments" ON public.appointments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Customers book own appointments" ON public.appointments FOR INSERT TO authenticated WITH CHECK (customer_id = public.current_customer_id());
CREATE POLICY "Customers update own appointments" ON public.appointments FOR UPDATE TO authenticated USING (customer_id = public.current_customer_id()) WITH CHECK (customer_id = public.current_customer_id());
CREATE POLICY "Own or staff read activations" ON public.customer_activations FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage activations" ON public.customer_activations FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read autopay" ON public.customer_autopay_authorizations FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage autopay" ON public.customer_autopay_authorizations FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read consent events" ON public.customer_consent_events FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage consent events" ON public.customer_consent_events FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read marketing consents" ON public.customer_marketing_consents FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage marketing consents" ON public.customer_marketing_consents FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Customers update own marketing consents" ON public.customer_marketing_consents FOR UPDATE TO authenticated USING (customer_id = public.current_customer_id()) WITH CHECK (customer_id = public.current_customer_id());
CREATE POLICY "Own or staff read privacy requests" ON public.customer_privacy_requests FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage privacy requests" ON public.customer_privacy_requests FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read notifications" ON public.notifications FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage notifications" ON public.notifications FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Customers mark own notifications read" ON public.notifications FOR UPDATE TO authenticated USING (customer_id = public.current_customer_id()) WITH CHECK (customer_id = public.current_customer_id());
CREATE POLICY "Own or staff read payments" ON public.payments FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage payments" ON public.payments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read prescriptions" ON public.prescriptions FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage prescriptions" ON public.prescriptions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read purchases" ON public.purchases FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage purchases" ON public.purchases FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read subscriptions" ON public.subscriptions FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage subscriptions" ON public.subscriptions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Own or staff read visits" ON public.visits FOR SELECT TO authenticated USING (customer_id = public.current_customer_id() OR public.is_staff());
CREATE POLICY "Admins manage visits" ON public.visits FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===================== REALTIME =====================
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles, public.subscriptions, public.payments, public.visits,
  public.prescriptions, public.appointments, public.offers, public.shop_settings;

-- ===================== STARTER CONTENT =====================
INSERT INTO public.shop_settings (id, shop_name, tagline, address, phone, email, hours, map_query, membership_price, lockout_threshold, lockout_duration_minutes)
VALUES ('98edc4e7-8fae-403e-8daf-376610134553', 'OptiCare', 'Eye checkups & eyewear, done with care.', '12 MG Road, Near City Market, Bengaluru 560001', '+91 98765 43210', 'hello@opticare.example', 'Mon–Sat, 10:00 AM – 8:30 PM · Sun closed', 'MG Road Bengaluru', 20.00, 5, 15);

INSERT INTO public.membership_plans (id, plan_code, name, description, amount_inr, billing_interval, is_active)
VALUES ('c1111111-1111-1111-1111-111111111111', 'opticare_monthly_20', 'OptiCare Care Plus Membership', 'Full eye checkups every 6 months, lens power history in your portal, member-only discounts, and priority appointments.', 20.00, 'monthly', true);

INSERT INTO public.services (id, title, description, category, price, is_active, display_order) VALUES
('a1111111-1111-1111-1111-111111111111', 'Computerised Eye Checkup', 'Quick, comprehensive vision testing with high-precision autorefractor and power recording.', 'Eye Care', 150.00, true, 1),
('a1111111-1111-1111-1111-111111111112', 'Designer Spectacle Frames', 'Curated collection of titanium, acetate, and lightweight metal frames fitted to your facial profile.', 'Eyewear', 799.00, true, 2),
('a1111111-1111-1111-1111-111111111113', 'Blue-Cut & Anti-Glare Lenses', 'High-index optical lenses with blue light filter and hydrophobic anti-reflective coating.', 'Lenses', 950.00, true, 3),
('a1111111-1111-1111-1111-111111111114', 'Progressive & Bifocal Lenses', 'Seamless vision transition for near, intermediate, and distance without visual lines.', 'Lenses', 2400.00, true, 4),
('a1111111-1111-1111-1111-111111111115', 'Contact Lens Fitting & Trials', 'Daily and monthly disposable soft contact lenses with personalized fitting guidance.', 'Contact Lenses', 450.00, true, 5),
('a1111111-1111-1111-1111-111111111116', 'Frame Repairs & Adjustments', 'Complimentary screw tightening, ultrasonic frame cleaning, and silicone nose pad replacements.', 'Support', 0.00, true, 6);

INSERT INTO public.offers (id, title, description, valid_until, is_active, is_members_only, discount_percentage) VALUES
('b1111111-1111-1111-1111-111111111111', 'Buy One Frame, Get Lens 50% Off', 'Purchase any branded spectacle frame and receive 50% discount on premium anti-glare lenses.', '2026-12-31', true, false, 50),
('b1111111-1111-1111-1111-111111111112', 'Member Exclusive: Free Anti-Glare Upgrade', 'Active OptiCare members receive a complimentary anti-glare coating upgrade on all single-vision lenses.', '2026-11-30', true, true, 100),
('b1111111-1111-1111-1111-111111111113', 'Family Eye Health Screening Package', 'Bring up to 3 family members for simultaneous vision testing and prescription check for just ₹250.', '2026-12-15', true, false, 40);

INSERT INTO public.videos (id, title, youtube_url, category, description, display_order, is_active) VALUES
('d1111111-1111-1111-1111-111111111111', 'How to Clean and Care for Your Spectacle Lenses', 'https://www.youtube.com/watch?v=y2qN7617bY4', 'Care Tips', 'Daily maintenance and lens cleaning tips.', 1, true),
('d1111111-1111-1111-1111-111111111112', 'Choosing Frames for Your Face Shape', 'https://www.youtube.com/watch?v=k2dqcCIKQG4', 'Guides', 'Guide to selecting the best spectacles.', 2, true),
('d1111111-1111-1111-1111-111111111113', 'What Happens During an Eye Checkup', 'https://www.youtube.com/watch?v=3AIL5kwnoZo', 'Tutorials', 'Step by step computerized vision test walkthrough.', 3, true);

INSERT INTO public.products (id, name, sku, category, brand, model_number, frame_type, price, stock_quantity, min_stock_alert, is_active, description) VALUES
('e1111111-1111-1111-1111-111111111111', 'OptiCare Titanium Classic Aviator', 'OPT-TIT-001', 'Frames', 'OptiCare Signature', 'OC-701', 'Full Rim', 2499.00, 15, 3, true, 'Ultra-light aerospace-grade titanium frame with flexible spring hinges.'),
('e1111111-1111-1111-1111-111111111112', 'Matte Black Acetate Wayfarer', 'OPT-ACE-002', 'Frames', 'OptiCare Urban', 'OC-405', 'Full Rim', 1499.00, 22, 5, true, 'Handcrafted cellulose acetate frame with sculpted keyhole bridge.'),
('e1111111-1111-1111-1111-111111111113', 'Sleek Half-Rim Business Steel', 'OPT-STL-003', 'Frames', 'OptiCare Executive', 'OC-202', 'Half Rim', 1899.00, 12, 4, true, 'Surgical stainless steel semi-rimless frame with silicone adjustable nose pads.'),
('e1111111-1111-1111-1111-111111111114', 'Blue-Block 1.56 AR Lenses (Pair)', 'LNS-BB-156', 'Lenses', 'OptiView', 'OV-156', NULL, 950.00, 50, 10, true, 'Digital blue light filter with anti-reflective coating.'),
('e1111111-1111-1111-1111-111111111115', 'Anti-Fog Lens Cleaning Spray (50ml)', 'ACC-SPR-001', 'Accessories', 'OptiClean', 'OC-SP50', NULL, 150.00, 40, 8, true, 'Streak-free optical cleaning formula with microfiber cloth included.');

INSERT INTO public.partnership_agreement (id, version, developer_name, developer_share_inr, doctor_name, doctor_share_inr, optical_owner_name, calculation_order, status, effective_date, notes)
VALUES ('4f1b7b48-d016-4ad2-a488-d1c080064d39', '1.0', 'Developer Partner (Technical Infrastructure & Maintenance)', 2.00, 'Doctor Partner (Clinical Optometry & Medical Advisory)', 2.00, 'Optical Shop Owner (Store Management, Facilities & Fulfillments)', 'Gross (₹20) -> Deduct Verified Gateway Fee (Razorpay ~2%) -> Remaining Distributable -> Fixed Developer (₹2) -> Fixed Doctor (₹2) -> Optical Owner (Remaining)', 'active', '2026-11-18', 'Agreed mutual business partnership model. All statutory TDS/GST allocations subject to qualified CA review.');