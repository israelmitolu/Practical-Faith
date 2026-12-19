import { useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider } from "next-themes";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { toast, Toaster } from "@/components/ui/sonner";
import { startAccount } from "@/lib/account";
import CategoryPage from "./pages/CategoryPage";
import Explore from "./pages/Explore";
import Home from "./pages/Home";
import Mine from "./pages/Mine";
import MoodPage from "./pages/MoodPage";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/explore", element: <Explore /> },
      { path: "/explore/:category", element: <CategoryPage /> },
      { path: "/explore/feeling/:mood", element: <MoodPage /> },
      { path: "/mine", element: <Mine /> },
      { path: "/privacy", element: <Privacy /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

const App = () => {
  useEffect(() => {
    startAccount((signedIn) =>
      signedIn
        ? toast.success("You're signed in")
        : toast.error("Couldn't sign you in. Please try again.")
    );
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      <Toaster position="bottom-center" />
      <UpdatePrompt />
      <RouterProvider router={router} />
      {/* Addresses can hold a search or a sign-in code. Neither is ours to count. */}
      <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })} />
    </ThemeProvider>
  );
};

export default App;
