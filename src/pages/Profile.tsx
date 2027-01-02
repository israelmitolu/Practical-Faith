import { useEffect, useMemo, useRef } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { Flower2, PenLine, Settings as SettingsIcon } from "lucide-react";
import { SignInButton } from "@/components/AccountSection";
import { Avatar } from "@/components/Avatar";
import { Calendar } from "@/components/Calendar";
import { ConfessionList } from "@/components/ConfessionList";
import { Filters } from "@/components/Filters";
import { Flame } from "@/components/Flame";
import { PassageList } from "@/components/PassageList";
import { YearWord } from "@/components/YearWord";
import { Button } from "@/components/ui/button";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { useMarks } from "@/hooks/use-marks";
import { useOwnPosts } from "@/hooks/use-posts";
import { useStreak } from "@/hooks/use-streak";
import { useTitle } from "@/hooks/use-title";
import { useFreshVerseHearts, useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { getByIds } from "@/lib/data";
import { highlightsIn, notesIn } from "@/lib/marks";
import { hasNews, markNotesRead } from "@/lib/posts";
import { streakNote } from "@/lib/streak";

/** Who this is, and whether what they keep goes with them. */
const About = () => {
  const { profile, openProfile, openSignIn } = useApp();
  const { email, sync } = useAccount();
  const canSignIn = !!useSignInOptions() && !email;

  return (
    <div>
      <div className="flex items-center gap-4 md:gap-5">
        <Avatar
          avatar={profile.avatar}
          className="h-[72px] w-[72px] md:h-24 md:w-24"
        />
        <div className="min-w-0 flex-1">
          <h1 className="hand break-words text-[1.75rem] font-semibold leading-tight tracking-[-0.02em] md:text-4xl">
            {profile.name || "Your profile"}
          </h1>
          <p title={email ?? undefined} className="truncate text-muted-foreground">
            {email ?? "On this device only"}
          </p>
          {email && sync === "waiting" && (
            <p className="text-sm text-muted-foreground">Not synced yet</p>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {!email && <SignInButton onSignIn={openSignIn} className="border-transparent bg-primary text-primary-foreground hover:bg-primary/90" />}
        <Button variant="soft" onClick={openProfile}>
          Edit profile
        </Button>
        <Button asChild variant="soft">
          <Link to="/settings">
            <SettingsIcon />
            Settings
          </Link>
        </Button>
      </div>
      {canSignIn && (
        <p className="mt-3 max-w-prose text-muted-foreground">
          Sign in to keep this on all your devices, give hearts and post.
        </p>
      )}
    </div>
  );
};

const Streak = () => {
  const { streak, today, days } = useStreak();
  const { current, best, today: done } = streak;
  const count = (n: number) => (n === 1 ? "1 day" : `${n} days`);

  return (
    <section
      aria-label="Streak"
      className="card"
    >
      <div className="flex items-center gap-4">
        <Flame lit={done} className="h-12 w-12 shrink-0" />
        <div className="min-w-0">
          <p className="text-3xl font-semibold leading-none tracking-[-0.025em]">
            {current > 0 ? count(current) : best > 0 ? "Welcome back" : "No streak yet"}
          </p>
          <p className="text-balance mt-1.5 text-muted-foreground">
            {streakNote(streak, today, new Date().getHours())}
          </p>
        </div>
      </div>
      {best > 0 && (
        <dl className="mt-5 flex gap-10 border-t pt-4">
          {[
            ["Best streak", best],
            ["Days confessed", days.length],
          ].map(([label, n]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold leading-tight tracking-[-0.02em] tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      )}
      {days.length > 0 && (
        <Link to="/#garden" className="link mt-4 inline-flex h-11 items-center gap-2 font-medium">
          <Flower2 className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Visit your garden
        </Link>
      )}
    </section>
  );
};

const SHOWS = ["written", "hearted", "highlights", "notes"] as const;
type Show = (typeof SHOWS)[number];

/** Everything someone has written, hearted and marked. */
const Saved = () => {
  const posts = useOwnPosts();
  const { own, openWrite } = useApp();
  const { email } = useAccount();
  const verses = useVerses();
  const { mine } = useVerseHearts();
  useFreshVerseHearts(!!email);
  const { marks } = useMarks();
  const highlights = useMemo(() => highlightsIn(marks), [marks]);
  const notes = useMemo(() => notesIn(marks), [marks]);
  const [params, setParams] = useSearchParams();
  const asked = params.get("show");
  const show: Show = SHOWS.find((each) => each === asked) ?? "written";
  // Until the verses have loaded, there's no telling which ones the app still has.
  const hearted = verses.length ? getByIds(mine, verses).length : mine.length;
  const section = useRef<HTMLElement>(null);

  // Someone sent here for one of these is taken to it, after the page has gone to its top.
  const arrived = useRef(asked);
  useEffect(() => {
    if (!arrived.current) return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  // A note on a post is read by seeing it.
  useEffect(() => {
    if (show !== "written" || !hasNews(posts) || !section.current) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) markNotesRead();
    });
    watch.observe(section.current);
    return () => watch.disconnect();
  }, [posts, show]);

  return (
    <section
      ref={section}
      aria-labelledby="saved"
      className="mt-14 scroll-mt-20 md:mt-20"
    >
      <h2 id="saved" className="heading mb-4">
        Saved
      </h2>
      <Filters
        options={[
          { show: "written", label: "Confessions", count: own.confessions.length },
          { show: "hearted", label: "Hearted", count: hearted },
          { show: "highlights", label: "Highlights", count: highlights.length },
          { show: "notes", label: "Notes", count: notes.length },
        ]}
        value={show}
        onChange={(next) =>
          setParams(next === "written" ? {} : { show: next }, {
            replace: true,
            preventScrollReset: true,
          })
        }
      />
      {show === "hearted" ? (
        <ConfessionList
          confessions={getByIds(mine, verses)}
          emptyMessage="Nothing hearted. The ones you heart in Explore are kept here."
          isHearted
        />
      ) : show === "highlights" ? (
        <PassageList
          key={show}
          passages={highlights}
          emptyMessage="Tap a verse while you read to highlight it."
        />
      ) : show === "notes" ? (
        <PassageList
          key={show}
          passages={notes}
          emptyMessage="Tap a verse while you read to write a note on it."
        />
      ) : (
        <>
          <ConfessionList
            confessions={own.confessions}
            emptyMessage="What you write is kept here. What has God said about you?"
          />
          {own.confessions.length === 0 && (
            <Button size="lg" className="mt-6" onClick={() => openWrite()}>
              <PenLine />
              Write a confession
            </Button>
          )}
        </>
      )}
    </section>
  );
};

const Profile = () => {
  useTitle("Profile");
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 lg:gap-12">
        <div className="space-y-8 md:space-y-10">
          <About />
          <Streak />
        </div>
        <Calendar />
      </div>
      <YearWord on="profile" />
      <Saved />
    </>
  );
};

/** Where this page used to be. Links and home screens may still have it. */
export const OldAddress = () => <Navigate to={`/profile${useLocation().search}`} replace />;

export default Profile;
