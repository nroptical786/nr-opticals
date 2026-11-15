-- ==============================================================================
-- OPTICARE SCHEMA REPAIR, COMPATIBILITY ALIASES & REALTIME PUBLICATION MIGRATION
-- Resolves all field mismatches across Payments, Visits, Prescriptions, and Webhooks.
-- Enables Supabase Realtime publication on all primary business tables.
-- Ibrahim Labs for OptiCare
-- ==============================================================================

-- 1. PAYMENTS TABLE SCHEMA REPAIR
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_date DATE DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

UPDATE public.payments
SET payment_date = created_at::date
WHERE payment_date IS NULL;

-- 2. WEBHOOK_EVENTS SCHEMA REPAIR
ALTER TABLE public.webhook_events
  ADD COLUMN IF NOT EXISTS processed BOOLEAN DEFAULT true;

-- 3. VISITS TABLE BIDIRECTIONAL ALIASES & TRIGGER
ALTER TABLE public.visits
  ADD COLUMN IF NOT EXISTS summary TEXT,
  ADD COLUMN IF NOT EXISTS optometrist TEXT;

CREATE OR REPLACE FUNCTION sync_visits_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.notes IS NULL AND NEW.summary IS NOT NULL THEN
    NEW.notes := NEW.summary;
  ELSIF NEW.notes IS NOT NULL THEN
    NEW.summary := NEW.notes;
  END IF;

  IF NEW.staff IS NULL AND NEW.optometrist IS NOT NULL THEN
    NEW.staff := NEW.optometrist;
  ELSIF NEW.staff IS NOT NULL THEN
    NEW.optometrist := NEW.staff;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_visits ON public.visits;
CREATE TRIGGER trg_sync_visits
BEFORE INSERT OR UPDATE ON public.visits
FOR EACH ROW EXECUTE FUNCTION sync_visits_columns();

UPDATE public.visits
SET summary = notes, optometrist = staff
WHERE summary IS NULL;

-- 4. PRESCRIPTIONS TABLE BIDIRECTIONAL ALIASES & TRIGGER
ALTER TABLE public.prescriptions
  ADD COLUMN IF NOT EXISTS right_sph NUMERIC,
  ADD COLUMN IF NOT EXISTS right_cyl NUMERIC,
  ADD COLUMN IF NOT EXISTS right_axis INTEGER,
  ADD COLUMN IF NOT EXISTS right_add NUMERIC,
  ADD COLUMN IF NOT EXISTS left_sph NUMERIC,
  ADD COLUMN IF NOT EXISTS left_cyl NUMERIC,
  ADD COLUMN IF NOT EXISTS left_axis INTEGER,
  ADD COLUMN IF NOT EXISTS left_add NUMERIC,
  ADD COLUMN IF NOT EXISTS pd NUMERIC,
  ADD COLUMN IF NOT EXISTS optometrist TEXT;

CREATE OR REPLACE FUNCTION sync_prescriptions_columns()
RETURNS TRIGGER AS $$
BEGIN
  -- Right eye (OD)
  IF NEW.od_sph IS NULL AND NEW.right_sph IS NOT NULL THEN
    NEW.od_sph := NEW.right_sph;
  ELSIF NEW.od_sph IS NOT NULL THEN
    NEW.right_sph := NEW.od_sph;
  END IF;

  IF NEW.od_cyl IS NULL AND NEW.right_cyl IS NOT NULL THEN
    NEW.od_cyl := NEW.right_cyl;
  ELSIF NEW.od_cyl IS NOT NULL THEN
    NEW.right_cyl := NEW.od_cyl;
  END IF;

  IF NEW.od_axis IS NULL AND NEW.right_axis IS NOT NULL THEN
    NEW.od_axis := NEW.right_axis;
  ELSIF NEW.od_axis IS NOT NULL THEN
    NEW.right_axis := NEW.od_axis;
  END IF;

  -- Left eye (OS)
  IF NEW.os_sph IS NULL AND NEW.left_sph IS NOT NULL THEN
    NEW.os_sph := NEW.left_sph;
  ELSIF NEW.os_sph IS NOT NULL THEN
    NEW.left_sph := NEW.os_sph;
  END IF;

  IF NEW.os_cyl IS NULL AND NEW.left_cyl IS NOT NULL THEN
    NEW.os_cyl := NEW.left_cyl;
  ELSIF NEW.os_cyl IS NOT NULL THEN
    NEW.left_cyl := NEW.os_cyl;
  END IF;

  IF NEW.os_axis IS NULL AND NEW.left_axis IS NOT NULL THEN
    NEW.os_axis := NEW.left_axis;
  ELSIF NEW.os_axis IS NOT NULL THEN
    NEW.left_axis := NEW.os_axis;
  END IF;

  -- PD
  IF NEW.pd_mm IS NULL AND NEW.pd IS NOT NULL THEN
    NEW.pd_mm := NEW.pd;
  ELSIF NEW.pd_mm IS NOT NULL THEN
    NEW.pd := NEW.pd_mm;
  END IF;

  -- Near ADD
  IF NEW.near_add IS NULL AND (NEW.right_add IS NOT NULL OR NEW.left_add IS NOT NULL) THEN
    NEW.near_add := coalesce(NEW.right_add, NEW.left_add);
  ELSIF NEW.near_add IS NOT NULL THEN
    NEW.right_add := NEW.near_add;
    NEW.left_add := NEW.near_add;
  END IF;

  -- Optometrist
  IF NEW.prescribing_optometrist IS NULL AND NEW.optometrist IS NOT NULL THEN
    NEW.prescribing_optometrist := NEW.optometrist;
  ELSIF NEW.prescribing_optometrist IS NOT NULL THEN
    NEW.optometrist := NEW.prescribing_optometrist;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_prescriptions ON public.prescriptions;
CREATE TRIGGER trg_sync_prescriptions
BEFORE INSERT OR UPDATE ON public.prescriptions
FOR EACH ROW EXECUTE FUNCTION sync_prescriptions_columns();

UPDATE public.prescriptions
SET right_sph = od_sph,
    right_cyl = od_cyl,
    right_axis = od_axis,
    left_sph = os_sph,
    left_cyl = os_cyl,
    left_axis = os_axis,
    pd = pd_mm,
    right_add = near_add,
    left_add = near_add,
    optometrist = prescribing_optometrist
WHERE right_sph IS NULL;

-- 5. ENABLE SUPABASE REALTIME REPLICATION ON CORE TABLES
DO $$
DECLARE
  tbl text;
  tbls text[] := ARRAY[
    'profiles', 'subscriptions', 'payments', 'appointments', 
    'visits', 'prescriptions', 'shop_settings', 'offers'
  ];
BEGIN
  FOREACH tbl IN ARRAY tbls LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' AND tablename = tbl
    ) THEN
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not add table % to supabase_realtime publication: %', tbl, SQLERRM;
      END;
    END IF;
  END LOOP;
END $$;
