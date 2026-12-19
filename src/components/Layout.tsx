import { useState, type CSSProperties } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MainNav } from "@/components/MainNav";
import { ProfileDialog } from "@/components/ProfileDialog";
import { ReminderDialog } from "@/components/ReminderDialog";
import { SignInDialog } from "@/components/SignInDialog";
import { WriteDialog } from "@/components/WriteDialog";
import type { AppContext } from "@/hooks/use-app";
import { usePostNews } from "@/hooks/use-post-news";
import { useProfile } from "@/hooks/use-profile";
import { useToday } from "@/hooks/use-today";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import { getDailyConfession } from "@/lib/data";
import { readSetting, writeSetting } from "@/lib/storage";
import type { UserConfession } from "@/lib/types";

export const Layout = () => {
  const { pathname } = useLocation();
  const own = useUserConfessions();
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [writing, setWriting] = useState<{ open: boolean; confession?: UserConfession }>({
    open: false,
  });
  const [signInOpen, setSignInOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminder, setReminder] = useState(() => readSetting("reminder"));
  const context: AppContext = {
    own,
    profile,
    openProfile: () => setProfileOpen(true),
    openWrite: (confession) => setWriting({ open: true, confession }),
    openSignIn: () => setSignInOpen(true),
    hasReminder: reminder !== "",
    openReminder: () => setReminderOpen(true),
  };

  usePostNews(context.openProfile);

  // Each day has its own ink: the colour of that day's confession.
  useToday();
  const ink = `var(--mark-${getDailyConfession().category})`;

  return (
    <div
      className="min-h-dvh overflow-x-clip pb-28 md:pb-12"
      style={{ "--mark": ink } as CSSProperties}
    >
      <Header
        avatar={profile.avatar}
        onOpenProfile={() => setProfileOpen(true)}
        onAdd={() => context.openWrite()}
      />
      <MainNav
        onAdd={() => context.openWrite()}
        className="fixed inset-x-3 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] isolate z-40 mx-auto max-w-md px-2 py-1.5 md:hidden"
      />
      <main className="mx-auto max-w-6xl px-5 pt-5 md:px-8 md:pt-12">
        <Outlet context={context} />
      </main>
      {pathname === "/" && <Footer />}
      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
        onSignIn={() => {
          setProfileOpen(false);
          setSignInOpen(true);
        }}
        onReminder={() => {
          setProfileOpen(false);
          setReminderOpen(true);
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
      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      <WriteDialog
        open={writing.open}
        confession={writing.confession}
        onOpenChange={(open) => setWriting((current) => ({ ...current, open }))}
        own={own}
        profile={profile}
        onSignIn={context.openSignIn}
      />
      <ScrollRestoration />
    </div>
  );
};
