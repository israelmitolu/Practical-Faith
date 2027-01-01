import { useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider, useTheme } from "next-themes";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/ui/sonner";
import { startAccount } from "@/lib/account";
import { startPosts } from "@/lib/posts";
import { startVerseHearts } from "@/lib/verse-hearts";
import Bible, { BookAddress } from "./pages/Bible";
import BibleSearch from "./pages/BibleSearch";
import CategoryPage from "./pages/CategoryPage";
import Explore from "./pages/Explore";
import Guidelines from "./pages/Guidelines";
import Home from "./pages/Home";
import MoodPage from "./pages/MoodPage";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Profile, { OldAddress } from "./pages/Profile";
import Reader from "./pages/Reader";
import Review from "./pages/Review";
import Settings from "./pages/Settings";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/explore", element: <Explore /> },
      { path: "/explore/:category", element: <CategoryPage /> },
      { path: "/explore/feeling/:mood", element: <MoodPage /> },
      { path: "/bible", element: <Bible /> },
      { path: "/bible/search", element: <BibleSearch /> },
      { path: "/bible/:book", element: <BookAddress /> },
      { path: "/bible/:book/:chapter", element: <Reader /> },
      { path: "/profile", element: <Profile /> },
      { path: "/settings", element: <Settings /> },
      { path: "/mine", element: <OldAddress /> },
      { path: "/privacy", element: <Privacy /> },
      { path: "/guidelines", element: <Guidelines /> },
      { path: "/review", element: <Review /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

/** Colours the browser's own bar to match the page. */
const ThemeColour = () => {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const colour = resolvedTheme === "dark" ? "#0d1210" : "#ffffff";
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", colour));
  }, [resolvedTheme]);
  return null;
};

/** `moved` is true right after coming from the app's old address with saved things. */
const App = ({ moved }: { moved: boolean }) => {
  useEffect(() => {
    if (moved) {
      toast("We've moved to faith.mitolu.dev", {
        description: "If you installed the app, install it again from here.",
        duration: 12_000,
      });
    }
  }, [moved]);

  useEffect(() => {
    startPosts();
    startVerseHearts();
    startAccount((signedIn) => {
      if (signedIn) toast("Signed in");
      else toast.error("Couldn't sign you in. Please try again.");
    });
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      {/* Like the island on an iPhone, one thing at a time, just below the header. See index.css. */}
      <Toaster
        position="top-center"
        visibleToasts={1}
        offset={{ top: "var(--island-top)" }}
        mobileOffset={{
          top: "var(--island-top)",
          left: "0.75rem",
          right: "0.75rem",
        }}
      />
      <ConfirmDialog />
      <UpdatePrompt />
      <RouterProvider router={router} />
      {/* Addresses can hold a search or a sign-in code. Neither is ours to count. */}
      <ThemeColour />
      <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })} />
    </ThemeProvider>
  );
};

export default App;
