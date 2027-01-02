import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { AccountSection } from "@/components/AccountSection";
import { MoodFace } from "@/components/MoodFace";
import { PageHeader } from "@/components/PageHeader";
import { ThemeChoice } from "@/components/ThemeChoice";
import { Button } from "@/components/ui/button";
import { SizeSlider, Switch } from "@/components/ui/choice";
import { useApp } from "@/hooks/use-app";
import { useInstall } from "@/hooks/use-install";
import { useTitle } from "@/hooks/use-title";
import { APP_FONTS, setDisplay, TEXT_RANGE, useDisplay } from "@/lib/display";
import { readSetting } from "@/lib/storage";
import { checkForUpdate } from "@/lib/update";
import { cn } from "@/lib/utils";

const built = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-2 text-lg font-semibold">{title}</h2>
    <div className="divide-y rounded-3xl bg-surface px-5">{children}</div>
  </section>
);

const Row = ({ label, about, children }: { label: string; about?: string; children: ReactNode }) => (
  <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
    <div className="min-w-0">
      <p className="font-medium">{label}</p>
      {about && <p className="text-sm text-muted-foreground">{about}</p>}
    </div>
    {children}
  </div>
);

/**
 * The app changes once the slider's let go, or it would move out from under the finger. Until
 * then there's a line that shows what it'll be.
 */
const TextSize = () => {
  const { size } = useDisplay();
  const [sliding, setSliding] = useState<number | null>(null);
  const value = sliding ?? size;
  return (
    <div className="py-4">
      <p className="flex justify-between gap-4 font-medium">
        Text size
        <span className="font-normal tabular-nums text-muted-foreground">{Math.round(value * 100)}%</span>
      </p>
      <div className="flex h-16 items-center overflow-hidden">
        <p
          aria-hidden="true"
          className="whitespace-nowrap font-scripture leading-none"
          style={{ fontSize: `calc(20px * ${value} * var(--font-scale, 1))` }}
        >
          The Lord is my shepherd
        </p>
      </div>
      <SizeSlider
        label="Text size"
        range={TEXT_RANGE}
        value={value}
        onChange={setSliding}
        onDone={(next) => {
          setSliding(null);
          setDisplay({ size: next });
        }}
      />
    </div>
  );
};

const Doodles = () => {
  const { doodles } = useDisplay();
  return (
    <div className="flex items-center gap-4 py-3">
      <MoodFace mood="joyful" className="w-11 shrink-0" />
      <Switch
        label="Doodles"
        about="Handwritten headings, drawn faces and scribbled days"
        on={doodles}
        onChange={(on) => setDisplay({ doodles: on })}
      />
    </div>
  );
};

/** What each font looks like is how it's chosen. */
const Fonts = () => {
  const { font } = useDisplay();
  return (
    <div className="py-3">
      <p id="app-font" className="font-medium">
        Font
      </p>
      <div role="radiogroup" aria-labelledby="app-font" className="-mx-2 mt-1">
        {APP_FONTS.map(({ id, label, about }) => (
          <label
            key={id}
            data-font={id || "usual"}
            className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl px-2 py-2 font-[family-name:var(--font-app)] hover:bg-accent/70 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
          >
            <span className="min-w-0">
              <span className="block text-lg leading-snug">{label}</span>
              <span className="block text-sm text-muted-foreground">{about}</span>
            </span>
            <input
              type="radio"
              name="app-font"
              checked={id === font}
              onChange={() => setDisplay({ font: id })}
              className="sr-only"
            />
            <Check
              className={cn("h-5 w-5 shrink-0 text-primary", id !== font && "invisible")}
              strokeWidth={2.75}
              aria-hidden="true"
            />
          </label>
        ))}
      </div>
    </div>
  );
};

const Update = () => {
  const [state, setState] = useState<"" | "checking" | "latest" | "ready" | "offline">("");
  const check = async () => {
    setState("checking");
    setState(await checkForUpdate());
  };
  return (
    <Row
      label="Version"
      about={
        {
          "": `From ${built.format(new Date(__BUILT_AT__))}`,
          checking: "Checking…",
          latest: "You’re on the latest version",
          ready: "There’s a new version. Press Update at the top.",
          offline: "Couldn’t check. Are you online?",
        }[state]
      }
    >
      <Button variant="soft" aria-label="Check for updates" disabled={state === "checking"} onClick={() => void check()}>
        Check
      </Button>
    </Row>
  );
};

/** How the app looks and behaves, on this device, and the account. */
const Settings = () => {
  useTitle("Settings");
  const { openReminder, hasReminder, openFeedback } = useApp();
  const { can, ready, offer } = useInstall();
  const reminder = readSetting("reminder");

  return (
    <div className="mx-auto max-w-[41rem]">
      <PageHeader title="Settings" backTo={{ href: "/profile", label: "Profile" }} />
      <div className="space-y-9">
        <Section title="Display">
          <div className="space-y-3 py-4">
            <p className="font-medium">Theme</p>
            <ThemeChoice />
          </div>
          <Doodles />
          <TextSize />
          <Fonts />
        </Section>

        <Section title="App">
          <Row label="Daily reminder" about={hasReminder && reminder ? `At ${reminder}` : undefined}>
            <Button variant="soft" onClick={openReminder}>
              {hasReminder ? "Change" : "Set"}
            </Button>
          </Row>
          {can && (
            <Row label="On your home screen" about="Opens in one tap, and without internet">
              <Button variant="soft" onClick={offer}>
                {ready ? "Install" : "Add"}
              </Button>
            </Row>
          )}
          <Update />
          <Row label="Feedback" about="What’s broken, or missing">
            <Button variant="soft" onClick={openFeedback}>
              Send
            </Button>
          </Row>
        </Section>

        <AccountSection />

        <p className="flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
          <Link to="/privacy" className="link">
            Privacy
          </Link>
          <Link to="/guidelines" className="link">
            Guidelines
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Settings;
