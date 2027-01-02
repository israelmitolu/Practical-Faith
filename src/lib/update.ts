import { readSetting, writeSetting } from "./storage";

/** What the browser keeps the app with, once it has. */
let registration: ServiceWorkerRegistration | undefined;
export const setRegistration = (found: ServiceWorkerRegistration | undefined) => {
  registration = found;
};

/** Waits for a new version that's on its way, which can take a while to fetch. */
const arrives = (worker: ServiceWorker) =>
  new Promise<boolean>((resolve) => {
    const check = () => {
      if (worker.state === "installed" || worker.state === "activated") resolve(true);
      if (worker.state === "redundant") resolve(false);
    };
    worker.addEventListener("statechange", check);
    check();
  });

export const checkForUpdate = async (): Promise<"latest" | "ready" | "offline"> => {
  if (!navigator.onLine) return "offline";
  // Without it, such as in a private window, every visit gets the newest.
  if (!registration) return "latest";
  try {
    await registration.update();
  } catch {
    return "offline";
  }
  if (registration.waiting) return "ready";
  return registration.installing && (await arrives(registration.installing)) ? "ready" : "latest";
};

/** Read before the app gives a new visitor an avatar. */
const wasHere = readSetting("avatar") !== "";

/** Whether this is the first time a newer version is open, for someone who had an older one. */
export const justUpdated = () => {
  const before = readSetting("build");
  if (before === __BUILD__) return false;
  writeSetting("build", __BUILD__);
  // Versions before this one didn't leave their name.
  return before !== "" || wasHere;
};
