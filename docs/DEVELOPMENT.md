# Development

## Setup

You need Node.js 22.12 or newer and npm.

```bash
git clone https://github.com/israelmitolu/Practical-Faith.git
cd Practical-Faith
npm install
npm run dev
```

The app runs at `http://localhost:8080`. There are no environment variables to set.

## Scripts

| Command              | What it does                             |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Start the development server             |
| `npm run build`      | Type check, then build for production    |
| `npm run preview`    | Serve the production build locally       |
| `npm run typecheck`  | Type check only                          |
| `npm run lint`       | Lint, with warnings treated as errors    |
| `npm test`           | Run the tests once                       |
| `npm run test:watch` | Run the tests on every change            |

## Workflow

1. Branch from `master`.
2. Keep each pull request to one concern.
3. Run `npm run lint`, `npm test` and `npm run build` before pushing. CI runs the same.

## Adding a confession

Add an entry to `confessions` in `src/lib/data.ts` with a unique `id`, the scripture
it comes from, a category and the moods it speaks to. The tests check that every mood
and category still has something to show.
