import { Link } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { fromDayKey } from "@/lib/date";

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

  return (
    <div className="space-y-16 md:space-y-24">
      <TodaysConfession
        key={today}
        today={today}
        greeting={
          <>
            <h1 className="font-hand text-[1.625rem] leading-tight md:text-4xl">
              {greeting()}
              {profile.name && `, ${profile.name}`}
            </h1>
            <p className="text-muted-foreground md:mt-1">
              {longDate.format(fromDayKey(today))}
            </p>
          </>
        }
      />

      <section>
        <h2 className="heading mb-5 md:mb-7">How do you feel today?</h2>
        <MoodLinks />
        <Link to="/explore" className={`mt-6 ${linkClass}`}>
          Explore all
        </Link>
      </section>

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

      <InstallPrompt />
    </div>
  );
};

export default Home;
