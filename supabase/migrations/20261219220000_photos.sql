-- Lets someone use their own photo as their avatar. Run once, after the accounts migration.
--
-- The app makes it small (144 pixels across) and keeps it in the profile itself, so it
-- needs no file storage and goes when the account does. Nothing else that starts with
-- "data:" is let in, because other people's browsers show it.

alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (
  (char_length(avatar) <= 200 and avatar not like 'data:%')
  or (char_length(avatar) <= 20000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$')
);
