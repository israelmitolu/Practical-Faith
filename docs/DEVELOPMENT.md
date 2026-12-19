# Development

## Setup

You need Node.js 22.13 or newer and pnpm. `corepack enable` sets up the right version.

```bash
git clone https://github.com/israelmitolu/Practical-Faith.git
cd Practical-Faith
pnpm install
pnpm dev
```

The app runs at `http://localhost:8080`. There are no environment variables to set.

## Scripts

| Command              | What it does                             |
| -------------------- | ---------------------------------------- |
| `pnpm dev`        | Start the development server             |
| `pnpm build`      | Type check, then build for production    |
| `pnpm preview`    | Serve the production build locally       |
| `pnpm typecheck`  | Type check only                          |
| `pnpm lint`       | Lint, with warnings treated as errors    |
| `pnpm test`           | Run the tests once                       |
| `ppnpm test:watch` | Run the tests on every change            |

## Workflow

1. Branch from `master`.
2. Keep each pull request to one concern.
3. Run `pnpm lint`, `pnpm test` and `pnpm build` before pushing. CI runs the same.

## Adding a confession

Add an entry to `confessions` in `src/lib/data.ts` with a unique `id`, the scripture
it comes from, a category and the moods it speaks to. The tests check that every mood
and category still has something to show.
