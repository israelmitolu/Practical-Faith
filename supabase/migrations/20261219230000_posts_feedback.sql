-- Hearts, notes about posts that came back, and a feed for each category. Run once, after
-- the posts migration. Earlier versions of the app keep working with it.
--
--   * A moderator can send a post back with a note. Its author sees the note under their
--     words, can change them and post again, and it always waits for a moderator.
--   * The feed can be narrowed to a category, and each category's posts counted.
--   * Anyone with an account can heart a post by someone else, once. Only the number is
--     ever given out, not who they were.

alter table public.posts
  add column note text not null default '' check (char_length(note) <= 500),
  add column noted_at timestamptz,
  -- Sent back, and not posted again yet.
  add column returned boolean not null default false;

create table public.hearts (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index hearts_by_user on public.hearts (user_id);
alter table public.hearts enable row level security;
revoke all on public.hearts from anon, authenticated;

-- These return something new or take something new, so they're made afresh.
drop function public.feed(timestamptz, uuid);
drop function public.my_posts();
drop function public.review_queue();
drop function public.review_post(uuid, text);

-- Reading ---------------------------------------------------------------------------

-- The latest posts, newest first. Pass the last one's time and id for the next page, and
-- a category to see only what's filed under it.
create function public.feed(
    before timestamptz default null, before_id uuid default null, within text default null
  )
  returns table (
    id uuid, body text, categories text[], created_at timestamptz,
    name text, avatar text, mine boolean, hearts integer, hearted boolean
  )
  language sql stable security definer set search_path = ''
  as $$
    select p.id, c.text, c.categories, p.created_at,
      coalesce(f.name, ''), coalesce(f.avatar, ''),
      p.user_id is not distinct from (select auth.uid()),
      (select count(*)::integer from public.hearts h where h.post_id = p.id),
      exists (
        select 1 from public.hearts h
        where h.post_id = p.id and h.user_id = (select auth.uid()))
    from public.posts p
    join public.confessions c on c.user_id = p.user_id and c.id = p.confession_id
    left join public.profiles f on f.user_id = p.user_id
    where p.status = 'live'
      and (before is null or (p.created_at, p.id) < (before, before_id))
      -- The first version of the app saved "Healing" where this one saves "healing".
      and (within is null or lower(within) in (select lower(x) from unnest(c.categories) x))
      and not exists (
        select 1 from public.blocks b
        where b.user_id = (select auth.uid()) and b.author_id = p.user_id)
      and not exists (
        select 1 from public.reports r
        where r.user_id = (select auth.uid()) and r.post_id = p.id)
    order by p.created_at desc, p.id desc
    limit 20
  $$;

-- How many posts the caller would find in each category, and how many of those are
-- their own.
create function public.post_counts()
  returns table (category text, posts integer, mine integer)
  language sql stable security definer set search_path = ''
  as $$
    select x.category, count(*)::integer,
      (count(*) filter (where p.user_id = (select auth.uid())))::integer
    from public.posts p
    join public.confessions c on c.user_id = p.user_id and c.id = p.confession_id
    cross join lateral (select distinct lower(y) as category from unnest(c.categories) y) x
    where p.status = 'live'
      and not exists (
        select 1 from public.blocks b
        where b.user_id = (select auth.uid()) and b.author_id = p.user_id)
      and not exists (
        select 1 from public.reports r
        where r.user_id = (select auth.uid()) and r.post_id = p.id)
    group by x.category
  $$;

-- Which of the caller's confessions are public, how that's going, and what a moderator
-- said about one that came back.
create function public.my_posts()
  returns table (
    id uuid, confession_id text, status public.post_status, note text, noted_at timestamptz,
    hearts integer
  )
  language sql stable security definer set search_path = ''
  as $$
    select p.id, p.confession_id, p.status,
      case when p.returned then p.note else '' end,
      case when p.returned then p.noted_at end,
      (select count(*)::integer from public.hearts h where h.post_id = p.id)
    from public.posts p
    where p.user_id = (select auth.uid())
  $$;

-- Hearts ----------------------------------------------------------------------------

-- Gives a heart or takes it back, and says how many the post has now. Doing either twice
-- changes nothing.
create function public.heart_post(post uuid, hearted boolean) returns integer
  language plpgsql security definer set search_path = ''
  as $$
    declare me uuid := (select auth.uid());
    begin
      if me is null then raise exception 'signed_out'; end if;
      if hearted then
        insert into public.hearts (post_id, user_id)
          select p.id, me from public.posts p
          where p.id = post and p.status = 'live' and p.user_id <> me
          on conflict do nothing;
      else
        delete from public.hearts h where h.post_id = post and h.user_id = me;
      end if;
      return (select count(*)::integer from public.hearts h where h.post_id = post);
    end
  $$;

-- Posting ---------------------------------------------------------------------------

create or replace function public.publish(confession text) returns public.post_status
  language plpgsql security definer set search_path = ''
  as $$
    declare
      me uuid := (select auth.uid());
      author public.authors;
      result public.post_status;
      came_back boolean;
    begin
      if me is null then raise exception 'signed_out'; end if;
      insert into public.authors (user_id) values (me) on conflict do nothing;
      -- Holds other attempts by the same person until this one is done.
      select * into author from public.authors where user_id = me for update;
      if author.banned then raise exception 'banned'; end if;

      select status, returned into result, came_back from public.posts
        where user_id = me and confession_id = confession;
      if found and not came_back then return result; end if;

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

      -- Whoever sent it back wants to see it again, whatever else is switched off. The
      -- note stays, to remind them what they asked for.
      if came_back then
        update public.posts
          set status = 'waiting', returned = false, created_at = now()
          where user_id = me and confession_id = confession;
        return 'waiting';
      end if;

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
create or replace function public.unpublish(confession text) returns void
  language sql security definer set search_path = ''
  as $$
    update public.posts set status = 'removed'
      where user_id = (select auth.uid()) and confession_id = confession
        and status = 'hidden';
    delete from public.posts
      where user_id = (select auth.uid()) and confession_id = confession
        and (status in ('live', 'waiting') or returned);
  $$;

-- Looking after it ------------------------------------------------------------------

-- What a moderator should look at: first posts, anything reported, and what came back
-- changed, with the note that was sent.
create function public.review_queue()
  returns table (
    id uuid, body text, categories text[], created_at timestamptz,
    name text, avatar text, status public.post_status, reasons text[], note text
  )
  language plpgsql stable security definer set search_path = ''
  as $$
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      return query
        select p.id, c.text, c.categories, p.created_at,
          coalesce(f.name, ''), coalesce(f.avatar, ''), p.status, r.reasons, p.note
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

-- 'approve' puts it up and trusts the person from now on. 'return' takes it down and tells
-- them why, so that they can change it and post again. 'remove' takes it down for good.
-- After either, their next one waits. 'ban' takes down everything of theirs for good.
create function public.review_post(post uuid, decision text, reason text default '')
  returns void
  language plpgsql security definer set search_path = ''
  as $$
    declare author uuid;
    begin
      if not public.is_moderator() then raise exception 'not_allowed'; end if;
      select user_id into author from public.posts where id = post;
      if author is null then return; end if;
      if decision = 'approve' then
        update public.posts
          set status = 'live', reviewed_at = now(), returned = false, note = ''
          where id = post;
        update public.authors set trusted = true where user_id = author;
      elsif decision = 'return' then
        if btrim(reason) = '' then raise exception 'no_reason'; end if;
        update public.posts
          set status = 'removed', reviewed_at = now(), returned = true,
            note = btrim(reason), noted_at = now()
          where id = post;
        update public.authors set trusted = false where user_id = author;
      elsif decision = 'remove' then
        update public.posts
          set status = 'removed', reviewed_at = now(), returned = false
          where id = post;
        update public.authors set trusted = false where user_id = author;
      elsif decision = 'ban' then
        update public.posts
          set status = 'removed', reviewed_at = now(), returned = false
          where user_id = author;
        update public.authors set trusted = false, banned = true where user_id = author;
      else raise exception 'unknown decision';
      end if;
    end
  $$;

revoke all on function public.feed(timestamptz, uuid, text), public.post_counts(),
  public.my_posts(), public.review_queue(), public.review_post(uuid, text, text),
  public.heart_post(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.feed(timestamptz, uuid, text), public.post_counts()
  to anon, authenticated;
grant execute on function public.my_posts(), public.review_queue(),
  public.review_post(uuid, text, text), public.heart_post(uuid, boolean) to authenticated;
