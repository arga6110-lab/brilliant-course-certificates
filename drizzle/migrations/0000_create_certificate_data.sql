create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Emails that become admin automatically when they register.
create table public.admin_emails (
  email text primary key
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.grant_admin_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_admin_on_signup() from public, anon, authenticated;

create trigger on_auth_user_created_grant_admin
  after insert on auth.users
  for each row execute function public.grant_admin_on_signup();

create table public.classes (
  name text primary key check (char_length(name) between 1 and 60),
  sort_order integer not null default 0
);
grant select on public.classes to anon, authenticated;
grant all on public.classes to service_role;
alter table public.classes enable row level security;
create policy "Anyone can read classes" on public.classes
  for select to anon, authenticated using (true);

insert into public.classes (name, sort_order) values
  ('Kelas A', 1), ('Kelas B', 2), ('Kelas C', 3);

create table public.certificate_entries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  receipt_number text not null check (char_length(receipt_number) between 1 and 50),
  birth_place text not null check (char_length(birth_place) between 1 and 80),
  birth_date date not null,
  class_name text not null references public.classes(name) on update cascade,
  entry_period text not null check (entry_period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  listening numeric(5,2) check (listening between 0 and 100),
  speaking numeric(5,2) check (speaking between 0 and 100),
  reading numeric(5,2) check (reading between 0 and 100),
  writing numeric(5,2) check (writing between 0 and 100),
  final_score numeric(5,2) check (final_score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index certificate_entries_class_created_idx
  on public.certificate_entries (class_name, created_at);

grant insert on public.certificate_entries to anon;
grant select, insert, update, delete on public.certificate_entries to authenticated;
grant all on public.certificate_entries to service_role;
alter table public.certificate_entries enable row level security;

create policy "Members can submit entries without scores" on public.certificate_entries
  for insert to anon
  with check (
    listening is null and speaking is null and reading is null
    and writing is null and final_score is null
  );
create policy "Signed-in users can submit entries without scores" on public.certificate_entries
  for insert to authenticated
  with check (
    (listening is null and speaking is null and reading is null
     and writing is null and final_score is null)
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Admins can read entries" on public.certificate_entries
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update entries" on public.certificate_entries
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete entries" on public.certificate_entries
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger certificate_entries_set_updated_at
  before update on public.certificate_entries
  for each row execute function public.set_updated_at();