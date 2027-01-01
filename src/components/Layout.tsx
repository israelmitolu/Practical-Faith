import { useState, type CSSProperties } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallDialog } from "@/components/InstallDialog";
import { MainNav } from "@/components/MainNav";
import { ProfileDialog } from "@/components/ProfileDialog";
import { ReminderDialog } from "@/components/ReminderDialog";
import { SignInDialog } from "@/components/SignInDialog";
import { WriteButton } from "@/components/WriteButton";
import { WriteDialog } from "@/components/WriteDialog";
import { YearWordDialog } from "@/components/YearWordDialog";
import type { AppContext } from "@/hooks/use-app";
import { usePostNews } from "@/hooks/use-post-news";
import { useProfile } from "@/hooks/use-profile";
import { useToday } from "@/hooks/use-today";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import { getDailyConfession } from "@/lib/data";
import { readSetting, writeSetting } from "@/lib/storage";
import type { UserConfession } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Layout = () => {
  const { pathname, search } = useLocation();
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

  // Writing is a tap away on the main pages. Mine with nothing written says it in the
  // page instead.
  const isMain = pathname === "/" || pathname === "/mine" || pathname.startsWith("/explore");
  const saysItInPage =
    pathname === "/mine" && own.confessions.length === 0 && !search.includes("show=hearted");
  const canWrite = isMain && !saysItInPage;

  // Each day has its own ink: the colour of that day's confession.
  useToday();
  const ink = `var(--mark-${getDailyConfession().category})`;

  return (
    <div
      className="min-h-dvh overflow-x-clip pb-28 md:pb-12"
      style={{ "--mark": ink } as CSSProperties}
    >
      <Header
        inDaylight={pathname === "/"}
        avatar={profile.avatar}
        onOpenProfile={() => setProfileOpen(true)}
        onSignIn={() => context.openSignIn()}
      />
      <MainNav
        className="fixed inset-x-3 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] isolate z-40 mx-auto max-w-md px-2 py-1.5 md:hidden"
      />
      {/* Room at the end, so the last thing's buttons aren't under the write button.
          The home page ends with the footer, which has room of its own. */}
      <main
        className={cn(
          "mx-auto max-w-6xl px-5 pt-5 md:px-8 md:pt-12",
          canWrite && pathname !== "/" && "pb-20 md:pb-16"
        )}
      >
        <Outlet context={context} />
      </main>
      {canWrite && <WriteButton onWrite={() => context.openWrite()} />}
      {pathname === "/" && <Footer onFeedback={context.openFeedback} />}
      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
        onSignIn={() => {
          setProfileOpen(false);
          context.openSignIn();
        }}
        onReminder={() => {
          setProfileOpen(false);
          setReminderOpen(true);
        }}
        onFeedback={() => {
          setProfileOpen(false);
          setFeedbackOpen(true);
        }}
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
