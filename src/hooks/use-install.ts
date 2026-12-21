import { useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui/sonner";
import {
  canInstall,
  install,
  installGuide,
  isInstalled,
  showSteps,
  subscribeToInstall,
  wasInstalledNow,
} from "@/lib/install";

/**
 * Whether the app can be put on this device's home screen, and `offer`, which does it.
 * Where the browser can install it in one tap, it does. Everywhere else it shows how.
 */
export const useInstall = () => {
  const ready = useSyncExternalStore(subscribeToInstall, canInstall);
  const installedNow = useSyncExternalStore(subscribeToInstall, wasInstalledNow);
  const [guide] = useState(installGuide);
  const [installed] = useState(isInstalled);
  // A computer only has the browser's own button, so there's only an offer when it's ready.
  const can = !installed && !installedNow && (ready || guide !== "computer");

  const offer = () => {
    if (!ready) return showSteps(true);
    void install().then((accepted) => {
      if (accepted) toast("Installed", { description: "Find it on your home screen." });
    });
  };

  return { can, ready, guide, offer };
};
