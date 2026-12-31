-- Lets a word for the year have more than one scripture. Run once, after the year_word
-- migration. It includes what year_theme does, so it doesn't matter whether that has been run.
-- No data changes.

-- The year, the ids of the scriptures under it with commas between or '-' for none, and the
-- theme if there is one, such as '2027 isaiah-43-1-2,joshua-1-9 The Becoming'.
alter table public.profiles drop constraint if exists profiles_word_check;
alter table public.profiles add constraint profiles_word_check
  check (word ~ '^([0-9]{4} \S{1,200}( .{1,60})?)?$');
