import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { toast } from "@/components/ui/sonner";
import { justUpdated, setRegistration } from "@/lib/update";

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
      setRegistration(registration);
      // An installed app is rarely reloaded, so look for updates while open.
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, HOUR);
    },
  });

  // Once per version. Kept apart from showing it, since an effect can run twice.
  const [isNew] = useState(justUpdated);
  useEffect(() => {
    if (isNew) toast("You’re on the latest version", { id: "updated", duration: 5000 });
  }, [isNew]);

  useEffect(() => {
    if (!needRefresh) return;
    toast("Update available", {
      id: "update",
      duration: Infinity,
      action: { label: "Update", onClick: () => updateServiceWorker(true) },
    });
  }, [needRefresh, updateServiceWorker]);

  return null;
};
