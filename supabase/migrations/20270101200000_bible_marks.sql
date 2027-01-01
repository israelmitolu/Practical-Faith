-- What someone highlights and notes in their Bible. Run once.
-- Row level security means each person can only ever reach their own rows.

create table public.bible_marks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- The verses it's on, such as 'john-15:5' or 'john-15:5-7'.
  id text not null check (char_length(id) <= 64 and id ~ '^[a-z0-9-]+:[0-9]+(-[0-9]+)?$'),
  colour text not null default '' check (colour ~ '^[a-z]{0,20}$'),
  note text not null default '' check (char_length(note) <= 50000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.bible_marks enable row level security;

create policy "Own marks" on public.bible_marks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.bible_marks from anon, authenticated;
grant select, insert, update, delete on public.bible_marks to authenticated;
