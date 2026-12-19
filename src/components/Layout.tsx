import { useState, type CSSProperties } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { AddConfessionDialog } from "@/components/AddConfessionDialog";
import { Header } from "@/components/Header";
import { ProfileDialog } from "@/components/ProfileDialog";
import { SignInDialog } from "@/components/SignInDialog";
import type { AppContext } from "@/hooks/use-app";
import { useProfile } from "@/hooks/use-profile";
import { useToday } from "@/hooks/use-today";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import { getDailyConfession } from "@/lib/data";

export const Layout = () => {
  const own = useUserConfessions();
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const context: AppContext = {
    own,
    profile,
    openProfile: () => setProfileOpen(true),
    openAdd: () => setAddOpen(true),
    openSignIn: () => setSignInOpen(true),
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
