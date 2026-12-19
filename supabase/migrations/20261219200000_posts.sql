-- Public posts. Run once, after the accounts migration.
--
-- A post is one of someone's confessions, made public: the words stay in
-- public.confessions, so editing or deleting them there is all it takes. Nobody can
-- reach these tables directly. Everything goes through the functions below, which is
-- where the rules are:
--
--   * Someone's first post waits for a moderator. Once one is approved, the rest go
--     straight up. Moderators can switch that check off.
--   * Three people reporting a post hides it until a moderator has looked.
--   * Five new posts a day.

create type public.post_status as enum ('waiting', 'live', 'hidden', 'removed');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  confession_id text not null,
  status public.post_status not null,
  created_at timestamptz not null default now(),
  -- Reports from before a moderator last looked don't count again.
  reviewed_at timestamptz,
  unique (user_id, confession_id),
  foreign key (user_id, confession_id)
    references public.confessions (user_id, id) on delete cascade
);
create index posts_latest on public.posts (created_at desc, id desc) where status = 'live';

create table public.authors (
  user_id uuid primary key references auth.users on delete cascade,
  trusted boolean not null default false,
  banned boolean not null default false,
  -- Counted here, because a post that's deleted still counts towards the day.
  posts_today integer not null default 0,
  posted_on date not null default current_date
);

