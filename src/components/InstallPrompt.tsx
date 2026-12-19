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
      <h2 className="heading">
        Add to your home screen
      </h2>
      {manual && (
        <p className="mt-2 text-lg text-muted-foreground">
          Tap Share, then “Add to Home Screen”.
        </p>
      )}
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
