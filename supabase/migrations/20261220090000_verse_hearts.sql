-- Hearts on the confessions and verses that come with the app. Run once, after the accounts
-- migration.
--
--   * Anyone with an account can heart one, once. What someone has hearted is also their
--     saved list.
--   * Everyone can see how many each has. Nobody is told who they were.

create table public.verse_hearts (
  user_id uuid not null references auth.users on delete cascade,
  -- As in the app, such as 'john-14-27'. The app ignores any that it doesn't have.
  verse_id text not null check (verse_id ~ '^[a-z0-9-]{1,40}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, verse_id)
);
create index verse_hearts_by_verse on public.verse_hearts (verse_id);

-- Nobody reaches the table itself, only the two functions below.
alter table public.verse_hearts enable row level security;
revoke all on public.verse_hearts from anon, authenticated;

-- How many each has, and which are the caller's, latest first. One value and not rows,
-- because the API only sends the first thousand rows.
create function public.verse_hearts() returns jsonb
  language sql stable security definer set search_path = ''
  as $$
    select jsonb_build_object(
      'counts', (
        select coalesce(jsonb_object_agg(x.verse_id, x.hearts), '{}')
        from (
          select h.verse_id, count(*)::integer as hearts
          from public.verse_hearts h group by h.verse_id
        ) x),
      'mine', (
        select coalesce(jsonb_agg(h.verse_id order by h.created_at desc, h.verse_id), '[]')
        from public.verse_hearts h where h.user_id = (select auth.uid()))
    )
  $$;

-- Gives a heart or takes it back, and says how many there are now. Doing either twice
-- changes nothing.
create function public.heart_verse(verse text, hearted boolean) returns integer
  language plpgsql security definer set search_path = ''
  as $$
    declare me uuid := (select auth.uid());
    begin
      if me is null then raise exception 'signed_out'; end if;
      if hearted then
        -- More than the app has. Only a script would get here.
        if (select count(*) from public.verse_hearts h where h.user_id = me) >= 2000 then
          raise exception 'too_many';
        end if;
        insert into public.verse_hearts (user_id, verse_id) values (me, verse)
          on conflict do nothing;
      else
        delete from public.verse_hearts h where h.user_id = me and h.verse_id = verse;
      end if;
      return (select count(*)::integer from public.verse_hearts h where h.verse_id = verse);
    end
  $$;

revoke all on function public.verse_hearts(), public.heart_verse(text, boolean)
  from public, anon, authenticated;
grant execute on function public.verse_hearts() to anon, authenticated;
grant execute on function public.heart_verse(text, boolean) to authenticated;