create table public.reports (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  reason text not null check (reason in ('spam', 'hurtful', 'other')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.blocks (
  user_id uuid not null references auth.users on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  primary key (user_id, author_id)
);

create table public.moderators (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.community (
  only_row boolean primary key default true check (only_row),
  check_first_posts boolean not null default true
);
insert into public.community default values;

alter table public.posts enable row level security;
alter table public.authors enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.moderators enable row level security;
alter table public.community enable row level security;
revoke all on public.posts, public.authors, public.reports, public.blocks,
  public.moderators, public.community from anon, authenticated;

-- Reading ---------------------------------------------------------------------------

-- The latest posts, newest first. Pass the last one's time and id for the next page.
create function public.feed(before timestamptz default null, before_id uuid default null)
  returns table (
    id uuid, body text, categories text[], created_at timestamptz,
    name text, avatar text, mine boolean
  )
  language sql stable security definer set search_path = ''
  as $$
    select p.id, c.text, c.categories, p.created_at,
      coalesce(f.name, ''), coalesce(f.avatar, ''),
      p.user_id is not distinct from (select auth.uid())
    from public.posts p
    join public.confessions c on c.user_id = p.user_id and c.id = p.confession_id
    left join public.profiles f on f.user_id = p.user_id
    where p.status = 'live'
      and (before is null or (p.created_at, p.id) < (before, before_id))
      and not exists (
        select 1 from public.blocks b
        where b.user_id = (select auth.uid()) and b.author_id = p.user_id)
      and not exists (
        select 1 from public.reports r
        where r.user_id = (select auth.uid()) and r.post_id = p.id)
    order by p.created_at desc, p.id desc
    limit 20
  $$;

-- Which of the caller's confessions are public, and how that's going.
create function public.my_posts()
  returns table (id uuid, confession_id text, status public.post_status)
  language sql stable security definer set search_path = ''
  as $$
    select p.id, p.confession_id, p.status from public.posts p
    where p.user_id = (select auth.uid())
  $$;

-- Posting ---------------------------------------------------------------------------

create function public.publish(confession text) returns public.post_status
  language plpgsql security definer set search_path = ''
  as $$
    declare
      me uuid := (select auth.uid());
      author public.authors;
      result public.post_status;
    begin
      if me is null then raise exception 'signed_out'; end if;
      insert into public.authors (user_id) values (me) on conflict do nothing;
      -- Holds other attempts by the same person until this one is done.
      select * into author from public.authors where user_id = me for update;
      if author.banned then raise exception 'banned'; end if;

      select status into result from public.posts
        where user_id = me and confession_id = confession;
      if found then return result; end if;

      if not exists (
        select 1 from public.confessions
        where user_id = me and id = confession
          and char_length(btrim(text)) between 1 and 5000
      ) then raise exception 'not_found'; end if;
      if not exists (
        select 1 from public.profiles where user_id = me and btrim(name) <> ''
      ) then raise exception 'no_name'; end if;
      if author.posted_on = current_date and author.posts_today >= 5 then
        raise exception 'too_many';
      end if;
      update public.authors set
        posts_today = case when posted_on = current_date then posts_today + 1 else 1 end,
        posted_on = current_date
        where user_id = me;

      insert into public.posts (user_id, confession_id, status)
        select me, confession, case
          when author.trusted or not check_first_posts then 'live' else 'waiting'
        end::public.post_status
        from public.community
        returning status into result;
      return result;
    end
  $$;

-- Takes a post down. The words stay with whoever wrote them. One that was reported is
-- remembered, so that it can't come back by being posted again.
create function public.unpublish(confession text) returns void
  language sql security definer set search_path = ''
  as $$
    update public.posts set status = 'removed'
      where user_id = (select auth.uid()) and confession_id = confession
        and status = 'hidden';
    delete from public.posts
      where user_id = (select auth.uid()) and confession_id = confession
        and status in ('live', 'waiting');
  $$;

-- Deleting reported words doesn't clear someone's name: their next post waits.
create function public.after_hidden_post_deleted() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
    begin
      update public.authors set trusted = false where user_id = old.user_id;
      return null;
    end
  $$;
create trigger hidden_post_deleted after delete on public.posts
  for each row when (old.status = 'hidden')
  execute function public.after_hidden_post_deleted();
revoke all on function public.after_hidden_post_deleted() from public, anon, authenticated;

-- Looking after it ------------------------------------------------------------------

create function public.report_post(post uuid, why text) returns void
  language plpgsql security definer set search_path = ''
  as $$
    declare me uuid := (select auth.uid());
    begin
      if me is null then raise exception 'signed_out'; end if;
      insert into public.reports (post_id, user_id, reason)
        select id, me, why from public.posts
          where id = post and user_id <> me and status = 'live'
        on conflict do nothing;
      update public.posts p set status = 'hidden'
        where p.id = post and p.status = 'live' and (
          select count(*) from public.reports r
          where r.post_id = p.id
            and r.created_at > coalesce(p.reviewed_at, '-infinity')
        ) >= 3;
    end
  $$;

-- By post, so that nobody learns anyone's id.
create function public.block_author(post uuid) returns void
  language sql security definer set search_path = ''
  as $$
    insert into public.blocks (user_id, author_id)
      select (select auth.uid()), user_id from public.posts
        where id = post and user_id <> (select auth.uid())
      on conflict do nothing
  $$;

create function public.unblock_author(post uuid) returns void
  language sql security definer set search_path = ''
  as $$
    delete from public.blocks where user_id = (select auth.uid())
      and author_id = (select user_id from public.posts where id = post)
  $$;

create function public.is_moderator() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (
    select 1 from public.moderators where user_id = (select auth.uid())
  ) $$;

-- What a moderator should look at: first posts, and anything reported.
create function public.review_queue()
  returns table (
    id uuid, body text, categories text[], created_at timestamptz,
    name text, avatar text, status public.post_status, reasons text[]
  )
  language plpgsql stable security definer set search_path = ''
  as $$
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      return query
        select p.id, c.text, c.categories, p.created_at,
          coalesce(f.name, ''), coalesce(f.avatar, ''), p.status, r.reasons
        from public.posts p
        join public.confessions c on c.user_id = p.user_id and c.id = p.confession_id
        left join public.profiles f on f.user_id = p.user_id
        cross join lateral (
          select coalesce(array_agg(x.reason order by x.created_at), '{}') as reasons
          from public.reports x
          where x.post_id = p.id
            and x.created_at > coalesce(p.reviewed_at, '-infinity')
        ) r
        where p.status in ('waiting', 'hidden')
          or (p.status = 'live' and cardinality(r.reasons) > 0)
        order by p.created_at
        limit 100;
    end
  $$;

-- 'approve' puts it up and trusts the person from now on. 'remove' takes it down, and
-- their next one waits again. 'ban' takes down everything of theirs for good.
create function public.review_post(post uuid, decision text) returns void
  language plpgsql security definer set search_path = ''
  as $$
    declare author uuid;
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      select user_id into author from public.posts where id = post;
      if author is null then return; end if;
      if decision = 'approve' then
        update public.posts set status = 'live', reviewed_at = now() where id = post;
        update public.authors set trusted = true where user_id = author;
      elsif decision = 'remove' then
        update public.posts set status = 'removed', reviewed_at = now() where id = post;
        update public.authors set trusted = false where user_id = author;
      elsif decision = 'ban' then
        update public.posts set status = 'removed', reviewed_at = now()
          where user_id = author;
        update public.authors set trusted = false, banned = true where user_id = author;
      else raise exception 'unknown decision';
      end if;
    end
  $$;

create function public.checks_first_posts() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select check_first_posts from public.community $$;

create function public.set_check_first_posts(checked boolean) returns void
  language plpgsql security definer set search_path = ''
  as $$
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      -- Supabase refuses an update without a where when it comes from the app.
      update public.community set check_first_posts = checked where only_row;
    end
  $$;

-- Reading is for everyone. The rest needs an account.
revoke all on function public.feed(timestamptz, uuid), public.my_posts(),
  public.publish(text), public.unpublish(text), public.report_post(uuid, text),
  public.block_author(uuid), public.unblock_author(uuid), public.is_moderator(),
  public.review_queue(), public.review_post(uuid, text), public.checks_first_posts(),
  public.set_check_first_posts(boolean) from public, anon, authenticated;
grant execute on function public.feed(timestamptz, uuid) to anon, authenticated;
grant execute on function public.my_posts(), public.publish(text),
  public.unpublish(text), public.report_post(uuid, text), public.block_author(uuid),
  public.unblock_author(uuid), public.is_moderator(), public.review_queue(),
  public.review_post(uuid, text), public.checks_first_posts(), public.set_check_first_posts(boolean) to authenticated;
