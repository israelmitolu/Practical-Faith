import { useState } from "react";
import { PenLine } from "lucide-react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallDialog } from "@/components/InstallDialog";
import { Glass } from "@/components/Glass";
import { TabBar } from "@/components/MainNav";
import { ProfileDialog } from "@/components/ProfileDialog";
import { ReminderDialog } from "@/components/ReminderDialog";
import { SignInDialog } from "@/components/SignInDialog";
import { WriteDialog } from "@/components/WriteDialog";
import { YearWordDialog } from "@/components/YearWordDialog";
import type { AppContext } from "@/hooks/use-app";
import { useEntrance } from "@/hooks/use-entrance";
import { usePostNews } from "@/hooks/use-post-news";
import { useProfile } from "@/hooks/use-profile";
import { useScrollState } from "@/hooks/use-scroll-state";
import { useToday } from "@/hooks/use-today";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import { readSetting, writeSetting } from "@/lib/storage";
import type { UserConfession } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Layout = () => {
  const { pathname } = useLocation();
  const own = useUserConfessions();
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [writing, setWriting] = useState<{ open: boolean; confession?: UserConfession }>({
    open: false,
  });
  const [signIn, setSignIn] = useState<{ open: boolean; why?: string }>({ open: false });
  const [reminderOpen, setReminderOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [yearWordOpen, setYearWordOpen] = useState(false);
  const [reminder, setReminder] = useState(() => readSetting("reminder"));
  const context: AppContext = {
    own,
    profile,
    openProfile: () => setProfileOpen(true),
    openWrite: (confession) => setWriting({ open: true, confession }),
    openSignIn: (why) => setSignIn({ open: true, why }),
    hasReminder: reminder !== "",
    openReminder: () => setReminderOpen(true),
    openYearWord: () => setYearWordOpen(true),
    openFeedback: () => setFeedbackOpen(true),
  };

  usePostNews(context.openProfile);

  const isHome = pathname === "/";
  const isReading = /^\/bible\/(?!search)[^/]+\/\d/.test(pathname);
  const { down, near, ending } = useScrollState();
  const page = useEntrance<HTMLElement>();
  // Midnight changes what's here, such as the day's confession.
  useToday();

  return (
    <div className={cn("min-h-dvh overflow-x-clip", !isHome && "pb-[calc(var(--tabs)+24px)]")}>
      <Header
        overPicture={isHome}
        reading={isReading}
        profile={profile}
        onSignIn={() => context.openSignIn()}
        onWrite={() => context.openWrite()}
      />
      {/* While someone reads down a page of the Bible, there's only the page. Over the picture at
          the top of the home page, and the ground at its foot, the glass is dark. */}
      <div
        className={cn(
          "tabs tabs-rise fixed inset-x-3 bottom-[--tabs-at] z-40 mx-auto flex max-w-md gap-2 text-foreground transition-[translate,transform] duration-300 ease-out motion-reduce:transition-none md:hidden",
          isHome && (near || ending) && "dark",
          isReading && down && "[&:not(:focus-within)]:translate-y-[200%]"
        )}
      >
        <TabBar avatar={profile.avatar} />
        {!isReading && (
          <button
            type="button"
            onClick={() => context.openWrite()}
            aria-label="Write a confession"
            className="write relative isolate flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.3,1.6,0.45,1)] active:scale-90"
          >
            <Glass />
            <PenLine className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
      </div>
      {/* What the glass is over. See mirror.ts. */}
      <div id="page" className="flow-root">
        <main
          ref={page}
          className={cn("mx-auto max-w-[76rem] px-5 md:px-8", !isHome && !isReading && "pt-4 md:pt-12")}
        >
          <Outlet context={context} />
        </main>
        {isHome && <Footer onFeedback={context.openFeedback} />}
      </div>
      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
      />
      <ReminderDialog
        open={reminderOpen}
        onOpenChange={setReminderOpen}
        time={reminder}
        onAdd={(time) => {
          setReminder(time);
          writeSetting("reminder", time);
          setReminderOpen(false);
        }}
      />
      <SignInDialog
        open={signIn.open}
        why={signIn.why}
        onOpenChange={(open) => setSignIn((current) => ({ ...current, open }))}
      />
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      <YearWordDialog open={yearWordOpen} onOpenChange={setYearWordOpen} own={own.confessions} />
      <InstallDialog />
      <WriteDialog
        open={writing.open}
        confession={writing.confession}
        onOpenChange={(open) => setWriting((current) => ({ ...current, open }))}
        own={own}
        profile={profile}
        onSignIn={() =>
          context.openSignIn("Sign in to post it. Until then it's saved on this device.")
        }
      />
      <ScrollRestoration />
    </div>
  );
};
