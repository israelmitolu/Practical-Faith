import { Link } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { getDailyConfession } from "@/lib/data";

const RECENT = 4;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const linkClass =
  "inline-flex h-11 items-center rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground";

const Home = () => {
  useTitle();
  const today = useToday();
  const { own, profile, openProfile } = useApp();

  return (
    <div className="space-y-20">
      <section>
        <h1 className="mb-5 text-lg font-medium text-muted-foreground md:mb-8">
          {greeting()}
          {profile.name && `, ${profile.name}`}. Say this out loud today.
        </h1>
        <TodaysConfession
          key={today}
          today={today}
          confession={getDailyConfession()}
        />
        {!profile.name && (
          <button type="button" onClick={openProfile} className={linkClass}>
            Add your name
          </button>
        )}
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">
          How do you feel today?
        </h2>
        <MoodLinks />
        <Link to="/explore" className={`mt-4 ${linkClass}`}>
          Explore every confession
        </Link>
      </section>

      {own.confessions.length > 0 && (
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-semibold tracking-tight">
              Your confessions
            </h2>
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
