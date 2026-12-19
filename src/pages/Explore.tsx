import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ConfessionGrid } from "@/components/ConfessionGrid";
import { MoodSelector } from "@/components/MoodSelector";
import { PageHeader } from "@/components/PageHeader";
import { Input } from "@/components/ui/input";
import { useOwnConfessions } from "@/hooks/use-own-confessions";
import { useTitle } from "@/hooks/use-title";
import { categories, getByCategory, searchConfessions } from "@/lib/data";

const Explore = () => {
  useTitle("Explore");
  const own = useOwnConfessions();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const searching = query.trim() !== "";
  const results = searching ? searchConfessions(query, own.confessions) : [];

  // The input has its own state because URL updates land a moment later, which
  // would drop letters. The URL still follows, so a search survives a reload.
  const handleSearch = (value: string) => {
    setQuery(value);
    setParams(value ? { q: value } : {}, {
      replace: true,
      preventScrollReset: true,
      state: { typed: true },
    });
  };

  // Follow the URL when something else changed it, such as the Explore tab.
  useEffect(() => {
    if (!location.state?.typed) setQuery(urlQuery);
  }, [location, urlQuery]);

  return (
    <>
      <PageHeader
        title="Explore"
        description="Find the words for what you're facing."
      />

      <search className="relative mb-10 block">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-divine-blue/70"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search confessions"
          placeholder="Try “peace” or “Psalm 91”"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="h-12 bg-white pl-11 text-base md:text-base"
        />
      </search>

      <p role="status" className={searching ? "mb-4 text-divine-blue" : "sr-only"}>
        {searching &&
          (results.length === 1
            ? "1 confession found"
            : `${results.length} confessions found`)}
      </p>

      {searching ? (
        <ConfessionGrid
          confessions={results}
          emptyMessage="Nothing matches that. Try a shorter word, or a book of the Bible."
        />
      ) : (
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-2xl font-script text-divine-blue">
              By how you feel
            </h2>
            <MoodSelector />
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-script text-divine-blue">
              By category
            </h2>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(({ value, label, description }) => (
                <li key={value}>
                  <Link
                    to={`/explore/${value}`}
                    className="flex h-full items-start justify-between gap-4 rounded-lg border border-divine-blue/20 bg-white/80 p-5 text-divine-blue shadow-sm transition-colors hover:bg-divine-blue/10"
                  >
                    <span>
                      <span className="block font-elegant text-2xl font-semibold leading-tight">
                        {label}
                      </span>
                      <span className="mt-1 block text-sm text-divine-blue/80">
                        {description}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums text-divine-blue/80">
                      {getByCategory(value, own.confessions).length}
                      <span className="sr-only"> confessions</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
};

export default Explore;
