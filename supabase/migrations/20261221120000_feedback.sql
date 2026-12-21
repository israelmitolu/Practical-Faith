-- Feedback sent from the app. Run once, after the posts migration: moderators read it.
--
--   * Anyone can send it, signed in or not. A reply address is up to them.
--   * Only moderators can read it. Marking it done deletes it, and so does deleting the
--     account it came from.
--   * Ten a day from each account, and two hundred a day in all from people without one,
--     so that a script can't bury what real people send.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  -- Nobody, for people without an account.
  user_id uuid references auth.users on delete cascade,
  message text not null check (char_length(message) between 1 and 2000),
  reply_to text not null default '' check (char_length(reply_to) <= 200),
  -- Which page they were on, and what kind of device, such as 'Android, Chrome'. Enough
  -- to find what went wrong, and nothing that says who they are.
  page text not null default '' check (char_length(page) <= 200),
  device text not null default '' check (char_length(device) <= 100),
  created_at timestamptz not null default now()
);
create index feedback_latest on public.feedback (created_at desc);
create index feedback_by_user on public.feedback (user_id, created_at);

-- Nobody reaches the table itself, only the functions below.
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create function public.send_feedback(
  message text, reply_to text default '', page text default '', device text default ''
) returns void
  language plpgsql security definer set search_path = ''
  as $$
    declare
      me uuid := (select auth.uid());
      words text := btrim(coalesce(message, ''));
      -- How many a day: from one account, or from everyone without one.
      most integer := 10;
    begin
      if words = '' then raise exception 'empty'; end if;
      if me is null then most := 200; end if;
      if (
        select count(*) from public.feedback f
        where f.user_id is not distinct from me and f.created_at > now() - interval '1 day'
      ) >= most then
        raise exception 'too_many';
      end if;
      insert into public.feedback (user_id, message, reply_to, page, device)
        values (
          me, words, btrim(coalesce(reply_to, '')),
          left(coalesce(page, ''), 200), left(coalesce(device, ''), 100)
        );
    end
  $$;

-- The latest, newest first, with the name on the account it came from, if any.
create function public.feedback_list()
  returns table (
    id uuid, message text, reply_to text, page text, device text,
    created_at timestamptz, name text
  )
  language plpgsql stable security definer set search_path = ''
  as $$
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      return query
        select f.id, f.message, f.reply_to, f.page, f.device, f.created_at,
          coalesce(p.name, '')
        from public.feedback f
        left join public.profiles p on p.user_id = f.user_id
        order by f.created_at desc
        limit 100;
    end
  $$;

create function public.feedback_done(item uuid) returns void
  language plpgsql security definer set search_path = ''
  as $$
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      delete from public.feedback f where f.id = item;
    end
  $$;

revoke all on function public.send_feedback(text, text, text, text),
  public.feedback_list(), public.feedback_done(uuid) from public, anon, authenticated;
grant execute on function public.send_feedback(text, text, text, text) to anon, authenticated;
grant execute on function public.feedback_list(), public.feedback_done(uuid) to authenticated;
