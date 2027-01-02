# Development

## Setup

You need Node.js 22.13 or newer and pnpm. `corepack enable` sets up the right version.

```bash
git clone https://github.com/israelmitolu/Practical-Faith.git
cd Practical-Faith
pnpm install
pnpm dev
```

The app runs at `http://localhost:8080`. You don't need any environment variables.

To work on accounts, use your own free Supabase project: follow [ACCOUNTS.md](ACCOUNTS.md),
then put its address and publishable key in `.env.local`:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=sb_publishable_...
VITE_YOUVERSION_KEY=... # Optional, for versions such as the NIV. It ends up in the browser
```

## Scripts

| Command              | What it does                             |
| -------------------- | ---------------------------------------- |
| `pnpm dev`        | Start the development server             |
| `pnpm build`      | Type check, then build for production    |
| `pnpm preview`    | Serve the production build locally       |
| `pnpm typecheck`  | Type check only                          |
| `pnpm lint`       | Lint, with warnings treated as errors    |
| `pnpm test`           | Run the tests once                       |
| `pnpm verses bsb.txt` | Write the verses in the app from `scripts/verses.txt` |
| `pnpm bible bsb.txt` | Write the whole Bible to `public/bsb/`, a file for each book |
| `pnpm bible:study …` | Write the paragraphs, footnotes, cross-references and dictionary to `public/study/`. The top of the script lists what to download |
| `pnpm test:watch` | Run the tests on every change            |

## Workflow

1. Branch from `master`.
2. Keep each pull request to one concern.
3. Run `pnpm lint`, `pnpm test` and `pnpm build` before pushing. CI runs the same.

## Adding a confession

Add an entry to `confessions` in `src/lib/data.ts` with a unique `id`, the scripture
it comes from, a category and the moods it speaks to. The tests check that every mood
and category still has something to show.

## Adding a version of the Bible

One that YouVersion lends, such as the NIV, is a line in `LICENSED` in `src/lib/versions.ts`.
One that comes with the app must be in the public domain:

1. Download its verse-per-line text and USFM from [eBible.org](https://ebible.org), then run
   `pnpm bible:version`. The top of `scripts/build-version.mjs` shows how.
2. Add its USFM to `scripts/build-study.mjs`, so that it's set in paragraphs.
3. Add it to `src/lib/versions.ts`, and its folder to the `bible` cache in `vite.config.ts`.

## Adding a verse

Nobody types scripture by hand. `scripts/verses.txt` lists references and moods, and a
script copies the words from the [Berean Standard Bible](https://berean.bible), which is
public domain.

1. Add a line under its category in `scripts/verses.txt`. The top of the file explains the
   format.
2. Download the text and write the file the app reads:

   ```bash
   curl -L https://bereanbible.com/bsb.txt -o bsb.txt
   pnpm verses bsb.txt
   ```

3. Read what it wrote in `src/lib/verses.json`. Does it make sense without the verses around
   it? Who was it said to?

The script stops if a passage is missing, listed twice or too long. Don't commit `bsb.txt`.

Hearts are kept by a verse's `id`, which comes from its reference. Changing a reference in the
list, such as `Psalm 23:1` to `Psalm 23:1-3`, starts it again from none.
