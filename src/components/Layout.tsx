import { Outlet, ScrollRestoration } from "react-router-dom";
import { BackgroundPattern } from "@/components/BackgroundPattern";
import { BottomNavbar } from "@/components/BottomNavbar";
import { Header } from "@/components/Header";
import { useUserConfessions } from "@/hooks/use-user-confessions";

export const Layout = () => {
  const own = useUserConfessions();

  return (
    <div className="min-h-screen bg-divine-light/30 pb-32">
      <BackgroundPattern />
      <Header />
      <main className="max-w-5xl mx-auto px-4">
        <Outlet context={own} />
      </main>
      <BottomNavbar onAddConfession={own.add} />
      <ScrollRestoration />
    </div>
  );
};
