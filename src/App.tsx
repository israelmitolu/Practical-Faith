import { Analytics } from "@vercel/analytics/react";
import { MotionConfig } from "framer-motion";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Preloader } from "@/components/Preloader";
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
  <MotionConfig reducedMotion="user">
    <Preloader />
    <Toaster position="bottom-center" offset={104} />
    <RouterProvider router={router} />
    <Analytics />
  </MotionConfig>
);

export default App;
