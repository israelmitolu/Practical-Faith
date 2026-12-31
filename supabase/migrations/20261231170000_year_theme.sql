-- Lets a word for the year have a theme. Run once, after the year_word migration. No data
-- changes.

-- The year, the id of the scripture under it or '-' for none, and the theme if there is one,
-- such as '2027 isaiah-43-1-2 The Becoming'.
alter table public.profiles drop constraint profiles_word_check;
alter table public.profiles add constraint profiles_word_check
  check (word ~ '^([0-9]{4} \S{1,64}( .{1,60})?)?$');
