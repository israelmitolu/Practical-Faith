import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";

/* The rules for public posts, tried out by a few people on a real Postgres. */

const person = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const [ADA, TOBI, MOD, ...OTHERS] = [1, 2, 3, 4, 5, 6].map(person);
const folder = path.join(import.meta.dirname, "migrations");
let db: PGlite;

type Row = Record<string, unknown>;

const as = (user: string | null, sql: string) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('test.user', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<Row>(sql)).rows;
  });

const write = (user: string, id: string, text = `Words ${id}`) =>
  as(user, `insert into confessions (id, text) values ('${id}', '${text}')`);
const publish = async (user: string, id: string) => {
  await write(user, id);
  return (await as(user, `select publish('${id}') as status`))[0].status;
};
const feed = async (user: string | null = null) =>
  (await as(user, "select body from feed()")).map((row) => row.body);
const idOf = async (body: string) =>
  (
    await db.query<{ id: string }>(
      "select p.id from posts p join confessions c on c.id = p.confession_id and c.user_id = p.user_id where c.text = $1",
      [body]
    )
  ).rows[0].id;
const review = async (body: string, decision: string, user = MOD) =>
  as(user, `select review_post('${await idOf(body)}', '${decision}')`);
const report = async (user: string, body: string) =>
  as(user, `select report_post('${await idOf(body)}', 'spam')`);

const empty = new PGlite();
const ready = (async () => {
  await empty.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  for (const file of readdirSync(folder).sort()) {
    await empty.exec(readFileSync(path.join(folder, file), "utf8"));
  }
  for (const user of [ADA, TOBI, MOD, ...OTHERS]) {
    await empty.exec(`
      insert into auth.users values ('${user}');
      insert into profiles (user_id, name) values ('${user}', 'Person ${user.slice(-1)}');
    `);
  }
  await empty.exec(`insert into moderators values ('${MOD}')`);
})();

beforeEach(async () => {
  await ready;
  db = (await empty.clone()) as PGlite;
}, 30_000);

describe("posting", () => {
  it("holds a first post until it's approved, then lets the rest straight through", async () => {
    expect(await publish(ADA, "1")).toBe("waiting");
    expect(await feed()).toEqual([]);
    await review("Words 1", "approve");
    expect(await feed()).toEqual(["Words 1"]);
    expect(await publish(ADA, "2")).toBe("live");
    expect(await feed()).toEqual(["Words 2", "Words 1"]);
    expect(await publish(TOBI, "3")).toBe("waiting");
  });

  it("lets everyone straight through once a moderator says so", async () => {
    await expect(as(ADA, "select set_check_first_posts(false)")).rejects.toThrow("not_allowed");
    await as(MOD, "select set_check_first_posts(false)");
    expect(await publish(ADA, "1")).toBe("live");
  });

  it("needs an account, a name, and words of your own", async () => {
    await expect(as(null, "select publish('1')")).rejects.toThrow(/permission/);
    await write(TOBI, "1");
    await expect(as(ADA, "select publish('1')")).rejects.toThrow("not_found");
    await as(TOBI, "update profiles set name = ' '");
    await expect(as(TOBI, "select publish('1')")).rejects.toThrow("no_name");
  });

  it("stops at five a day, even if some are deleted", async () => {
    for (const id of "12345") await publish(ADA, id);
    await as(ADA, "delete from confessions where id in ('1', '2')");
    await expect(publish(ADA, "6")).rejects.toThrow("too_many");
    await db.exec("update authors set posted_on = current_date - 1");
    expect((await as(ADA, "select publish('6') as s"))[0].s).toBe("waiting");
  });

  it("follows the words: edits show, and deleting them takes the post along", async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
    await as(ADA, "update confessions set text = 'Better' where id = '1'");
    expect(await feed()).toEqual(["Better"]);
    await as(ADA, "delete from confessions where id = '1'");
    expect(await feed()).toEqual([]);
  });

  it("can be made private again, by its author only", async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
    await as(TOBI, "select unpublish('1')");
    expect(await feed()).toHaveLength(1);
    await as(ADA, "select unpublish('1')");
    expect(await feed()).toEqual([]);
    expect(await as(ADA, "select text from confessions")).toHaveLength(1);
  });
});

it("never updates or deletes without saying which rows, which Supabase refuses", () => {
  for (const file of readdirSync(folder)) {
    const sql = readFileSync(path.join(folder, file), "utf8").replace(/--.*/g, "");
    const changes = sql.match(/\b(update public|delete from)\b[^;]*/g) ?? [];
    expect(changes.filter((change) => !/\bwhere\b/.test(change))).toEqual([]);
  }
});

