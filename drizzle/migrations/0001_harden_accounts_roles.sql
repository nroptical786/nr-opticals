-- Disabled accounts lose access immediately (not just at next sign-in)
CREATE OR REPLACE FUNCTION public.account_is_disabled(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.accounts WHERE auth_user_id = _user_id AND status = 'disabled')
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
     AND NOT public.account_is_disabled(_user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'master_admin')
     AND NOT public.account_is_disabled(auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'master_admin'))
     AND NOT public.account_is_disabled(auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('staff', 'supervisor', 'admin', 'master_admin'))
     AND NOT public.account_is_disabled(auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.current_customer_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.profiles
  WHERE auth_user_id = auth.uid() AND NOT public.account_is_disabled(auth.uid())
  LIMIT 1
$$;

-- Browser sessions may only edit an account's name/mobile; everything security-related is server-only
CREATE OR REPLACE FUNCTION public.guard_account_privileged_columns()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id
     OR NEW.pin_hash IS DISTINCT FROM OLD.pin_hash
     OR NEW.salt IS DISTINCT FROM OLD.salt
     OR NEW.failed_attempts IS DISTINCT FROM OLD.failed_attempts
     OR NEW.locked_until IS DISTINCT FROM OLD.locked_until
     OR NEW.must_change_pin IS DISTINCT FROM OLD.must_change_pin
     OR NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Account role, status and sign-in details can only be changed through the shop server.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_account ON public.accounts;
CREATE TRIGGER trg_guard_account BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_account_privileged_columns();

-- The last active Master Admin can never be demoted, disabled or deleted
CREATE OR REPLACE FUNCTION public.protect_last_master_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  remaining integer;
BEGIN
  IF OLD.role <> 'master_admin' OR OLD.status = 'disabled' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.role = 'master_admin' AND NEW.status <> 'disabled' THEN
    RETURN NEW;
  END IF;
  SELECT count(*) INTO remaining FROM public.accounts
  WHERE role = 'master_admin' AND status <> 'disabled' AND id <> OLD.id;
  IF remaining = 0 THEN
    RAISE EXCEPTION 'Cannot remove, demote or disable the last active Master Admin account.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_last_master_admin ON public.accounts;
CREATE TRIGGER trg_protect_last_master_admin BEFORE UPDATE OR DELETE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.protect_last_master_admin();

-- Keep the permission table in step with accounts.role (single source of truth)
CREATE OR REPLACE FUNCTION public.sync_account_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.auth_user_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.auth_user_id IS NOT NULL AND OLD.auth_user_id <> NEW.auth_user_id THEN
    DELETE FROM public.user_roles WHERE user_id = OLD.auth_user_id;
  END IF;
  DELETE FROM public.user_roles
  WHERE user_id = NEW.auth_user_id
    AND role IN ('customer', 'admin', 'master_admin')
    AND role::text <> NEW.role::text;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.auth_user_id, NEW.role::text::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sync_account_role ON public.accounts;
CREATE TRIGGER trg_sync_account_role AFTER INSERT OR UPDATE OF role, auth_user_id ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.sync_account_role();

REVOKE EXECUTE ON FUNCTION public.account_is_disabled(uuid) FROM anon;
