# Architecture

Practical Faith is a client-side React app. Everything a person saves is kept in their
browser's `localStorage`. If they choose to sign in, it is also kept in their account, in
Supabase. The app never needs an account or a connection to work.

## Stack

- React 18 and TypeScript (strict)
- Vite
- Tailwind CSS, with a few shadcn/ui components
- next-themes for light and dark mode
- React Router
- Supabase, for optional accounts and public posts
- Tiptap, for the editor
- Vitest

## Structure

```
src/
├── components/      # App components
│   └── ui/          # shadcn/ui primitives, only the ones in use
├── hooks/           # useUserConfessions, useConfessedDays: what a person saved
├── lib/
│   ├── streak.ts    # Days in a row, with grace, worked out from the confessed days
│   ├── data.ts      # Built-in confessions, moods, categories and filtering
│   ├── verses.ts    # Bible passages, fetched after the page. verses.json is generated
│   ├── bible.ts     # The whole Bible, by reference. public/bsb/ has a generated file for each book
│   ├── layout.ts    # Sets a chapter in paragraphs, poetry, headings and footnotes
│   ├── study.ts     # Related passages, the Hebrew and Greek, and searching the whole Bible
│   ├── display.ts   # The font and sizes someone chose in Settings
│   ├── update.ts    # Looking for a new version, and noticing that this is one
│   ├── verse-hearts.ts # Hearts on what comes with the app, and the saved list
│   ├── remote.ts    # Asking the database for things
│   ├── share.ts     # Text used when copying or sharing
│   ├── picture/     # A confession on a picture: pictures.ts lists them, design.ts picks
│   │                #   each day's, draw.ts draws it. fit-text.ts sets the size of the words
│   ├── rich-text.ts # Headings, bold, italics and highlighting, kept as plain text
│   ├── posts.ts     # Public posts: the feed, posting, reporting and reviewing
│   ├── garden/      # The flowers on the home page: what grows where, drawing them, and watering
│   ├── glass.ts     # The lens that bends the page at the edges of a glass bar
│   ├── mirror.ts    # The copy of the page that Safari bends instead
│   ├── turn.ts      # Which way the next page comes in from
│   ├── reminder.ts  # Links that add the daily reminder to a calendar
│   ├── seo.ts       # The title and description of each page search engines should find
│   ├── static-page.ts # Writes those pages out as HTML at build time, with their verses, and the sitemap
│   ├── storage.ts   # Reading and writing localStorage safely
│   ├── account.ts   # Signing in and out, and when to sync
│   ├── sync/        # merge.ts decides, cloud.ts talks to Supabase
│   ├── types.ts     # Domain types
│   └── utils.ts     # Class name helper
├── pages/           # One component per route
├── App.tsx          # Routes and app-wide providers
└── main.tsx         # Entry point
```

## Routes

| Path                     | Page                                   |
| ------------------------ | -------------------------------------- |
| `/`                      | Today's confession, the word for the year, moods, and carrying on reading |
| `/explore`               | Search (`?q=`), moods, categories and the latest public posts |
| `/explore/:category`     | One category                           |
| `/explore/feeling/:mood` | One mood                               |
| `/bible`                 | The books of the Bible, going to a reference, and carrying on reading |
| `/bible/search`          | Any words, in the whole Bible. `?q=`   |
| `/bible/:book/:chapter`  | One chapter. `?v=16-18` picks out verses |
| `/profile`               | Who you are, your streak and calendar, and what you've saved. `?show=notes` opens part of it. `/mine` leads here |
| `/settings`              | Theme, text size, font, the reminder, updates and the account |
| `/privacy`               | What is kept, and who can see it       |
| `/guidelines`            | What can be posted publicly            |
| `/review`                | First and reported posts, for moderators |

`Layout` wraps every route. It loads the person's confessions and profile once and
hands them to pages through `useApp`.

## Data

There are two kinds of confession, and `isBuiltIn()` tells them apart:

