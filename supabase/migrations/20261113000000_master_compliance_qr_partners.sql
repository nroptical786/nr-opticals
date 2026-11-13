-- ==============================================================================
-- OptiCare — Master Implementation Migration
-- Part 2: Complete Demo Cleanup (Remove test accounts, profiles, subscriptions)
-- Part 3: Role Standardization (strictly 'customer', 'admin', 'master_admin')
-- Part 5: QR Customer Onboarding (customer_activations)
-- Part 8: Partnership Revenue Distribution (partner_distributions, partnership_agreement)
-- Part 9-12: Legal Compliance & DPDP Act 2023 System (legal_documents, customer_consent_events,
--            customer_marketing_consents, customer_privacy_requests, customer_autopay_authorizations)
-- ==============================================================================

-- 1. CLEANUP ALL DEMO/TEST CUSTOMER DATA
DELETE FROM public.payments WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.subscriptions WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.prescriptions WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.visits WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.purchases WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.appointments WHERE customer_id IN (SELECT id FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com');
DELETE FROM public.profiles WHERE email ILIKE '%demo%' OR email ILIKE '%priya%' OR name ILIKE '%priya%' OR email = 'IBRAHIM@gmail.com';
DELETE FROM public.accounts WHERE id = 'cust_priya';

-- 2. ENFORCE THREE EXACT ROLES: 'customer', 'admin', 'master_admin'
ALTER TABLE public.accounts DROP CONSTRAINT IF EXISTS accounts_role_check;
ALTER TABLE public.accounts ADD CONSTRAINT accounts_role_check CHECK (role IN ('customer', 'admin', 'master_admin'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('customer', 'admin', 'master_admin'));

-- 3. QR ACTIVATION TOKENS TABLE
CREATE TABLE IF NOT EXISTS public.customer_activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    raw_token_display TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'activated', 'expired', 'revoked')),
    expires_at TIMESTAMPTZ NOT NULL,
    activated_at TIMESTAMPTZ,
    device_info TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activations_token_hash ON public.customer_activations(token_hash);
CREATE INDEX IF NOT EXISTS idx_activations_customer_id ON public.customer_activations(customer_id);

-- 4. LEGAL DOCUMENTS TABLE (Immutable published versions)
CREATE TABLE IF NOT EXISTS public.legal_documents (
    id TEXT PRIMARY KEY,
    document_type TEXT NOT NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    version TEXT NOT NULL DEFAULT '1.0',
    content TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by TEXT NOT NULL DEFAULT 'master_admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. CUSTOMER CONSENT EVENTS AUDIT TABLE (Append-Only)
CREATE TABLE IF NOT EXISTS public.customer_consent_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    document_id TEXT NOT NULL REFERENCES public.legal_documents(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    document_version TEXT NOT NULL,
    document_content_hash TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('accepted', 'acknowledged', 'withdrawn')),
    consent_status TEXT NOT NULL DEFAULT 'active' CHECK (consent_status IN ('active', 'withdrawn')),
    server_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    acceptance_source TEXT NOT NULL DEFAULT 'qr_activation',
    session_reference TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_consent_customer ON public.customer_consent_events(customer_id);

-- 6. CUSTOMER MARKETING CONSENTS TABLE (Independent WhatsApp, SMS, Email toggles)
CREATE TABLE IF NOT EXISTS public.customer_marketing_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email')),
    is_consented BOOLEAN NOT NULL DEFAULT false,
    consent_source TEXT NOT NULL DEFAULT 'qr_onboarding',
    consented_at TIMESTAMPTZ,
    withdrawn_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_customer_channel UNIQUE(customer_id, channel)
);
CREATE INDEX IF NOT EXISTS idx_marketing_customer ON public.customer_marketing_consents(customer_id);

-- 7. CUSTOMER PRIVACY & GRIEVANCE REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.customer_privacy_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    request_type TEXT NOT NULL CHECK (request_type IN ('access', 'correction', 'deletion', 'grievance')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'under_review', 'resolved', 'rejected')),
    description TEXT NOT NULL,
    assigned_admin TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    resolution_details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_privacy_req_customer ON public.customer_privacy_requests(customer_id);

-- 8. CUSTOMER AUTOPAY AUTHORIZATIONS TABLE
CREATE TABLE IF NOT EXISTS public.customer_autopay_authorizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    razorpay_subscription_id TEXT NOT NULL,
    razorpay_mandate_id TEXT,
    status TEXT NOT NULL DEFAULT 'authorized' CHECK (status IN ('authorized', 'active', 'cancelled', 'failed')),
    authorized_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ,
    last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_autopay_customer ON public.customer_autopay_authorizations(customer_id);

