# Architecture

Practical Faith is a client-side React app. There is no backend yet: everything a
person saves stays in their browser's `localStorage`.

## Stack

- React 18 and TypeScript (strict)
- Vite
- Tailwind CSS, with a few shadcn/ui components
- Framer Motion for animation
- React Router
- Vitest

## Structure

```
src/
├── components/      # App components
│   └── ui/          # shadcn/ui primitives, only the ones in use
├── lib/
│   ├── data.ts      # Built-in confessions, moods and categories
│   ├── types.ts     # Domain types
│   └── utils.ts     # Class names and localStorage helpers
├── pages/           # One component per route
├── App.tsx          # Routes and app-wide providers
└── main.tsx         # Entry point
```

## Data

There are two kinds of confession, and `isBuiltIn()` tells them apart:

- **Built-in** confessions ship in `src/lib/data.ts` and always cite scripture.
- **User** confessions are written by the person using the app and stored on their device.

| `localStorage` key | Contents                          |
| ------------------ | --------------------------------- |
| `userName`         | Name used in the greeting         |
| `user_avatar_seed` | Seed the avatar is generated from |
| `confessions`      | JSON array of user confessions    |

People already have data under these keys. Changing a key or its shape needs a
migration, not just a rename.

## Checks

`.github/workflows/ci.yml` runs lint, tests, a type check and a production build on
every pull request.
