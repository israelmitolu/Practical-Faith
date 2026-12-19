import { Toaster as Sonner } from "@/components/ui/sonner";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { Preloader } from "@/components/Preloader";
import { Analytics } from "@vercel/analytics/react";

const App = () => (
  <MotionConfig reducedMotion="user">
    <Preloader />
    <Sonner position="bottom-center" offset={104} />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
    <Analytics />
  </MotionConfig>
);

export default App;
