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
      ["avatar", "body", "categories", "created_at", "id", "mine", "name"]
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