describe("the feed", () => {
  it("never gives away who someone is", async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
    const [post] = await as(null, "select * from feed()");
    expect(Object.keys(post).sort()).toEqual(
      ["avatar", "body", "categories", "created_at", "hearted", "hearts", "id", "mine", "name"]
    );
    expect(JSON.stringify(post)).not.toContain(ADA);
    expect(post.mine).toBe(false);
    expect((await as(ADA, "select mine from feed()"))[0].mine).toBe(true);
  });

  it("comes in pages, without gaps or repeats", async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await db.exec(`
      insert into confessions (user_id, id, text)
        select '${ADA}', 'p' || n, 'p' || n from generate_series(1, 45) n;
      insert into posts (user_id, confession_id, status)
        select '${ADA}', 'p' || n, 'live' from generate_series(1, 45) n;
    `);
    const seen: unknown[] = [];
    let page = await as(null, "select id, created_at::text from feed()");
    while (page.length) {
      seen.push(...page.map((row) => row.id));
      const last = page[page.length - 1];
      page = await as(
        null,
        `select id, created_at::text from feed('${last.created_at}', '${last.id}')`
      );
    }
    expect(seen).toHaveLength(45);
    expect(new Set(seen).size).toBe(45);
  });
});

describe("categories", () => {
  const count = async (user: string | null) =>
    Object.fromEntries(
      (await as(user, "select * from post_counts()")).map((r) => [r.category, [r.posts, r.mine]])
    );

  beforeEach(async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
    await publish(TOBI, "2");
    await publish(TOBI, "3");
    await db.exec(`
      update confessions set categories = '{Healing,peace}' where id = '1';
      update confessions set categories = '{healing}' where id = '2';
    `);
  });

  it("narrow the feed, however they were written", async () => {
    const within = async (name: string) =>
      (await as(null, `select body from feed(within => '${name}')`)).map((r) => r.body);
    expect(await within("healing")).toEqual(["Words 2", "Words 1"]);
    expect(await within("peace")).toEqual(["Words 1"]);
    expect(await within("faith")).toEqual([]);
  });

  it("are counted the way the caller would see them", async () => {
    expect(await count(null)).toEqual({ healing: [2, 0], peace: [1, 0] });
    expect(await count(ADA)).toEqual({ healing: [2, 1], peace: [1, 1] });
    await as(ADA, `select block_author('${await idOf("Words 2")}')`);
    expect(await count(ADA)).toEqual({ healing: [1, 1], peace: [1, 1] });
    await report(TOBI, "Words 1");
    expect(await count(TOBI)).toEqual({ healing: [1, 1] });
    expect(await count(null)).toEqual({ healing: [2, 0], peace: [1, 0] });
  });
});

describe("hearts", () => {
  const heart = async (user: string | null, body: string, on = true) =>
    (await as(user, `select heart_post('${await idOf(body)}', ${on}) as n`))[0].n;
  const seen = async (user: string | null) =>
    (await as(user, "select hearts, hearted from feed()"))[0];

  beforeEach(async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
  });

  it("count each person once, and can be taken back", async () => {
    expect(await heart(TOBI, "Words 1")).toBe(1);
    expect(await heart(TOBI, "Words 1")).toBe(1);
    expect(await heart(OTHERS[0], "Words 1")).toBe(2);
    expect(await seen(TOBI)).toEqual({ hearts: 2, hearted: true });
    expect(await seen(null)).toEqual({ hearts: 2, hearted: false });
    expect((await as(ADA, "select hearts from my_posts()"))[0].hearts).toBe(2);
    expect(await heart(TOBI, "Words 1", false)).toBe(1);
    expect(await seen(TOBI)).toEqual({ hearts: 1, hearted: false });
  });

  it("need an account, a post that's up, and someone else's words", async () => {
    await expect(heart(null, "Words 1")).rejects.toThrow(/permission/);
    expect(await heart(ADA, "Words 1")).toBe(0);
    await db.exec("update posts set status = 'hidden'");
    expect(await heart(TOBI, "Words 1")).toBe(0);
  });

  it("don't say who gave them", async () => {
    await heart(TOBI, "Words 1");
    await expect(as(ADA, "select * from hearts")).rejects.toThrow(/permission/);
    await expect(as(null, "select * from hearts")).rejects.toThrow(/permission/);
  });
});

