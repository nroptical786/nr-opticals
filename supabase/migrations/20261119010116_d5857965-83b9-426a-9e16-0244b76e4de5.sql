CREATE OR REPLACE FUNCTION public.handle_new_nr_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  -- OptiCare PIN accounts are created by the shop server with a private @accounts.opticare.app address;
  -- they are not nr customers and must not get an nr profile.
  if coalesce(new.raw_app_meta_data, '{}'::jsonb) ? 'account_id'
     or lower(coalesce(new.email, '')) like '%@accounts.opticare.app' then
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