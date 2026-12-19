# Architecture

Practical Faith is a client-side React app. There is no backend yet: everything a
person saves stays in their browser's `localStorage`.

## Stack

- React 18 and TypeScript (strict)
- Vite
- Tailwind CSS, with a few shadcn/ui components
- next-themes for light and dark mode
- React Router
- Vitest

## Structure

```
src/
├── components/      # App components
│   └── ui/          # shadcn/ui primitives, only the ones in use
├── hooks/           # useUserConfessions, useConfessedDays: what a person saved
├── lib/
│   ├── marker.ts    # Draws the highlighter strokes, circles and ruled lines
│   ├── celebrate.ts # The drawings thrown up after confessing
│   ├── data.ts      # Built-in confessions, moods, categories and filtering
│   ├── share.ts     # Text used when copying or sharing
│   ├── storage.ts   # Reading and writing localStorage safely
│   ├── types.ts     # Domain types
│   └── utils.ts     # Class name helper
├── pages/           # One component per route
├── App.tsx          # Routes and app-wide providers
└── main.tsx         # Entry point
```

## Routes

| Path                     | Page                                   |
| ------------------------ | -------------------------------------- |
| `/`                      | Today's confession, moods, your latest |
| `/explore`               | Search (`?q=`), moods and categories   |
| `/explore/:category`     | One category                           |
| `/explore/feeling/:mood` | One mood                               |
| `/mine`                  | Your own confessions                   |

`Layout` wraps every route. It loads the person's confessions and profile once and
hands them to pages through `useApp`.

## Data

There are two kinds of confession, and `isBuiltIn()` tells them apart:

- **Built-in** confessions ship in `src/lib/data.ts` and always cite scripture.
- **User** confessions are written by the person using the app and stored on their device.

| `localStorage` key | Contents                          |
| ------------------ | --------------------------------- |
| `userName`         | Name used in the greeting         |
| `user_avatar_seed` | Seed the avatar is generated from |
| `confessions`      | JSON array of user confessions    |
| `confessed_days`   | JSON array of days the daily confession was said |
| `confessed_on`     | Older versions' single day. Read, then moved into `confessed_days` |
| `install_dismissed`| Set once the install offer is refused |
| `theme`            | `light`, `dark` or `system`       |

Components never touch saved confessions directly. They use `useUserConfessions`,
so accounts and sync can be added behind it. Data that can't be read is copied to
`confessions:unreadable` instead of being lost.

People already have data under these keys. Changing a key or its shape needs a
migration, not just a rename.

## Design

A marked-up Bible: quiet paper, one highlighter colour per category, and notes in
the margin. Three typefaces, each with one job: Gentium for confessions and headings,
Mynerve for what is handwritten, Figtree for everything pressed or read.

Nothing drawn is an image file. `lib/marker.ts` makes strokes from a seed, so a word
always gets the same one. `MarkedPassage` lets someone mark today's words with a finger
or mouse; the button beside it does the same, and is the way in for keyboards and
screen readers. All motion stops when the device asks for reduced motion.

## Installing and offline use

`vite-plugin-pwa` builds the manifest and a service worker that keeps the whole app on
the device, so it opens without internet. It is off in `pnpm dev`; use `pnpm build` and
`pnpm preview` to try it. A new version waits until the person taps Update.

## Checks

`.github/workflows/ci.yml` runs lint, tests, a type check and a production build on
every pull request.
