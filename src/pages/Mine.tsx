import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { UserPen } from "lucide-react";
import { SignInChoices } from "@/components/AccountSection";
import { Avatar } from "@/components/Avatar";
import { ConfessionList } from "@/components/ConfessionList";
import { Filters } from "@/components/Filters";
import { PageHeader } from "@/components/PageHeader";
import { YearWord } from "@/components/YearWord";
import { AddIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { useOwnPosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { useFreshVerseHearts, useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { getByIds } from "@/lib/data";
import { hasNews, markNotesRead } from "@/lib/posts";
import { cn } from "@/lib/utils";

/** Who this is, and whether their confessions go with them. */
const ProfileCard = () => {
  const { profile, openProfile, openSignIn } = useApp();
  const { email, sync } = useAccount();

  return (
    <section aria-label="Your profile" className="-mt-6 mb-10 max-w-xl">
      {/* The button goes under the name when there isn't room beside it. */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-0 flex-[1_1_13rem] items-center gap-4 md:mr-6 md:flex-[0_1_auto]">
          <Avatar avatar={profile.avatar} className="h-14 w-14" />
          <div className="min-w-0 flex-1">
            <p className={cn("truncate font-medium", !profile.name && "text-muted-foreground")}>
              {profile.name || "Add your name"}
            </p>
            <p title={email ?? undefined} className="truncate text-muted-foreground">
              {email ?? "On this device only"}
            </p>
            {email && sync === "waiting" && (
              <p className="text-sm text-muted-foreground">Not synced yet</p>
            )}
          </div>
        </div>
        <Button variant="outline" onClick={openProfile} className="shrink-0">
          <UserPen />
          Edit profile
        </Button>
      </div>
      {!email && <SignInChoices onSignIn={openSignIn} className="mt-5" />}
    </section>
  );
};

const Mine = () => {
  const posts = useOwnPosts();
  const { own, openWrite } = useApp();
  const { email } = useAccount();
  const verses = useVerses();
  const { mine } = useVerseHearts();
  useFreshVerseHearts(!!email);
  const [params, setParams] = useSearchParams();
  const empty = own.confessions.length === 0;
  // Until the verses have loaded, there's no telling which ones the app still has.
  const hearted = verses.length ? getByIds(mine, verses).length : mine.length;
  // Taking back the last one keeps them where they are, with nothing left in the list.
  const show = params.get("show") === "hearted" ? "hearted" : "written";
  const title = show === "hearted" ? "Close to your heart" : "Your confessions";
  useTitle(title);

  // Seeing the page is reading the notes on it.
  useEffect(() => {
    if (show === "written" && hasNews(posts)) markNotesRead();
  }, [posts, show]);

  return (
    <div>
      <PageHeader title={title} />
      <ProfileCard />
      <YearWord on="mine" />
      {(mine.length > 0 || show === "hearted") && (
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
        <ConfessionList
          confessions={getByIds(mine, verses)}
          emptyMessage="Nothing hearted. The ones you heart in Explore are kept here."
          isHearted
        />
      ) : (
        <>
          <ConfessionList
            confessions={own.confessions}
            emptyMessage="What has God said about you?"
          />
          {empty && (
            <Button size="lg" className="mt-6" onClick={() => openWrite()}>
              <AddIcon />
              Write a confession
            </Button>
          )}
        </>
      )}
    </div>
  );
};

export default Mine;
