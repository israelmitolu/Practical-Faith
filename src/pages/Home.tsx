import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { YearWord } from "@/components/YearWord";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { fromDayKey } from "@/lib/date";
import { specialDay } from "@/lib/special-days";
import { readSetting, writeSetting } from "@/lib/storage";
import { cn } from "@/lib/utils";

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
  const { profile } = useApp();
  const special = specialDay(fromDayKey(today));
  const hello = (special?.greeting ?? greeting()) + (profile.name && `, ${profile.name}`);
  // The first visit of the day, the greeting is written out as it appears.
  const [writing] = useState(() => readSetting("greeted") !== today);
  useEffect(() => writeSetting("greeted", today), [today]);

  return (
    <div className="space-y-16 md:space-y-28">
      <TodaysConfession
        key={today}
        today={today}
        greeting={
          <>
            <h1
              className={cn(
                "text-balance font-hand leading-[1.15] max-md:text-[clamp(1.625rem,var(--one-line),2.125rem)] md:text-5xl md:leading-[1.15] lg:text-[4.25rem] lg:leading-[1.15]",
                writing && "write-in"
              )}
              // On a phone it takes one line if it can. A letter is about half as wide as it's tall.
              style={{ "--one-line": `${172 / hello.length}vw` } as CSSProperties}
            >
              {hello}
            </h1>
            <p className="mt-0.5 text-muted-foreground md:mt-3 md:text-xl">
              {longDate.format(fromDayKey(today))}
            </p>
            {special?.note && (
              <p className="mt-2 text-balance text-muted-foreground md:text-lg">{special.note}</p>
            )}
          </>
        }
      />

      <YearWord on="home" />

      <section>
        <div className="mb-4 flex items-center justify-between gap-4 md:mb-8">
          <h2 className="heading">How do you feel today?</h2>
          <Link to="/explore" className={cn(linkClass, "shrink-0")}>
            Explore all
          </Link>
        </div>
        <MoodLinks />
      </section>

      <InstallPrompt />
    </div>
  );
};

export default Home;
