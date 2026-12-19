import { useState } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { AddConfessionDialog } from "@/components/AddConfessionDialog";
import { Header } from "@/components/Header";
import { ProfileDialog } from "@/components/ProfileDialog";
import type { AppContext } from "@/hooks/use-app";
import { useProfile } from "@/hooks/use-profile";
import { useUserConfessions } from "@/hooks/use-user-confessions";

export const Layout = () => {
  const own = useUserConfessions();
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const context: AppContext = {
    own,
    profile,
    openProfile: () => setProfileOpen(true),
  };

  return (
    <div className="min-h-dvh pb-32 md:pb-24">
      <Header
        avatar={profile.avatar}
        onOpenProfile={() => setProfileOpen(true)}
        onAdd={() => setAddOpen(true)}
      />
      <main className="mx-auto max-w-5xl px-5 pt-6 md:pt-12">
        <Outlet context={context} />
      </main>
      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
      />
      <AddConfessionDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdd={own.add}
      />
      <ScrollRestoration />
    </div>
  );
};
