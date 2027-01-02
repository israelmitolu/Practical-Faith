import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Greeting } from "@/components/Greeting";
import { InstallPrompt } from "@/components/InstallPrompt";
import { MoodLinks } from "@/components/MoodLinks";
import { TodaysConfession } from "@/components/TodaysConfession";
import { YearWord } from "@/components/YearWord";
import { useApp } from "@/hooks/use-app";
import { useToday } from "@/hooks/use-today";
import { useTitle } from "@/hooks/use-title";
import { addressOf, nameOf, parseReference } from "@/lib/bible";
import { fromDayKey } from "@/lib/date";
import { isNewYear, specialDay } from "@/lib/special-days";
import { readSetting } from "@/lib/storage";

const timeOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

/** Back to where they were in the Bible, or to where many people start. */
const ReadOn = () => {
  const [last] = useState(() => parseReference(readSetting("reading").replace(/-/g, " ")));
  const to = last ?? parseReference("John 1")!;
  return (
    <Link
      to={addressOf(to)}
      className="card flex items-center justify-between gap-4 transition-colors hover:bg-accent"
    >
      <span>
        <span className="block text-muted-foreground">
          {last ? "Continue reading" : "Start reading the Bible"}
        </span>
        <span className="mt-0.5 block text-2xl font-semibold tracking-[-0.015em]">{nameOf(to)}</span>
      </span>
      <ArrowRight className="h-6 w-6 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
};

const Home = () => {
  useTitle();
  const today = useToday();
  const { profile } = useApp();
  const date = fromDayKey(today);

  return (
    <div className="space-y-14 md:space-y-24">
      <TodaysConfession
        key={today}
        today={today}
        greeting={<Greeting usual={timeOfDay()} name={profile.name} newYear={isNewYear(date)} />}
        note={specialDay(date)?.note}
      />

      <YearWord on="home" />

      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-14 md:grid-cols-2 lg:gap-x-20">
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
            <h2 className="heading">How do you feel today?</h2>
            <Link to="/explore" className="link shrink-0 font-medium">
              Explore all
            </Link>
          </div>
          <MoodLinks />
        </section>
        <section>
          <h2 className="heading mb-4">In the Bible</h2>
          <ReadOn />
        </section>
      </div>

      <InstallPrompt />
    </div>
  );
};

export default Home;
