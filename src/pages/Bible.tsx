import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/input";
import { useTitle } from "@/hooks/use-title";
import NotFound from "@/pages/NotFound";
import {
  addressOf,
  allBooks,
  findBySlug,
  nameOf,
  parseReference,
  type Book,
} from "@/lib/bible";
import { prefersReducedMotion } from "@/lib/motion";
import { readSetting } from "@/lib/storage";
import { cn } from "@/lib/utils";

const FIRST_OF_NEW = allBooks.findIndex(({ slug }) => slug === "matthew");
const TESTAMENTS = [
  { title: "Old Testament", books: allBooks.slice(0, FIRST_OF_NEW) },
  { title: "New Testament", books: allBooks.slice(FIRST_OF_NEW) },
];

/** Goes straight to a verse or chapter, or looks for some words in all of them. */
const GoTo = () => {
  const navigate = useNavigate();
  const [typed, setTyped] = useState("");
  const reference = useMemo(() => parseReference(typed), [typed]);
  const exists = reference && reference.chapter >= 1 && reference.chapter <= reference.book.chapters;
  const words = typed.trim();
  const to = reference
    ? exists
      ? addressOf(reference)
      : undefined
    : words && `/bible/search?q=${encodeURIComponent(words)}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (to) navigate(to);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="max-w-xl">
      <SearchField
        enterKeyHint="go"
        aria-label="Go to a chapter or verse, or search for words"
        placeholder="John 3:16, or any words"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
      />
      <div role="status" className={cn(words && "mt-3")}>
        {to ? (
          <Button asChild>
            <Link to={to}>
              {reference ? `Read ${nameOf(reference)}` : `Search for “${words}”`}
              <ArrowRight />
            </Link>
          </Button>
        ) : (
          reference && (
            <p className="text-muted-foreground">
              {reference.book.name} has {reference.book.chapters}{" "}
              {reference.book.chapters === 1 ? "chapter" : "chapters"}.
            </p>
          )
        )}
      </div>
    </form>
  );
};

/** A book, and its chapters once it's opened. */
const BookItem = ({
  book,
  open,
  onToggle,
}: {
  book: Book;
  open: boolean;
  onToggle: () => void;
}) => {
  const item = useRef<HTMLLIElement>(null);
  const [wasOpen] = useState(open);
  // Coming back from a chapter, they're still at its book.
  useEffect(() => {
    if (wasOpen) item.current?.scrollIntoView({ block: "center" });
  }, [wasOpen]);
  // Opened low on the screen, its chapters would be out of sight.
  useEffect(() => {
    if (!open || wasOpen || !item.current) return;
    if (item.current.getBoundingClientRect().bottom > window.innerHeight * 0.4) {
      const behavior = prefersReducedMotion() ? "auto" : "smooth";
      item.current.scrollIntoView({ block: "start", behavior });
    }
  }, [open, wasOpen]);
  const id = `chapters-${book.slug}`;
  const nameClass =
    "flex h-12 w-full items-center justify-between rounded-xl px-3 text-left text-lg font-medium transition-colors hover:bg-accent/70";

  // Nothing to choose when there's only one.
  if (book.chapters === 1) {
    return (
      <li>
        <Link to={addressOf({ book, chapter: 1 })} className={nameClass}>
          {book.name}
        </Link>
      </li>
    );
  }
  return (
    <>
      <li ref={item} className="scroll-mt-20">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className={cn(nameClass, open && "bg-accent hover:bg-accent")}
        >
          {book.name}
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
      </li>
      {open && (
        <li
          id={id}
          className="col-span-full my-1 rounded-2xl bg-surface p-3 duration-200 animate-in fade-in md:p-4"
        >
          <ul
            aria-label={`Chapters of ${book.name}`}
            className="grid grid-cols-[repeat(auto-fill,minmax(2.9rem,1fr))] gap-1"
          >
            {Array.from({ length: book.chapters }, (_, i) => (
              <li key={i}>
                <Link
                  to={addressOf({ book, chapter: i + 1 })}
                  aria-label={`${book.name} ${i + 1}`}
                  className="flex h-11 items-center justify-center rounded-xl text-lg font-medium tabular-nums hover:bg-accent"
                >
                  {i + 1}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      )}
    </>
  );
};

/** Every book of the Bible, and a way back to where they stopped. */
const Bible = () => {
  useTitle("Read the Bible");
  const [params, setParams] = useSearchParams();
  const opened = params.get("book");
  const [last] = useState(() => parseReference(readSetting("reading").replace(/-/g, " ")));

  return (
    <>
      <PageHeader title="Bible" />
      <div className="mb-12 space-y-4 md:mb-16">
        <GoTo />
        {last && (
          <Link
            to={addressOf(last)}
            className="card flex max-w-xl items-center justify-between gap-4 transition-colors hover:bg-accent"
          >
            <span>
              <span className="block text-muted-foreground">Continue reading</span>
              <span className="mt-0.5 block text-2xl font-semibold tracking-[-0.015em]">
                {nameOf(last)}
              </span>
            </span>
            <ArrowRight className="h-6 w-6 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="space-y-14 md:space-y-20">
        {TESTAMENTS.map(({ title, books }) => (
          <section key={title}>
            <h2 className="heading mb-4 md:mb-6">{title}</h2>
            {/* Dense, so that a row with an open book in it is still filled. */}
            <ul className="-mx-3 grid grid-flow-dense grid-cols-[repeat(auto-fill,minmax(min(calc(10rem/var(--fit,1)),100%),1fr))] gap-x-2 lg:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
              {books.map((book) => (
                <BookItem
                  key={book.slug}
                  book={book}
                  open={opened === book.slug}
                  onToggle={() =>
                    setParams(opened === book.slug ? {} : { book: book.slug }, {
                      replace: true,
                      preventScrollReset: true,
                    })
                  }
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
};

/** An address with a book and no chapter opens the list at that book. */
export const BookAddress = () => {
  const book = findBySlug(useParams().book);
  return book ? <Navigate to={`/bible?book=${book.slug}`} replace /> : <NotFound />;
};

export default Bible;