- **Built-in** confessions ship in `src/lib/data.ts` and always cite scripture.
- **User** confessions are written by the person using the app and stored on their device.

| `localStorage` key | Contents                          |
| ------------------ | --------------------------------- |
| `userName`         | Name used in the greeting         |
| `user_avatar_seed` | The seed their face is drawn from, or a small photo as a `data:` address |
| `garden`, `garden_watered` | How far each flower has grown, and the day they were last watered. Not synced |
| `confessions`      | JSON array of user confessions    |
| `confessed_days`   | JSON array of days the daily confession was said |
| `confessed_on`     | Older versions' single day. Read, then moved into `confessed_days` |
| `install_dismissed`| The day the install offer was put off; it comes back two weeks later |
| `reminder`         | The time last chosen for the daily reminder |
| `posting`          | Confessions to make public or private once the account can be reached |
| `font`, `text_size` | Chosen in Settings. `index.html` reads them too, before anything is drawn. Not synced |
| `bible_page`       | How the reader is set: size, spacing, letters, and what's shown. Not synced |
| `build`            | The version of the app last opened |
| `reading`          | The chapter of the Bible last read, such as `john-3`. Not synced |
| `bible_version`    | The version of the Bible they read, such as `kjv`. Not synced |
| `bible_marks`      | What they've highlighted and noted in the Bible |
| `hearted`          | Verses they've hearted, for reading offline. The account has the real list |
| `year_word`        | The year, up to three scriptures' ids or `-`, and a theme, such as `2027 isaiah-43-1-2,joshua-1-9 The Becoming` |
| `notes_read`       | When the latest note about their posts that they've read was written |
| `theme`            | `light`, `dark` or `system`       |
| `account_session`  | Supabase session, when signed in  |
| `synced`           | What device and account last agreed on |
| `moved`            | What an old address last sent over |
| `put_away:<id>`    | Someone's unsent changes, kept while another person is signed in |

Components never touch saved confessions directly. They use `useUserConfessions`,
and sync happens behind it. Data that can't be read is copied to
`confessions:unreadable` instead of being lost.

People already have data under these keys. Changing a key or its shape needs a
migration, not just a rename.

## Accounts and sync

The device comes first: every change is written to `localStorage`, then sent to the
account a moment later. `merge()` compares three things: this device, the account, and
what both held after the last sync. That is how it tells a deletion from an addition.
Words are never dropped: a confession edited in two places is kept twice, and an edit
beats a deletion. If storage was lost or damaged, the account's copy is restored.

`supabase/migrations` holds the tables. Row level security limits each person to their
own rows, and `supabase/migrations.test.ts` proves it against a real Postgres. The
Supabase code is a separate file that loads only for people who sign in.

Signing out removes a person's things from the device, unless their latest changes
couldn't be sent. [ACCOUNTS.md](ACCOUNTS.md) covers setting up a project.

Signing in with Google goes straight from the app's own address (`lib/google.ts`), so that is
the address Google shows people. Supabase checks the token that comes back. Anywhere else,
such as a preview, it goes through Supabase.

## My word for the year

Someone can hold on to a theme for a year, up to three confessions or verses, or a theme with them under it. `lib/year-word.ts` says which year
it's for and when to bring it up: on Home from 26 December to the end of January, and on the
profile the rest of the year. In that season it's also offered in the celebration after confessing the
day. Once chosen it stays on Home until the year is over. The theme is on the
picture its share image starts with, and each day another of its scriptures comes first. Someone can
type any reference, such as "1 cor 13:4-7", and `lib/bible.ts` finds it in the Berean Standard
Bible, fetching only that book. Only ids are saved,
so an edit to their own words shows there too. If the account has no `word` column yet, the word
stays on the device and everything else still syncs.

## Versions of the Bible

`lib/versions.ts` lists them, and each has a folder in `public/`. The reader starts with
the first, the King James Version, and remembers which one someone picked. Everything else uses the Berean Standard Bible. Only add one that is public
domain or that we have permission for. [DEVELOPMENT.md](DEVELOPMENT.md) says how.

