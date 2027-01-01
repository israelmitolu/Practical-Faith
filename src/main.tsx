import "./fonts.css";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { arrive, leaveFormerAddress } from "./lib/address";

// Before anything is drawn, so the app opens with what was brought over.
if (!leaveFormerAddress()) {
  const moved = arrive();
  createRoot(document.getElementById("root")!).render(<App moved={moved} />);
}
