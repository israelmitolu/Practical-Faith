import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ConfessionCard } from "@/components/ConfessionCard";
import { ConfessionGrid } from "@/components/ConfessionGrid";
import { MoodSelector } from "@/components/MoodSelector";
import { useOwnConfessions } from "@/hooks/use-own-confessions";
import { useTitle } from "@/hooks/use-title";
import { getDailyConfession } from "@/lib/data";

const RECENT = 3;

const Home = () => {
  useTitle();
  const [daily] = useState(() => getDailyConfession());
  const own = useOwnConfessions();

  return (
    <div className="space-y-12">
      <section>
        <h1 className="mb-4 text-center text-2xl font-script text-divine-blue">
          Today's Confession
        </h1>
        <div className="mx-auto max-w-2xl">
          <ConfessionCard confession={daily} />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-center text-2xl font-script text-divine-blue">
          How do you feel today?
        </h2>
        <MoodSelector />
        <p className="mt-4 text-center">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-divine-blue underline-offset-4 hover:underline"
          >
            Explore every confession
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </p>
      </section>

      {own.confessions.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-script text-divine-blue">
              Your confessions
            </h2>
            {own.confessions.length > RECENT && (
              <Link
                to="/mine"
                className="rounded-md px-2 py-2 text-divine-blue underline-offset-4 hover:underline"
              >
                See all {own.confessions.length}
              </Link>
            )}
          </div>
          <ConfessionGrid confessions={own.confessions.slice(0, RECENT)} />
        </section>
      )}
    </div>
  );
};

export default Home;
