import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/*
 * Runs the real migrations in a Postgres inside the test, with the few pieces of
 * Supabase they lean on, and tries to reach other people's rows.
 */

const ADA = "00000000-0000-0000-0000-00000000000a";
const TOBI = "00000000-0000-0000-0000-00000000000b";
const folder = path.join(import.meta.dirname, "migrations");
let db: PGlite;

/** Runs a query the way the API would for this person, or for nobody. */
const as = (user: string | null, sql: string) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('test.user', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query(sql)).rows;
  });

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    insert into auth.users values ('${ADA}'), ('${TOBI}');
  `);
  for (const file of readdirSync(folder).sort()) {
    await db.exec(readFileSync(path.join(folder, file), "utf8"));
  }
  await as(ADA, "insert into confessions (id, text) values ('1', 'I am loved')");
  await as(ADA, "insert into confessed_days (day) values ('2026-12-19')");
  await as(ADA, "insert into profiles (name) values ('Ada')");
  await as(ADA, "insert into bible_marks (id, colour) values ('john-15:5', 'yellow')");
}, 30_000);

describe("an avatar", () => {
  const save = (avatar: string) => as(ADA, `update profiles set avatar = '${avatar}'`);

  it("can be a seed or a small photo", async () => {
    await save("2:ab12cd34");
    await save(`data:image/jpeg;base64,${"A".repeat(15_000)}==`);
    expect(await as(ADA, "select left(avatar, 5) as a from profiles")).toEqual([{ a: "data:" }]);
  });

  it("can't be anything else", async () => {
    for (const bad of [
      "x".repeat(201),
      `data:image/jpeg;base64,${"A".repeat(20_000)}`,
      "data:image/svg+xml;base64,PHN2Zz4=",
      'data:image/jpeg;base64,AA" onerror="x',
    ]) {
      await expect(save(bad)).rejects.toThrow(/profiles_avatar_check/);
    }
  });
});

describe("a word for the year", () => {
  const save = (word: string) => as(ADA, `update profiles set word = '${word}'`);

  it("is a year, what was chosen and a theme, or nothing", async () => {
    await save("2027 0b6f3c1e-6c0a-4f0e-9d53-0d8f4f1f2a11");
    await save("");
    await save("2027 psalm-65-11");
    await save(`2027 ${[ADA, TOBI, ADA].join(",")} The Becoming`);
    await save("2027 - Ọdún ayọ̀ 🎉");
    await save(`2027 ${"x".repeat(200)} ${"y".repeat(60)}`);
    const long = `2027 - ${"y".repeat(61)}`;
    for (const bad of ["psalm-65-11", "2027 ", `2027 ${"x".repeat(201)}`, long]) {
      await expect(save(bad)).rejects.toThrow(/profiles_word_check/);
    }
  });

  it("can be saved before a name is, without losing either", async () => {
    const [{ id }] = (await db.query("select gen_random_uuid() as id")).rows as { id: string }[];
    await db.exec(`insert into auth.users values ('${id}')`);
    const upsert = (column: string, value: string) =>
      as(id, `insert into profiles (user_id, ${column}) values ('${id}', '${value}')
        on conflict (user_id) do update set ${column} = excluded.${column}`);
    await upsert("word", "2027 joshua-1-9");
    await upsert("name", "Grace");
    expect(await as(id, "select name, word from profiles")).toEqual([
      { name: "Grace", word: "2027 joshua-1-9" },
    ]);
    await db.exec(`delete from auth.users where id = '${id}'`);
  });
});

describe.each(["confessions", "confessed_days", "profiles", "bible_marks"])("%s", (table) => {
  it("shows people only their own rows", async () => {
    expect(await as(ADA, `select * from ${table}`)).toHaveLength(1);
    expect(await as(TOBI, `select * from ${table}`)).toHaveLength(0);
  });

  it("is closed to people who haven't signed in", async () => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission/);
  });

  it("can't be deleted from by someone else", async () => {
    await as(TOBI, `delete from ${table}`);
    expect(await as(ADA, `select * from ${table}`)).toHaveLength(1);
  });

});

it("protects every table in the schema", async () => {
  const open = await db.query(
    "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity"
  );
  expect(open.rows).toEqual([]);
});

describe("a mark in the Bible", () => {
  const save = (id: string, colour: string, note = "") =>
    as(
      TOBI,
      `insert into bible_marks (id, colour, note) values ('${id}', '${colour}', '${note}')
       on conflict (user_id, id) do update set colour = excluded.colour, note = excluded.note`
    );

  it("is a colour, a note or both, on a verse or a few", async () => {
    await save("john-15:5", "pink");
    await save("john-15:5", "", "Remain");
    await save("1-corinthians-13:4-7", "", "Love");
    expect(await as(TOBI, "select id, colour, note from bible_marks order by id")).toEqual([
      { id: "1-corinthians-13:4-7", colour: "", note: "Love" },
      { id: "john-15:5", colour: "", note: "Remain" },
    ]);
    await as(TOBI, "delete from bible_marks");
  });

  it("can't be on anything else", async () => {
    await expect(save("john 15", "pink")).rejects.toThrow(/bible_marks_id_check/);
    await expect(save("john-15:5", "red;x")).rejects.toThrow(/bible_marks_colour_check/);
  });
});

describe("writing", () => {
  it("can't put a row in someone else's name, or hand one over", async () => {
    await expect(
      as(TOBI, `insert into confessions (user_id, id, text) values ('${ADA}', '9', 'x')`)
    ).rejects.toThrow(/row-level security/);
    await expect(
      as(ADA, `update confessions set user_id = '${TOBI}'`)
    ).rejects.toThrow(/row-level security/);
  });

  it("lets two people use the same id", async () => {
    await as(TOBI, "insert into confessions (id, text) values ('1', 'Mine')");
    expect(await as(ADA, "select text from confessions")).toEqual([
      { text: "I am loved" },
    ]);
  });
});

describe("deleting an account", () => {
  it("is refused when signed out", async () => {
    await expect(as(null, "select delete_account()")).rejects.toThrow(/permission/);
  });

  it("removes that person and everything they saved, and nobody else", async () => {
    await as(TOBI, "select delete_account()");
    expect((await db.query("select id from auth.users")).rows).toEqual([{ id: ADA }]);
    expect((await db.query("select user_id from confessions")).rows).toEqual([
      { user_id: ADA },
    ]);
  });
});

describe("hearts on verses", () => {
  // The others may have deleted their accounts by now.
  const GRACE = "00000000-0000-0000-0000-00000000000c";
  const FEMI = "00000000-0000-0000-0000-00000000000d";
  beforeAll(async () => {
    await db.exec(`insert into auth.users values ('${GRACE}'), ('${FEMI}')`);
  });

  const hearts = async (user: string | null) =>
    ((await as(user, "select verse_hearts() as v")) as { v: unknown }[])[0].v;
  const heart = async (user: string | null, verse: string, on = true) =>
    ((await as(user, `select heart_verse('${verse}', ${on}) as n`)) as { n: number }[])[0].n;

  it("count each person once, and keep their list", async () => {
    expect(await hearts(null)).toEqual({ counts: {}, mine: [] });
    expect(await heart(GRACE, "john-14-27")).toBe(1);
    expect(await heart(GRACE, "john-14-27")).toBe(1);
    expect(await heart(FEMI, "john-14-27")).toBe(2);
    expect(await heart(GRACE, "psalm-23-4")).toBe(1);
    const counts = { "john-14-27": 2, "psalm-23-4": 1 };
    expect(await hearts(GRACE)).toEqual({ counts, mine: ["psalm-23-4", "john-14-27"] });
    expect(await hearts(null)).toEqual({ counts, mine: [] });
    expect(await heart(GRACE, "john-14-27", false)).toBe(1);
    expect(await hearts(GRACE)).toMatchObject({ mine: ["psalm-23-4"] });
  });

  it("need an account, and something that looks like a verse", async () => {
    await expect(heart(null, "john-14-27")).rejects.toThrow(/permission/);
    await expect(heart(GRACE, "<b>")).rejects.toThrow(/check/);
    await expect(heart(GRACE, "a".repeat(41))).rejects.toThrow(/check/);
  });

  it("don't say who gave them", async () => {
    for (const user of [GRACE, null]) {
      await expect(as(user, "select * from verse_hearts")).rejects.toThrow(/permission/);
    }
  });
});

describe("feedback", () => {
  const KEMI = "00000000-0000-0000-0000-00000000000e";
  const MOD = "00000000-0000-0000-0000-00000000000f";
  beforeAll(async () => {
    await db.exec(`
      insert into auth.users values ('${KEMI}'), ('${MOD}');
      insert into moderators values ('${MOD}');
    `);
    await as(KEMI, "insert into profiles (name) values ('Kemi')");
  });

  const send = (user: string | null, message: string, more = "") =>
    as(user, `select send_feedback('${message}'${more})`);
  const list = async () =>
    (await as(MOD, "select * from feedback_list()")) as {
      id: string;
      message: string;
      reply_to: string;
      page: string;
      device: string;
      name: string;
    }[];

  it("can be sent by anyone, and read only by a moderator", async () => {
    await send(null, "  The garden is small on my phone  ", ", 'a@b.co', '/', 'Android, Chrome'");
    await send(KEMI, "Please add a verse on patience");
    expect(await list()).toMatchObject([
      { message: "Please add a verse on patience", reply_to: "", name: "Kemi" },
      {
        message: "The garden is small on my phone",
        reply_to: "a@b.co",
        page: "/",
        device: "Android, Chrome",
        name: "",
      },
    ]);
    await expect(as(KEMI, "select * from feedback_list()")).rejects.toThrow(/not_allowed/);
    await expect(as(null, "select * from feedback_list()")).rejects.toThrow(/permission/);
    for (const user of [KEMI, MOD, null]) {
      await expect(as(user, "select * from feedback")).rejects.toThrow(/permission/);
    }
  });

  it("needs something said, and not too much", async () => {
    await expect(send(KEMI, "   ")).rejects.toThrow(/empty/);
    await expect(send(KEMI, "x".repeat(2001))).rejects.toThrow(/check/);
    await expect(send(KEMI, "Hi", `, '${"x".repeat(201)}'`)).rejects.toThrow(/check/);
  });

  it("allows ten a day from each account", async () => {
    for (let i = 0; i < 9; i++) await send(KEMI, `Note ${i}`);
    await expect(send(KEMI, "One too many")).rejects.toThrow(/too_many/);
    // Others aren't held back by it.
    await send(null, "Still fine");
  });

  it("goes when a moderator marks it done, and only then", async () => {
    const [latest] = await list();
    await as(KEMI, `select feedback_done('${latest.id}')`).catch(() => {});
    expect((await list())[0].id).toBe(latest.id);
    await as(MOD, `select feedback_done('${latest.id}')`);
    expect((await list()).map(({ id }) => id)).not.toContain(latest.id);
  });

  it("goes with the account that sent it", async () => {
    await as(KEMI, "select delete_account()");
    expect((await list()).every(({ name }) => name !== "Kemi")).toBe(true);
    // What was sent without an account stays.
    expect((await list()).map(({ message }) => message)).toContain(
      "The garden is small on my phone"
    );
  });
});
