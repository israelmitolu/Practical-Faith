import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  canInstall,
  install,
  needsManualInstall,
  subscribeToInstall,
} from "@/lib/install";
import { readSetting, writeSetting } from "@/lib/storage";

/** Offers to install the app, only where that's possible, until turned down. */
export const InstallPrompt = () => {
  const installable = useSyncExternalStore(subscribeToInstall, canInstall);
  const [manual] = useState(needsManualInstall);
  const [dismissed, setDismissed] = useState(
    () => readSetting("installDismissed") !== ""
  );

  if (dismissed || (!installable && !manual)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    writeSetting("installDismissed", "1");
  };

  return (
    <section className="rounded-2xl bg-accent p-6 md:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">
        Put it on your home screen
      </h2>
      <p className="mt-2 max-w-prose text-lg text-muted-foreground">
        Open today's confession in one tap, even without internet.
        {manual && " Tap the share button, then “Add to Home Screen”."}
      </p>
      <div className="mt-5 flex gap-2">
        {installable && (
          <Button size="lg" onClick={install}>
            Install
          </Button>
        )}
        <Button
          variant="ghost"
          size="lg"
          className={installable ? "" : "-ml-6"}
          onClick={handleDismiss}
        >
          Not now
        </Button>
      </div>
    </section>
  );
};