Publishers' versions, such as the NIV, come from
[YouVersion Platform](https://developers.youversion.com) a chapter at a time
(`lib/youversion.ts`). They need `VITE_YOUVERSION_KEY`, and the menu offers only the ones whose
licence has been accepted there. Their terms: the app stays free and without ads, the
publisher's credit is shown, and the text is never stored, so these aren't there offline.
YouVersion is only asked once someone opens the menu or has picked one of these.

## Reading and studying

`public/bsb`, `kjv` and `web` hold only verses. `public/study/` holds what makes them a Bible
to read and study, and `scripts/build-study.mjs` writes all of it:

- `layout/` says where paragraphs, lines of poetry, headings and footnotes go. Each is
  `[verse, how many letters in, kind, text]`, and `layOut` in `lib/layout.ts` puts them together
  with the words. A test checks that no chapter loses or splits a word. The King James and
  World English versions use the Berean Standard Bible's headings. YouVersion sends its own with
  each chapter, and they're read into the same form.
- `refs/` has the passages that go with each verse, from OpenBible.info (CC BY).
- `words/` and `strongs/` have the Hebrew or Greek behind the King James Version, what each word
  means and every verse it's in, from Open Scriptures (CC BY-SA).

The credits are shown where these are. Each file is fetched when someone first needs it, and kept
after that, so what has been opened works offline. Searching fetches the whole of a version once.

## Highlights and notes

Tapping verses in the reader offers a colour, a note, or the study sheet. `lib/marks.ts` keeps colours on single
verses, such as `john-15:5`, so any of them can be changed alone, and a note on the verses that
were picked, such as `john-15:5-7`. They belong to the place, not the version. The profile
lists them, with verses that run on shown as one. A note changed on two devices keeps both. If
the account has no `bible_marks` table yet, they stay on the device and the rest still syncs.

## Public posts

A post is one of someone's confessions, made public. The words stay in `confessions`, so
an edit shows straight away and deleting them takes the post down. Nobody can reach the
other tables: everything goes through the functions in the posts migration, which is where
the rules are, and `supabase/posts.test.ts` tries them out.

- Someone's first post waits for a moderator. After that theirs go straight up. Moderators
  can switch this off on `/review`.
- People can heart each other's posts. Only the number is given out. The feed stays newest
  first.
- Someone's own posts show the words on their device, because the server only has an edit
  after the next sync.
- Moderators can send a post back with a note. Its author finds it under the confession in
  their profile, with a dot on the tab, and can edit and post again. A second try always waits for a
  moderator.
- A post that three people report is hidden until a moderator has looked at it.
- Five new posts a day for each person. Reporting and blocking need an account, reading
  doesn't.

Posting works offline and before signing in. What's asked for is kept in `posting` and done
after the next sync. If the migration hasn't been run, the app hides everything about posts.

## Feedback

Anyone can send feedback, from the footer on Home or from Settings, signed in or not.
It goes through `send_feedback` in the feedback migration with the page they were on and
their kind of device, such as "Android, Chrome", and nothing more about them. Ten a day
from each account, and two hundred a day in all from people without one. Only moderators
can read it, on `/review`, and marking it done deletes it.

Words are saved with a few marks in them, such as `**bold**`, and turned into React
elements by `RichText`. Nothing anyone writes is ever used as HTML.

## Pictures

Home shows today's words on a picture, and each day has another picture and font. A few days,
such as New Year's Day, have words of their own in `lib/special-days.ts`. The app
calls these images. `draw.ts` draws the preview and the shared file on a canvas. It measures what's behind
the words and shades it just enough to read them on any picture, including someone's own
photo, which never leaves their device. [PICTURES.md](PICTURES.md) has the credits.

On Home the picture is an ordinary image with real text over it, and the last seven days are
beside it in a strip that scrolls. Behind them are the picture's own colours (`glow` in
`pictures.ts`), which turn into the next day's as it's swiped: `--at` in `index.css` is how far it
has gone. How light they are belongs to the theme, so words are always readable on them. Each picture has a `shade` in `pictures.ts`: how much black it
needs for white words to be readable on it. [PICTURES.md](PICTURES.md) says how to find it.

