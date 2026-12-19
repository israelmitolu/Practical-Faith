import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { Filters } from "@/components/Filters";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { useOwnPosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { useFreshVerseHearts, useHeartedList, useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { getByIds } from "@/lib/data";
import { hasNews, markNotesRead } from "@/lib/posts";

/** Offered once there's something worth keeping. */
const SignInOffer = ({ onSignIn }: { onSignIn: () => void }) => {
  if (!useSignInOptions()) return null;
  return (
    <button
      type="button"
      onClick={onSignIn}
      className="-mt-9 mb-9 flex min-h-11 items-center rounded-md text-left font-medium underline underline-offset-4 decoration-input hover:decoration-foreground"
    >
      Sign in to sync
    </button>
  );
};

const Mine = () => {
  const posts = useOwnPosts();
  const { own, openWrite, openSignIn } = useApp();
  const { email } = useAccount();
  const verses = useVerses();
  const { mine } = useVerseHearts();
  const listed = useHeartedList();
  useFreshVerseHearts(!!email);
  const [params, setParams] = useSearchParams();
  const empty = own.confessions.length === 0;
  // Until the verses have loaded, there's no telling which ones the app still has.
  const hearted = verses.length ? getByIds(mine, verses).length : mine.length;
  const show = listed.length > 0 && params.get("show") === "hearted" ? "hearted" : "written";
  const title = show === "hearted" ? "Close to your heart" : "Your confessions";
  useTitle(title);

  // Seeing the page is reading the notes on it.
  useEffect(() => {
    if (show === "written" && hasNews(posts)) markNotesRead();
  }, [posts, show]);

  return (
    <>
      <PageHeader title={title} />
      {!email && !empty && <SignInOffer onSignIn={openSignIn} />}
      {listed.length > 0 && (
        <Filters
          options={[
            { show: "written", label: "Written", count: own.confessions.length },
            { show: "hearted", label: "Hearted", count: hearted },
          ]}
          value={show}
          onChange={(next) =>
            setParams(next === "written" ? {} : { show: next }, {
              replace: true,
              preventScrollReset: true,
            })
          }
        />
      )}
      {show === "hearted" ? (
        <ConfessionList confessions={getByIds(listed, verses)} />
      ) : (
        <>
          <ConfessionList
            confessions={own.confessions}
            emptyMessage="What has God said about you?"
          />
          {empty && (
            <Button size="lg" className="mt-6" onClick={() => openWrite()}>
              Write a confession
            </Button>
          )}
        </>
      )}
    </>
  );
};

export default Mine;
