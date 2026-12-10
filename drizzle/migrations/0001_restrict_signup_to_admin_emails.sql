create or replace function public.grant_admin_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is null
     or not exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    raise exception 'signup_not_allowed: this email has not been given admin access';
  end if;
  insert into public.user_roles (user_id, role) values (new.id, 'admin')
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.grant_admin_on_signup() from public, anon, authenticated;