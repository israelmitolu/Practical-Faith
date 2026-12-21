import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { CategoryLinks } from "@/components/CategoryLinks";
import { ConfessionList } from "@/components/ConfessionList";
import { Feed } from "@/components/Feed";
import { MoodLinks } from "@/components/MoodLinks";
import { PageHeader } from "@/components/PageHeader";
import { Input } from "@/components/ui/input";
import { useApp } from "@/hooks/use-app";
import { usePosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { useVerses } from "@/hooks/use-verses";
import { searchConfessions } from "@/lib/data";
import { exploreTitle } from "@/lib/seo";

const Explore = () => {
  useTitle(exploreTitle);
  const { own } = useApp();
  const verses = useVerses();
  const feed = usePosts();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const searching = query.trim() !== "";
  const results = searching ? searchConfessions(query, own.confessions, verses) : [];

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
      <PageHeader title="Explore" />

      <search className="relative mb-9 block max-w-xl">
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

      <p
        role="status"
        className={results.length > 0 ? "mb-6 text-muted-foreground" : "sr-only"}
      >
        {searching &&
          (results.length === 1 ? "1 result" : `${results.length} results`)}
      </p>

      {searching ? (
        <ConfessionList
          confessions={results}
          emptyMessage={`No results for “${query.trim()}”`}
        />
      ) : feed.state === "off" ? (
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
      ) : (
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-5 lg:order-2 lg:space-y-10">
            <section aria-label="By how you feel">
              <MoodLinks compact />
            </section>
            <section aria-label="By what you're facing">
              <CategoryLinks compact />
            </section>
          </div>
          <section className="min-w-0 max-w-2xl">
            <h2 className="heading mb-6">Latest</h2>
            <Feed {...feed} />
          </section>
        </div>
      )}
    </>
  );
};

export default Explore;
