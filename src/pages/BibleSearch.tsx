import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { VerseLink } from "@/components/VerseLink";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/input";
import { useTitle } from "@/hooks/use-title";
import { parseReference, readPassage, type Book, type Chapters } from "@/lib/bible";
import { findWords, loadWhole, passagesOf, termsIn } from "@/lib/study";
import { readSetting } from "@/lib/storage";
import { VERSIONS } from "@/lib/versions";

const PAGE = 30;

/** The words they looked for, in bold. */
const Matched = ({ text, terms }: { text: string; terms: string[] }) => {
  const parts = useMemo(() => passagesOf(text, terms), [text, terms]);
  return parts.map(({ text, matched }, i) =>
    matched ? (
      <b key={i} className="font-bold">
        {text}
      </b>
    ) : (
      text
    )
  );
};

/** Any words, wherever they are in the Bible. */
const BibleSearch = () => {
  useTitle("Search the Bible");
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const asked = useDeferredValue(query.trim());
  // One that comes with the app, since others can't be kept to look through.
  const [version] = useState(
    () => VERSIONS.find(({ id }) => id === readSetting("version")) ?? VERSIONS[0]
  );
  const [books, setBooks] = useState<[Book, Chapters][] | null>();
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    let current = true;
    void loadWhole(version.id).then((found) => current && setBooks(found));
    return () => {
      current = false;
    };
  }, [version, attempt]);

  const terms = useMemo(() => termsIn(asked), [asked]);
  const found = useMemo(() => {
    if (!books || !asked) return [];
    // "John 3:16" typed here still finds it.
    const reference = parseReference(asked);
    const chapters = reference?.first && books.find(([book]) => book === reference.book)?.[1];
    const passage = chapters && readPassage(chapters, reference, version.id);
    if (reference && passage) {
      return [{ reference: { ...reference, first: reference.first! }, text: passage.text }];
    }
    return findWords(books, asked);
  }, [books, asked, version]);

  const handleChange = (value: string) => {
    setQuery(value);
    setLimit(PAGE);
    setParams(value.trim() ? { q: value } : {}, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="mx-auto max-w-[41rem]">
      <PageHeader title="Search the Bible" backTo={{ href: "/bible", label: "Bible" }} />
      <SearchField
        autoFocus={!params.get("q")}
        aria-label="Words to find"
        placeholder="Any words, such as “still waters”"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
      />
      <p role="status" className="mb-4 mt-5 text-muted-foreground">
        {books === undefined
          ? `Getting the ${version.name}…`
          : books === null
            ? "Couldn’t get all of it. Check your connection and try again."
            : !asked
              ? `Every verse of the ${version.name}.`
              : found.length === 0
                ? `Nothing in the ${version.name} has “${asked}”. Try fewer words.`
                : `${found.length === 1 ? "1 verse" : `${found.length.toLocaleString("en-GB")} verses`} in the ${version.name}`}
      </p>
      {books === null && (
        <Button
          onClick={() => {
            setBooks(undefined);
            setAttempt(attempt + 1);
          }}
        >
          Try again
        </Button>
      )}
      <ul>
        {found.slice(0, limit).map(({ reference, text }) => (
          <li key={`${reference.book.slug} ${reference.chapter} ${reference.first}`}>
            <VerseLink reference={reference}>
              <Matched text={text} terms={terms} />
            </VerseLink>
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <Button variant="outline" size="lg" className="mt-6" onClick={() => setLimit(limit + PAGE)}>
          Show more
        </Button>
      )}
    </div>
  );
};

export default BibleSearch;
