import { useEffect, useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { CategoryLinks } from "@/components/CategoryLinks";
import { ConfessionList } from "@/components/ConfessionList";
import { Feed } from "@/components/Feed";
import { MoodLinks } from "@/components/MoodLinks";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/input";
import { useBook } from "@/hooks/use-bible";
import { useApp } from "@/hooks/use-app";
import { usePosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { useVerses } from "@/hooks/use-verses";
import { addressOf, nameOf, parseReference, readPassage, whyMissing } from "@/lib/bible";
import { searchConfessions } from "@/lib/data";
import { exploreTitle } from "@/lib/seo";
import { isBuiltIn } from "@/lib/types";

const Browse = () => (
  <div className="space-y-10">
    <section>
      <h2 className="heading mb-4">Topics</h2>
      <CategoryLinks />
    </section>
    <section>
      <h2 className="heading mb-4">How you feel</h2>
      <MoodLinks />
    </section>
  </div>
);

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

  // A reference, such as "Habakkuk 2:2", finds that verse wherever it is in the Bible.
  const asked = useMemo(() => parseReference(query), [query]);
  const reference = asked?.first ? asked : null;
  const canRead = asked && asked.chapter >= 1 && asked.chapter <= asked.book.chapters;
  const chapters = useBook(reference?.book);
  const passage = reference && chapters ? readPassage(chapters, reference) : undefined;
  const found = searching ? searchConfessions(query, own.confessions, verses) : [];
  // The app's own copy can be hearted, so that one is shown if it says the same.
  const copy = found.find((c) => isBuiltIn(c) && c.text === passage?.text);
  const first = copy ?? passage;
  const results = first ? [first, ...found.filter((c) => c !== first)] : found;
  const nothing = !reference
    ? `No results for “${query.trim()}”`
    : chapters
      ? whyMissing(chapters, reference)
      : chapters === null
        ? `Couldn’t get ${nameOf(reference)}. Check your connection and try again.`
        : `Finding ${nameOf(reference)}…`;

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

      <search className="mb-9 block max-w-xl">
        <SearchField
          aria-label="Search, or type a Bible verse"
          placeholder="Try “peace” or “John 3:16”"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </search>

      <p
        role="status"
        className={results.length > 0 ? "mb-6 text-muted-foreground" : "sr-only"}
      >
        {searching &&
          (results.length === 1 ? "1 result" : `${results.length} results`)}
      </p>

      {canRead && (
        <Button asChild variant="outline" className="mb-9">
          <Link to={addressOf(asked)}>
            <BookOpen />
            Read {nameOf({ book: asked.book, chapter: asked.chapter })}
          </Link>
        </Button>
      )}

      {searching ? (
        <ConfessionList
          confessions={results}
          emptyMessage={nothing}
        />
      ) : feed.state === "off" ? (
        <div className="max-w-2xl">
          <Browse />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div className="min-w-0 lg:order-2">
            <Browse />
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
