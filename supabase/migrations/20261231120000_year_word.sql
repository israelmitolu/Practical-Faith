-- The confession or verse someone has chosen to hold on to for the year. Run once, after the
-- accounts migration. Until it's run, people's words stay on their device.

-- The year and the confession's id, such as '2027 psalm-65-11'. Only its owner can read it,
-- like the rest of the row.
alter table public.profiles add column word text not null default ''
  check (word ~ '^([0-9]{4} .{1,64})?$');
