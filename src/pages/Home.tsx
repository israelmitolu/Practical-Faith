import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { fromDayKey } from "@/lib/date";
import { specialDay } from "@/lib/special-days";
import { readSetting, writeSetting } from "@/lib/storage";
import { cn } from "@/lib/utils";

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
  const { own, profile } = useApp();
  const special = specialDay(fromDayKey(today));
  // The first visit of the day, the greeting is written out as it appears.
  const [writing] = useState(() => readSetting("greeted") !== today);
  useEffect(() => writeSetting("greeted", today), [today]);

  return (
    <div className="space-y-12 md:space-y-20">
      <TodaysConfession
        key={today}
        today={today}
        greeting={
          <>
            <h1
              className={cn(
                "font-hand text-[1.625rem] leading-tight md:text-4xl lg:text-5xl",
                writing && "write-in"
              )}
            >
              {special?.greeting ?? greeting()}
              {profile.name && `, ${profile.name}`}
            </h1>
            <p className="text-muted-foreground md:mt-1">
              {longDate.format(fromDayKey(today))}
            </p>
            {special?.note && (
              <p className="mt-2 text-balance text-muted-foreground">{special.note}</p>
            )}
          </>
        }
      />

      <section>
        <div className="mb-3 flex items-center justify-between gap-4 md:mb-6">
          <h2 className="heading">How do you feel today?</h2>
          <Link to="/explore" className={cn(linkClass, "shrink-0")}>
            Explore all
          </Link>
        </div>
        <MoodLinks />
      </section>

      <InstallPrompt />

      {own.confessions.length > 0 && (
        <section>
          <div className="mb-5 md:mb-7 flex items-center justify-between gap-4">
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
    </div>
  );
};

export default Home;
