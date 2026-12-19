-- What a signed-in person saves. Run once, in the Supabase SQL editor or with the CLI.
-- Row level security means each person can only ever reach their own rows.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 200),
  avatar text not null default '' check (char_length(avatar) <= 200)
);

create table public.confessions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Made on the device, so a confession can be written offline.
  id text not null check (char_length(id) <= 64),
  text text not null check (char_length(text) <= 20000),
  categories text[] not null default '{}' check (cardinality(categories) <= 20),
  created_at timestamptz,
  primary key (user_id, id)
);

create table public.confessed_days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  primary key (user_id, day)
);

alter table public.profiles enable row level security;
alter table public.confessions enable row level security;
alter table public.confessed_days enable row level security;

create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own confessions" on public.confessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own days" on public.confessed_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.confessions, public.confessed_days
  from anon, authenticated;
grant select, insert, update, delete
  on public.profiles, public.confessions, public.confessed_days to authenticated;

-- Lets someone delete their own account. Their rows go with it.
create function public.delete_account() returns void
  language sql security definer set search_path = ''
  as $$ delete from auth.users where id = (select auth.uid()) $$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
