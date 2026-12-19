import { useEffect } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { toast } from "@/components/ui/sonner";

const HOUR = 60 * 60 * 1000;

/**
 * Registers the service worker, which makes the app work offline. New versions
 * wait for a tap, so the page never reloads while someone is writing.
 */
export const UpdatePrompt = () => {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      // An installed app is rarely reloaded, so look for updates while open.
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, HOUR);
    },
  });

  useEffect(() => {
    if (!needRefresh) return;
    toast("A new version is ready", {
      id: "update",
      duration: Infinity,
      action: { label: "Update", onClick: () => updateServiceWorker(true) },
    });
  }, [needRefresh, updateServiceWorker]);

  return null;
};