Sharing hands the image to the device's share sheet. Browsers that can't
share a file get a menu of their own, which copies the image and opens the chat with the words.

## Changing address

The app lives at `faith.mitolu.dev`. Browsers keep saved data per address, so a redirect
set up at the host would leave people's confessions behind. Instead every old address
keeps serving the app, and `lib/address.ts` sends people on with their data. **Don't add
a host redirect for an old address.** To move again, change `HOME` there, add the
previous address to the list, and update `index.html` and the Supabase and Google settings.

## Design

Two typefaces, each with one job. Literata is for scripture and what people confess. Hanken
Grotesk is the app talking. The other fonts are for pictures, or chosen in Settings. Colour comes
from the photographs. Apart from them there's ink, one green for what can be pressed, and gold for
the streak. The `--ink-*` colours are only for what someone highlights themselves.

Sizes of text are in `rem`, so they grow with the text size in Settings. Spacing is in pixels
(see `tailwind.config.ts`), so larger words get more of the screen rather than less. Check a new
page at the largest size on a narrow phone.

On the home page the day's picture, what to do with it and the week all fit on one screen of most
phones. Someone goes back a day by swiping the picture, or tapping the week. At rest it's the same
distance from both edges, and nothing of its neighbours shows. For the first week of January the greeting says happy new
year first (`Greeting`). Feelings are the one place with faces (`MoodFace`), since there they say
something. They're flat and lit from the top left.

Doodles are a choice in Settings, and off to begin with (`lib/doodle.ts`): headings in handwriting,
faces drawn with a pen (`DoodleFace`) and days scribbled over. Anything with the class `hand`,
`heading` or `title` is handwritten, except in the two fonts chosen for being easier to read.

Highlighting a verse must never move the words. Safari breaks lines elsewhere in text that has
`box-decoration-break: clone`, so `.scripture` doesn't use it.

On a phone the bar at the bottom can be tapped, or pressed and slid along: `TabBar` moves the pill
with the finger and opens the tab it's let go on. The button for writing a post isn't always there.
It comes out of the bar like a drop of water, on the pages someone might want it, once they've
scrolled a little, and goes back in at the top (`PhoneBar`, `OFFERED`). The bar and the button are
drawn as one shape of water while they part (`lib/drop.ts`), and are glass again once still. Pressing "I've confessed this" lights the words
up one by one.

Motion says where something came from or what was just done. The next tab, and the next chapter,
slide in from their own side (`useEntrance`, `lib/turn.ts`), each tab's icon acts out what it is, a
new highlight is drawn on, and confessing throws petals (`lib/celebrate.ts`). Nothing moves by
itself apart from the streak's fire. All of it stops when the device asks for reduced motion.

The garden is at the foot of the home page: a flower for every day confessed, its kind and colour
chosen by what that day was about. The flowers are drawn as simply as the faces are. The grass is
what makes it feel real: long stalks behind, a thick middle, and short blades over the flowers'
feet, all moving in the breeze and bending when a hand goes through (`grassOf`, `drawGrass`).
Flowers grow when they're watered and close overnight. After two days without water it all starts to
dry out (`drynessOf`), a snail moves in on the third, and a tumbleweed comes by from the fourth.
Nothing dies, the words always say how to bring it back, and one watering does: a garden that had
gone three days gets a rainbow. It's meant to be funny, and never a telling-off.

The sky goes by the clock where someone is (`lib/garden/sky.ts`): a sun that crosses by day, and at
night the real phase of the moon, fireflies, and flowers that are asleep.
`lib/garden/scene.ts` only draws while something is moving and the garden is on screen.

