import { useState, type CSSProperties } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { AddConfessionDialog } from "@/components/AddConfessionDialog";
import { Header } from "@/components/Header";
import { MainNav } from "@/components/MainNav";
import { ProfileDialog } from "@/components/ProfileDialog";
import { ReminderDialog } from "@/components/ReminderDialog";
import { SignInDialog } from "@/components/SignInDialog";
import type { AppContext } from "@/hooks/use-app";
import { useProfile } from "@/hooks/use-profile";
import { useToday } from "@/hooks/use-today";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import { getDailyConfession } from "@/lib/data";
import { readSetting, writeSetting } from "@/lib/storage";

export const Layout = () => {
  const own = useUserConfessions();
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminder, setReminder] = useState(() => readSetting("reminder"));
  const context: AppContext = {
    own,
    profile,
    openProfile: () => setProfileOpen(true),
    openAdd: () => setAddOpen(true),
    openSignIn: () => setSignInOpen(true),
    hasReminder: reminder !== "",
    openReminder: () => setReminderOpen(true),
  };

  // Each day has its own ink: the colour of that day's confession.
  useToday();
  const ink = `var(--mark-${getDailyConfession().category})`;

  return (
    <div
      className="min-h-dvh pb-32 md:pb-24"
      style={{ "--mark": ink } as CSSProperties}
    >
      <Header
        avatar={profile.avatar}
        onOpenProfile={() => setProfileOpen(true)}
        onAdd={() => setAddOpen(true)}
      />
      <MainNav
        onAdd={() => setAddOpen(true)}
        className="fixed inset-x-3 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] isolate z-40 mx-auto max-w-md px-2 py-1.5 md:hidden"
      />
      <main className="mx-auto max-w-6xl px-5 pt-5 md:px-8 md:pt-12">
        <Outlet context={context} />
      </main>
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
      <AddConfessionDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdd={own.add}
      />
      <ScrollRestoration />
    </div>
  );
};