describe("sending one back", () => {
  const sendBack = async (body: string, reason: string, user = MOD) =>
    as(user, `select review_post('${await idOf(body)}', 'return', '${reason}')`);
  const mine = async (user: string) =>
    (await as(user, "select status, note, noted_at is not null as noted from my_posts()"))[0];

  it("tells its author why, and nobody else", async () => {
    await publish(ADA, "1");
    await sendBack("Words 1", " Please take out the phone number. ");
    expect(await mine(ADA)).toEqual({
      status: "removed",
      note: "Please take out the phone number.",
      noted: true,
    });
    expect(await as(TOBI, "select * from my_posts()")).toEqual([]);
    expect(await feed()).toEqual([]);
  });

  it("lets them post it again, and a moderator always sees it first", async () => {
    await as(MOD, "select set_check_first_posts(false)");
    await publish(ADA, "1");
    expect(await feed()).toHaveLength(1);
    await sendBack("Words 1", "Shorter?");
    await as(ADA, "update confessions set text = 'Short' where id = '1'");
    expect((await as(ADA, "select publish('1') as s"))[0].s).toBe("waiting");
    expect(await mine(ADA)).toEqual({ status: "waiting", note: "", noted: false });
    expect(await feed()).toEqual([]);
    expect(await as(MOD, "select body, note from review_queue()")).toEqual([
      { body: "Short", note: "Shorter?" },
    ]);
    await review("Short", "approve");
    expect(await feed()).toEqual(["Short"]);
  });

  it("counts towards the five a day", async () => {
    for (const id of "12345") await publish(ADA, id);
    await sendBack("Words 1", "No");
    await expect(as(ADA, "select publish('1')")).rejects.toThrow("too_many");
  });

  it("can be left private, which forgets the note", async () => {
    await publish(ADA, "1");
    await sendBack("Words 1", "No");
    await as(ADA, "select unpublish('1')");
    expect(await mine(ADA)).toBeUndefined();
    expect(await as(ADA, "select text from confessions")).toHaveLength(1);
  });

  it("needs a reason, a moderator, and somebody who isn't banned", async () => {
    await publish(ADA, "1");
    await expect(sendBack("Words 1", " ")).rejects.toThrow("no_reason");
    await expect(sendBack("Words 1", "No", TOBI)).rejects.toThrow("not_allowed");
    await sendBack("Words 1", "No");
    await review("Words 1", "ban");
    expect((await mine(ADA)).note).toBe("");
    await expect(as(ADA, "select publish('1')")).rejects.toThrow("banned");
  });
});

describe("keeping it safe", () => {
  beforeEach(async () => {
    await publish(ADA, "1");
    await review("Words 1", "approve");
  });

  it("hides a post three people report, until a moderator has looked", async () => {
    await report(TOBI, "Words 1");
    await report(TOBI, "Words 1");
    await report(OTHERS[0], "Words 1");
    expect(await feed()).toHaveLength(1);
    expect(await feed(TOBI)).toEqual([]);
    await report(OTHERS[1], "Words 1");
    expect(await feed()).toEqual([]);
    await review("Words 1", "approve");
    expect(await feed()).toHaveLength(1);
    await report(OTHERS[2], "Words 1");
    expect(await feed()).toHaveLength(1);
  });

  it("doesn't let someone bring back a post that was taken down", async () => {
    await review("Words 1", "remove");
    await as(ADA, "select unpublish('1')");
    expect((await as(ADA, "select publish('1') as s"))[0].s).toBe("removed");
    expect(await publish(ADA, "2")).toBe("waiting");
  });

  it("checks the next post of someone who deletes a reported one", async () => {
    for (const user of [TOBI, OTHERS[0], OTHERS[1]]) await report(user, "Words 1");
    await as(ADA, "delete from confessions where id = '1'");
    expect(await publish(ADA, "2")).toBe("waiting");
  });

  it("takes down everything from someone who is banned", async () => {
    await publish(ADA, "2");
    await review("Words 2", "ban");
    expect(await feed()).toEqual([]);
    await expect(publish(ADA, "3")).rejects.toThrow("banned");
  });

  it("lets someone stop seeing a person", async () => {
    await as(TOBI, `select block_author('${await idOf("Words 1")}')`);
    expect(await feed(TOBI)).toEqual([]);
    expect(await feed(OTHERS[0])).toHaveLength(1);
    await as(TOBI, `select unblock_author('${await idOf("Words 1")}')`);
    expect(await feed(TOBI)).toHaveLength(1);
  });

  it("only shows the queue to moderators, and only lets them decide", async () => {
    await publish(TOBI, "9");
    await report(TOBI, "Words 1");
    await expect(as(ADA, "select * from review_queue()")).rejects.toThrow("not_allowed");
    await expect(review("Words 9", "approve", TOBI)).rejects.toThrow("not_allowed");
    await expect(as(null, "select * from review_queue()")).rejects.toThrow(/permission/);
    const queue = await as(MOD, "select body, status, reasons from review_queue()");
    expect(queue).toEqual([
      { body: "Words 1", status: "live", reasons: ["spam"] },
      { body: "Words 9", status: "waiting", reasons: [] },
    ]);
  });

  it("keeps every table out of reach", async () => {
    for (const table of ["posts", "authors", "reports", "blocks", "moderators", "community"]) {
      for (const user of [null, ADA, MOD]) {
        await expect(as(user, `select * from ${table}`)).rejects.toThrow(/permission/);
      }
    }
    await expect(as(ADA, `insert into moderators values ('${ADA}')`)).rejects.toThrow(/permission/);
  });

  it("goes when the account does", async () => {
    await as(ADA, "select delete_account()");
    expect(await feed()).toEqual([]);
  });
});
