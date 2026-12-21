/** Chrome's install event. It is not in TypeScript's DOM types yet. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

let installEvent: InstallPromptEvent | null = null;
/** Installed while this page was open, so it's on the home screen now. */
let installedNow = false;
/** Whether the steps for doing it by hand are showing. */
let stepsShown = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

const setInstallEvent = (event: InstallPromptEvent | null) => {
  installEvent = event;
  tell();
};

// Listening starts as soon as this file loads, because the event can fire
// before React has rendered anything.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setInstallEvent(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    installedNow = true;
    setInstallEvent(null);
  });
}

export const subscribeToInstall = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const canInstall = () => installEvent !== null;
export const wasInstalledNow = () => installedNow;

/**
 * Opens the browser's own install dialog, and says whether they went ahead. Each event
 * can be used once.
 */
export const install = async () => {
  const event = installEvent;
  if (!event) return false;
  const { outcome } = await event.prompt();
  setInstallEvent(null);
  return outcome === "accepted";
};

export const areStepsShown = () => stepsShown;
export const showSteps = (shown: boolean) => {
  stepsShown = shown;
  tell();
};

/** Whether this is the installed app, opened from the home screen. */
export const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator && navigator.standalone === true);

/**
 * Which steps put the app on this device's home screen. Browsers inside other apps,
 * such as Instagram's, can't install anything: the page has to be opened in the
 * phone's own browser first.
 */
export type InstallGuide =
  | "ios-safari"
  | "ios-other"
  | "android-chrome"
  | "android-samsung"
  | "android-firefox"
  | "android-other"
  | "in-app"
  | "computer";

export const installGuideFor = (userAgent: string, touchPoints: number): InstallGuide => {
  const ua = userAgent;
  if (
    /Instagram|FBAN|FBAV|FB_IAB|LinkedInApp|Snapchat|TikTok|musical_ly|Bytedance|Line\/|Twitter|WhatsApp/i.test(
      ua
    )
  ) {
    return "in-app";
  }
  // iPads say they're Macs, but Macs don't have touch screens.
  const isApple = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && touchPoints > 1);
  if (isApple) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/.test(ua)) return "android-samsung";
    if (/Firefox/.test(ua)) return "android-firefox";
    // Chrome, and the many browsers built on it that keep its menu.
    if (/Chrome/.test(ua) && !/OPR|Opera|EdgA|UCBrowser|MiuiBrowser|HeyTap|YaBrowser/.test(ua)) {
      return "android-chrome";
    }
    return "android-other";
  }
  return "computer";
};

export const installGuide = () => installGuideFor(navigator.userAgent, navigator.maxTouchPoints);

/** How long "Not now" lasts before the offer comes back. */
export const SNOOZE_DAYS = 14;

/**
 * Whether the offer to install is still put off. `dismissed` is the day "Not now" was
 * pressed. It used to be "1", for good; that counts as long enough ago.
 */
export const isSnoozed = (dismissed: string, today: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dismissed)) return false;
  const days = (Date.parse(today) - Date.parse(dismissed)) / 86_400_000;
  return days < SNOOZE_DAYS;
};
