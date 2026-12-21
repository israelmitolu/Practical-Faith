import { useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useInstall } from "@/hooks/use-install";
import { useToday } from "@/hooks/use-today";
import { isSnoozed } from "@/lib/install";
import { readSetting, writeSetting } from "@/lib/storage";

/**
 * Offers to put the app on the home screen, wherever that can be done. "Not now" puts it
 * off for a while, not for good.
 */
export const InstallPrompt = () => {
  const { can, ready, offer } = useInstall();
  const today = useToday();
  const [snoozed, setSnoozed] = useState(() => isSnoozed(readSetting("installDismissed"), today));

  if (!can || snoozed) return null;

  const handleSnooze = () => {
    setSnoozed(true);
    writeSetting("installDismissed", today);
  };

  return (
    <section className="flex flex-col gap-5 rounded-[1.75rem] bg-accent p-6 sm:flex-row sm:items-center md:p-8">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.25rem] bg-background shadow-[0_8px_20px_-12px_rgb(var(--foreground)/0.5)]">
        <Logo className="h-8 w-auto text-primary" />
      </span>
      <div>
        <h2 className="heading">Put it on your home screen</h2>
        <p className="mt-1.5 text-lg text-muted-foreground">
          A tap away each morning, and it works without internet.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="lg" onClick={offer}>
            {ready ? <Download /> : <Smartphone />}
            {ready ? "Install" : "Show me how"}
          </Button>
          <Button variant="ghost" size="lg" onClick={handleSnooze}>
            Not now
          </Button>
        </div>
      </div>
    </section>
  );
};
