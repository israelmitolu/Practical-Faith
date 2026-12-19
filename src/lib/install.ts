/** Chrome's install event. It is not in TypeScript's DOM types yet. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

let installEvent: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const setInstallEvent = (event: InstallPromptEvent | null) => {
  installEvent = event;
  listeners.forEach((listener) => listener());
};

// Listening starts as soon as this file loads, because the event can fire
// before React has rendered anything.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setInstallEvent(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setInstallEvent(null));
}

export const subscribeToInstall = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const canInstall = () => installEvent !== null;

/** Opens the browser's own install dialog. Each event can be used once. */
export const install = async () => {
  const event = installEvent;
  if (!event) return;
  await event.prompt();
  setInstallEvent(null);
};

const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator && navigator.standalone === true);

/** iPhones and iPads have no install button, only a step in the share menu. */
export const needsManualInstall = () => {
  const isApple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return isApple && !isInstalled();
};
