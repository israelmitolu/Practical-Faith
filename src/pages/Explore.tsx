import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { CategoryLinks } from "@/components/CategoryLinks";
import { ConfessionList } from "@/components/ConfessionList";
import { MoodLinks } from "@/components/MoodLinks";
import { PageHeader } from "@/components/PageHeader";
import { Input } from "@/components/ui/input";
import { useApp } from "@/hooks/use-app";
import { useTitle } from "@/hooks/use-title";
import { searchConfessions } from "@/lib/data";

const Explore = () => {
  useTitle("Explore");
  const { own } = useApp();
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

      <search className="relative mb-12 block max-w-xl">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search confessions"
          placeholder="Try “peace” or “Psalm 91”"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="h-12 pl-11"
        />
      </search>

      <p role="status" className={searching ? "mb-6 text-muted-foreground" : "sr-only"}>
        {searching &&
          (results.length === 1
            ? "1 confession found"
            : `${results.length} confessions found`)}
      </p>

      {searching ? (
        <ConfessionList
          confessions={results}
          emptyMessage="Nothing matches that. Try a shorter word, or a book of the Bible."
        />
      ) : (
        <div className="space-y-20">
          <section>
            <h2 className="heading mb-7">By how you feel</h2>
            <MoodLinks />
          </section>

          <section>
            <h2 className="heading mb-7">By what you're facing</h2>
            <CategoryLinks />
          </section>
        </div>
      )}
    </>
  );
};

export default Explore;