-- 9. PARTNERSHIP REVENUE DISTRIBUTION TABLE
-- Calculation Order: ₹20 Gross -> Deduct Gateway/Taxes -> Remaining Distributable -> Fixed Developer ₹2 -> Fixed Doctor ₹2 -> Optical Owner (Remaining)
CREATE TABLE IF NOT EXISTS public.partner_distributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
    gross_amount NUMERIC(10,2) NOT NULL DEFAULT 20.00,
    gateway_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    tax_deductions NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    net_distributable NUMERIC(10,2) NOT NULL,
    developer_share NUMERIC(10,2) NOT NULL DEFAULT 2.00,
    doctor_share NUMERIC(10,2) NOT NULL DEFAULT 2.00,
    optical_owner_share NUMERIC(10,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'allocated' CHECK (status IN ('allocated', 'adjusted', 'reversed', 'paid_out')),
    payout_reference TEXT,
    settled_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_dist_created ON public.partner_distributions(created_at);

-- 10. PARTNERSHIP AGREEMENT METADATA TABLE
CREATE TABLE IF NOT EXISTS public.partnership_agreement (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version TEXT NOT NULL DEFAULT '1.0',
    developer_name TEXT NOT NULL DEFAULT 'Developer Partner',
    developer_share_inr NUMERIC(10,2) NOT NULL DEFAULT 2.00,
    doctor_name TEXT NOT NULL DEFAULT 'Doctor Partner',
    doctor_share_inr NUMERIC(10,2) NOT NULL DEFAULT 2.00,
    optical_owner_name TEXT NOT NULL DEFAULT 'Optical Shop Owner',
    calculation_order TEXT NOT NULL DEFAULT 'Gross (₹20) -> Deduct Gateway/Taxes -> Remaining Distributable -> Fixed Developer (₹2) -> Fixed Doctor (₹2) -> Optical Owner (Remaining)',
    status TEXT NOT NULL DEFAULT 'active',
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed Initial Active Agreement record if not exists
INSERT INTO public.partnership_agreement (version, developer_name, developer_share_inr, doctor_name, doctor_share_inr, optical_owner_name, calculation_order, status, effective_date, notes)
VALUES (
    '1.0',
    'Developer Partner (Technical Infrastructure & Maintenance)',
    2.00,
    'Doctor Partner (Clinical Optometry & Medical Advisory)',
    2.00,
    'Optical Shop Owner (Store Management, Facilities & Fulfillments)',
    'Gross (₹20) -> Deduct Verified Gateway Fee (Razorpay ~2%) -> Remaining Distributable -> Fixed Developer (₹2) -> Fixed Doctor (₹2) -> Optical Owner (Remaining)',
    'active',
    CURRENT_DATE,
    'Agreed mutual business partnership model. All statutory TDS/GST allocations subject to qualified CA review.'
) ON CONFLICT DO NOTHING;

-- 11. ROW LEVEL SECURITY (RLS) FOR ALL NEW TABLES
ALTER TABLE public.customer_activations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_consent_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_marketing_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_privacy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_autopay_authorizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_agreement ENABLE ROW LEVEL SECURITY;

-- Policies for customer_activations
DROP POLICY IF EXISTS activations_admin_all ON public.customer_activations;
CREATE POLICY activations_admin_all ON public.customer_activations
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role IN ('admin', 'master_admin'))
        OR current_user IN ('postgres', 'service_role')
    );

-- Policies for legal_documents (Public read, Master Admin manage)
DROP POLICY IF EXISTS legal_docs_public_read ON public.legal_documents;
CREATE POLICY legal_docs_public_read ON public.legal_documents
    FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS legal_docs_master_all ON public.legal_documents;
CREATE POLICY legal_docs_master_all ON public.legal_documents
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role = 'master_admin')
        OR current_user IN ('postgres', 'service_role')
    );

-- Policies for customer_consent_events (Customer can read own, Append-only INSERT, Admins can read)
DROP POLICY IF EXISTS consent_customer_read ON public.customer_consent_events;
CREATE POLICY consent_customer_read ON public.customer_consent_events
    FOR SELECT USING (
        customer_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role IN ('admin', 'master_admin'))
        OR current_user IN ('postgres', 'service_role')
    );

DROP POLICY IF EXISTS consent_customer_insert ON public.customer_consent_events;
CREATE POLICY consent_customer_insert ON public.customer_consent_events
    FOR INSERT WITH CHECK (
        customer_id = auth.uid()
        OR current_user IN ('postgres', 'service_role')
    );

-- Prevent UPDATE & DELETE on consent events (Append-only audit guarantee)
REVOKE UPDATE, DELETE ON public.customer_consent_events FROM authenticated, anon, public;

-- Policies for customer_marketing_consents
DROP POLICY IF EXISTS marketing_customer_manage ON public.customer_marketing_consents;
CREATE POLICY marketing_customer_manage ON public.customer_marketing_consents
    FOR ALL USING (
        customer_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role IN ('admin', 'master_admin'))
        OR current_user IN ('postgres', 'service_role')
    );

-- Policies for customer_privacy_requests
DROP POLICY IF EXISTS privacy_req_customer_manage ON public.customer_privacy_requests;
CREATE POLICY privacy_req_customer_manage ON public.customer_privacy_requests
    FOR ALL USING (
        customer_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role IN ('admin', 'master_admin'))
        OR current_user IN ('postgres', 'service_role')
    );

-- Policies for customer_autopay_authorizations
DROP POLICY IF EXISTS autopay_customer_read ON public.customer_autopay_authorizations;
CREATE POLICY autopay_customer_read ON public.customer_autopay_authorizations
    FOR SELECT USING (
        customer_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role IN ('admin', 'master_admin'))
        OR current_user IN ('postgres', 'service_role')
    );

DROP POLICY IF EXISTS autopay_admin_manage ON public.customer_autopay_authorizations;
CREATE POLICY autopay_admin_manage ON public.customer_autopay_authorizations
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role = 'master_admin')
        OR current_user IN ('postgres', 'service_role')
    );

-- Policies for partner_distributions & partnership_agreement (STRICTLY MASTER ADMIN & SERVICE ROLE)
DROP POLICY IF EXISTS partner_dist_master_only ON public.partner_distributions;
CREATE POLICY partner_dist_master_only ON public.partner_distributions
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role = 'master_admin')
        OR current_user IN ('postgres', 'service_role')
    );

DROP POLICY IF EXISTS partner_agreement_master_only ON public.partnership_agreement;
CREATE POLICY partner_agreement_master_only ON public.partnership_agreement
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.accounts WHERE id = auth.uid()::text AND role = 'master_admin')
        OR current_user IN ('postgres', 'service_role')
    );

