import "@fontsource/gentium-book-plus/400.css";
import "@fontsource/gentium-book-plus/400-italic.css";
import "@fontsource/gentium-book-plus/700.css";
import "@fontsource-variable/figtree";
import "@fontsource/mynerve/400.css";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { arrive, leaveFormerAddress } from "./lib/address";

// Before anything is drawn, so the app opens with what was brought over.
if (!leaveFormerAddress()) {
  const moved = arrive();
  createRoot(document.getElementById("root")!).render(<App moved={moved} />);
}
