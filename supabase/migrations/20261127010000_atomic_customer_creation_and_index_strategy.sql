-- ============================================================================
-- Migration: Atomic Customer Creation Function & Index Strategy
-- Ensures ACID database transactions for customer registration
-- Replaces application-level multi-step inserts with single atomic function
-- Matches composite index idx_accounts_norm_mobile_norm_name
-- ============================================================================

-- 1. Index on profiles.phone for fast candidate matching
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles USING btree (phone);

-- 2. Drop any previous overloads
DROP FUNCTION IF EXISTS public.create_customer_atomic CASCADE;

-- 3. Atomic Customer Creation RPC Function
CREATE OR REPLACE FUNCTION public.create_customer_atomic(
  p_id uuid,
  p_name text,
  p_phone text,
  p_age int DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_city text DEFAULT 'Hyderabad',
  p_notes text DEFAULT NULL,
  p_sub_id uuid DEFAULT NULL,
  p_sub_price numeric DEFAULT 20,
  p_actor_id text DEFAULT 'system',
  p_actor_role text DEFAULT 'admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_norm_phone text;
  v_norm_name text;
  v_existing_id text;
  v_sub_id uuid;
BEGIN
  -- Extract normalized 10-digit mobile and trimmed lowercase name
  v_norm_phone := RIGHT(regexp_replace(p_phone, '\D', '', 'g'), 10);
  v_norm_name := lower(TRIM(p_name));

  IF length(v_norm_phone) < 10 THEN
    RAISE EXCEPTION 'INVALID_PHONE: Valid 10-digit mobile number required' USING ERRCODE = '22023';
  END IF;

  IF length(v_norm_name) < 1 THEN
    RAISE EXCEPTION 'INVALID_NAME: Valid customer name required' USING ERRCODE = '22023';
  END IF;

  -- 1. Index-Matching Pre-Check
  -- Directly uses idx_accounts_norm_mobile_norm_name
  SELECT customer_id INTO v_existing_id
  FROM public.accounts
  WHERE RIGHT(regexp_replace(mobile, '\D', '', 'g'), 10) = v_norm_phone
    AND lower(TRIM(name)) = v_norm_name
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RAISE EXCEPTION 'DUPLICATE_CUSTOMER: A customer with this name and mobile number already exists' USING ERRCODE = '23505';
  END IF;

  -- 2. Atomic Ingestion: Profiles
  INSERT INTO public.profiles (
    id, name, phone, age, address, city, notes, created_at, updated_at
  ) VALUES (
    p_id, p_name, v_norm_phone, p_age, p_address, p_city, p_notes, now(), now()
  );

  -- 3. Atomic Ingestion: Accounts (Protected by unique composite index)
  INSERT INTO public.accounts (
    id, customer_id, mobile, name, role, must_change_pin, failed_attempts, status
  ) VALUES (
    p_id, p_id, v_norm_phone, p_name, 'customer', false, 0, 'active'
  );

  -- 4. Atomic Ingestion: Subscriptions (Pending initial activation)
  v_sub_id := COALESCE(p_sub_id, gen_random_uuid());
  INSERT INTO public.subscriptions (
    id, customer_id, status, started_at, next_billing_at, price_inr, plan_name, created_at, updated_at
  ) VALUES (
    v_sub_id,
    p_id,
    'pending_auth',
    now(),
    now() + interval '30 days',
    p_sub_price,
    'Care Plus Membership',
    now(),
    now()
  );

  -- 5. Atomic Ingestion: Audit Log
  INSERT INTO public.audit_logs (
    actor, actor_role, action, target_customer_id, details, created_at
  ) VALUES (
    p_actor_id,
    p_actor_role,
    'Customer registered: ' || p_name,
    p_id,
    'Registered with mobile ' || v_norm_phone,
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'id', p_id,
    'subscription_id', v_sub_id,
    'created_at', now()
  );
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'DUPLICATE_CUSTOMER: A customer with this name and mobile number already exists' USING ERRCODE = '23505';
END;
$$;
