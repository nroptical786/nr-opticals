-- 1. The older "nr" app's signup step must not run for OptiCare shop accounts.
--    It inserted an empty mobile number, which clashes with an existing empty one and blocked every new login.
CREATE OR REPLACE FUNCTION public.handle_new_nr_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  -- OptiCare PIN accounts are created by the shop server with app_metadata.account_id; they are not nr customers.
  if coalesce(new.raw_app_meta_data, '{}'::jsonb) ? 'account_id' then
    return new;
  end if;
  insert into public.nr_profiles (id, full_name, mobile_number, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), 'Customer'),
    coalesce(new.raw_user_meta_data->>'mobile_number', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

-- 2. Link each shop account to its sign-in; temporary PIN hashes are cleared after first sign-in.
ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.accounts ALTER COLUMN pin_hash DROP NOT NULL;
ALTER TABLE public.accounts ALTER COLUMN salt DROP NOT NULL;

-- 3. Separate roles table (server-managed).
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('customer', 'staff', 'supervisor', 'admin', 'master_admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;

-- 4. Keep the roles table in step with accounts.role.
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
  WHERE user_id = NEW.auth_user_id AND role::text <> NEW.role::text;
  IF NEW.role::text IN ('customer', 'staff', 'supervisor', 'admin', 'master_admin') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.auth_user_id, NEW.role::text::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_account_role() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_sync_account_role ON public.accounts;
CREATE TRIGGER trg_sync_account_role AFTER INSERT OR UPDATE OF role, auth_user_id ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.sync_account_role();