A streak counts the days confessed in a row, from `confessed_days` alone, so it's the same
on every synced device. It's there to encourage: today can't break it while it's still
today, every 7 days in a row earns a day of grace that covers a missed day, and after a
break it says welcome back rather than counting from zero. Its flame sits in the header, an
outline until today is confessed and burning once it is. Pressing it shows the week, and confessing shows what the day did
for the streak. Grace isn't mentioned until it means something: when one is earned, while
some is saved, or when it covers a day.

Whatever floats is glass: the bars, menus and dialogs. The page itself never is,
because people read aloud from it. `Glass` bends what's behind it at its edges. Only Chromium can
do that to the page itself. Safari can only bend what's inside an element, so there the bar holds a
copy of what's near it in `#page`, kept over the real one as it scrolls (`lib/mirror.ts`). In
Firefox, and on phones with very little memory, it's frosted. It turns solid when the device asks
for less transparency.

Safari has rules of its own, and breaking any of them only shows on a real iPhone or at three
pixels to the point, where the copy is left unbent or not drawn at all:

- Nothing in the copy may have a graphics layer: no `will-change`, 3D, animation, sticky or fixed.
- Nothing in it may reach far from the bar, seen or not, since Safari filters all of it.
- The lens is drawn beside the copy, and not given to the filter as a picture.
- It's bent at a third of the size and drawn large, or scrolling stutters.

Test changes to it in both engines, at `deviceScaleFactor: 3`, on a long psalm. Text on glass
uses the full ink colour, so that it stays readable over anything.

Toasts aren't glass. Like the island on an iPhone, each is a pill of solid ink that opens
from the middle, one at a time, just below the header (or the top of the screen while the
header is put away). Something that can be put back says so in a toast with Undo.
Something that loses work asks first, with `confirm` from `src/lib/confirm.ts`: deleting
a confession, and closing an edit that has changes.

## Installing and offline use

`vite-plugin-pwa` builds the manifest and a service worker that keeps the whole app on
the device, so it opens without internet. It is off in `pnpm dev`; use `pnpm build` and
`pnpm preview` to try it. A new version waits until the person taps Update, and says so the first time it's opened.
Settings can look for one too. Pictures and
their fonts are kept once they have been seen.

Putting it on the home screen is offered on the home page, in Settings, and under a
streak of two days or more. Where the browser can install it in one tap (Chrome and Edge,
once they decide it's installable), the button does that. Everywhere else it shows the
steps for that phone and browser, with its buttons drawn as they look: Safari's share menu
on iPhones, the menu in Chrome, Samsung Internet and Firefox on Android. Browsers inside
other apps, such as Instagram's, can't install anything, so they're told to open the page
in the phone's own browser first. `installGuideFor` in `src/lib/install.ts` decides which.

## Search engines

The app draws every page in the browser, so on its own each address would be sent as the
same empty page. At build time, a plugin in `vite.config.ts` writes a page of HTML for
Explore, each feeling, each topic, Privacy and Guidelines. Each has its own title,
description, canonical address and link preview, and the Explore pages carry their verses
as plain text. That's what shows until the app starts and replaces it. The same plugin
writes `sitemap.xml` and `robots.txt`.

`src/lib/seo.ts` is the list, and the app names its tabs from it too, because search
engines read the title the app sets. `cleanUrls` in `vercel.json` serves
`explore/healing.html` at `/explore/healing`; any other address still gets `index.html`.
The service worker keeps only `index.html`, so an installed app never sees these pages.
`tsconfig.node.json` lists the files the plugin uses from `src`, since the config is
type checked on its own: keep them free of anything that needs a browser.

## Daily reminder

The reminder is an event in the person's own calendar, so it works with the app closed,
without an account, and on iPhones. Google Calendar takes a link. Every other calendar
opens a file from `api/reminder.ts`, the one thing here that runs on a server. Vercel
treats every file in `api/` as a function, so its test is in `src/lib/reminder.test.ts`.

## Checks

`.github/workflows/ci.yml` runs lint, tests, a type check and a production build on
every pull request.
