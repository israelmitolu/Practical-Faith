import type { ReactNode } from "react";
import {
  Bell,
  BellPlus,
  Download,
  MessageSquare,
  Plus,
  Send,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { AccountSection } from "@/components/AccountSection";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useInstall } from "@/hooks/use-install";

const Row = ({
  Icon,
  label,
  children,
}: {
  Icon: LucideIcon;
  label: string;
  children: ReactNode;
}) => (
  <li className="flex items-center justify-between gap-4 py-3">
    <p className="flex min-w-0 items-center gap-3">
      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      {label}
    </p>
    {children}
  </li>
);

/** What's left to choose, at the foot of the profile. */
export const Settings = () => {
  const { openReminder, hasReminder, openFeedback } = useApp();
  const { can, ready, offer } = useInstall();

  return (
    <section aria-labelledby="settings" className="mt-16 max-w-xl md:mt-24">
      <h2 id="settings" className="heading mb-3">
        Settings
      </h2>
      <ul className="mb-6 divide-y divide-foreground/10">
        <Row Icon={Bell} label="Daily reminder">
          <Button variant="outline" onClick={openReminder}>
            <BellPlus />
            {hasReminder ? "Change" : "Set"}
          </Button>
        </Row>
        {can && (
          <Row Icon={Smartphone} label="On your home screen">
            <Button variant="outline" onClick={offer}>
              {ready ? <Download /> : <Plus />}
              {ready ? "Install" : "Add"}
            </Button>
          </Row>
        )}
        <Row Icon={MessageSquare} label="Feedback">
          <Button variant="outline" onClick={openFeedback}>
            <Send />
            Send
          </Button>
        </Row>
      </ul>
      <AccountSection />
    </section>
  );
};
