import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { Garden } from "@/components/Garden";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";

const DailyPictures = lazy(() => import("@/components/DailyPictures"));

const RECENT = 4;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const linkClass =
  "inline-flex h-11 items-center rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground";

const Home = () => {
  useTitle();
  const today = useToday();
  const { own, profile, openProfile } = useApp();

  return (
    <div className="space-y-20 md:space-y-28">
      <section>
        <div className="mb-6 md:mb-9">
          <h1 className="font-hand text-[2rem] leading-tight md:text-4xl">
            {greeting()}
            {profile.name && `, ${profile.name}`}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {longDate.format(fromDayKey(today))}
          </p>
        </div>
        <TodaysConfession
          key={today}
          today={today}
          confession={getDailyConfession()}
        />
        {!profile.name && (
          <button type="button" onClick={openProfile} className={`mt-4 ${linkClass}`}>
            Add your name
          </button>
        )}
      </section>

      <section>
        <h2 className="heading mb-7">Take it with you</h2>
        {/* As tall as what's coming, so nothing below it moves. */}
        <Suspense fallback={<div className="h-[23.9rem] md:h-[27.6rem]" />}>
          <DailyPictures key={today} today={today} />
        </Suspense>
      </section>

      <Garden />

      <section>
        <h2 className="heading mb-7">How do you feel today?</h2>
        <MoodLinks />
        <Link to="/explore" className={`mt-6 ${linkClass}`}>
          Explore all
        </Link>
      </section>

      {own.confessions.length > 0 && (
        <section>
          <div className="mb-7 flex items-center justify-between gap-4">
            <h2 className="heading">Your confessions</h2>
            {own.confessions.length > RECENT && (
              <Link to="/mine" className={linkClass}>
                See all {own.confessions.length}
              </Link>
            )}
          </div>
          <ConfessionList confessions={own.confessions.slice(0, RECENT)} />
        </section>
      )}

      <InstallPrompt />
    </div>
  );
};

export default Home;
