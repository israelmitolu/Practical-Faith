import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider } from "next-themes";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { Toaster } from "@/components/ui/sonner";
import CategoryPage from "./pages/CategoryPage";
import Explore from "./pages/Explore";
import Home from "./pages/Home";
import Mine from "./pages/Mine";
import MoodPage from "./pages/MoodPage";
import NotFound from "./pages/NotFound";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/explore", element: <Explore /> },
      { path: "/explore/:category", element: <CategoryPage /> },
      { path: "/explore/feeling/:mood", element: <MoodPage /> },
      { path: "/mine", element: <Mine /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
    <Toaster position="bottom-center" />
    <UpdatePrompt />
    <RouterProvider router={router} />
    <Analytics />
  </ThemeProvider>
);

export default App;
