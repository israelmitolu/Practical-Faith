import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Download,
  Ellipsis,
  EllipsisVertical,
  Link2,
  Menu,
  Plus,
  Share,
  SquarePlus,
} from "lucide-react";
import { DrawnTick } from "@/components/DrawnTick";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import {
  areStepsShown,
  installGuide,
  showSteps,
  subscribeToInstall,
  type InstallGuide,
} from "@/lib/install";

/** A button as it looks on their screen, to find it by. */
const Key = ({ children, label }: { children: ReactNode; label?: string }) => (
  <span className="mx-0.5 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-background px-2 align-middle font-medium shadow-[0_0_0_1px_rgb(var(--foreground)/0.12)] [&_svg]:h-[1.125rem] [&_svg]:w-[1.125rem]">
    {children}
    {label}
  </span>
);

const STEPS: Record<InstallGuide, ReactNode[]> = {
  "ios-safari": [
    <>
      Tap{" "}
      <Key label="Share">
        <Share aria-hidden="true" />
      </Key>{" "}
      at the bottom of Safari (at the top on an iPad). If it isn't there, tap{" "}
      <Key>
        <Ellipsis aria-label="More" />
      </Key>{" "}
      first.
    </>,
    <>
      Scroll down and tap{" "}
      <Key label="Add to Home Screen">
        <SquarePlus aria-hidden="true" />
      </Key>
    </>,
    <>Tap Add. It's on your home screen, like any other app.</>,
  ],
  "ios-other": [
    <>
      Tap{" "}
      <Key label="Share">
        <Share aria-hidden="true" />
      </Key>{" "}
      beside the address bar.
    </>,
    <>
      Tap{" "}
      <Key label="Add to Home Screen">
        <SquarePlus aria-hidden="true" />
      </Key>
      . You may need to scroll, or tap More, to find it.
    </>,
    <>Tap Add. It's on your home screen, like any other app.</>,
  ],
  "android-chrome": [
    <>
      Tap{" "}
      <Key>
        <EllipsisVertical aria-label="Menu" />
      </Key>{" "}
      at the top right of Chrome.
    </>,
    <>
      Tap{" "}
      <Key label="Add to Home screen">
        <SquarePlus aria-hidden="true" />
      </Key>{" "}
      or{" "}
      <Key label="Install app">
        <Download aria-hidden="true" />
      </Key>
    </>,
    <>Tap Install. It's on your home screen, like any other app.</>,
  ],
  "android-samsung": [
    <>
      Tap{" "}
      <Key>
        <Menu aria-label="Menu" />
      </Key>{" "}
      at the bottom right.
    </>,
    <>
      Tap{" "}
      <Key label="Add page to">
        <Plus aria-hidden="true" />
      </Key>
      , then Home screen.
    </>,
    <>Tap Add. It's on your home screen, like any other app.</>,
  ],
  "android-firefox": [
    <>
      Tap{" "}
      <Key>
        <EllipsisVertical aria-label="Menu" />
      </Key>{" "}
      beside the address bar.
    </>,
    <>
      Tap{" "}
      <Key label="Add app to Home screen">
        <SquarePlus aria-hidden="true" />
      </Key>
    </>,
    <>Tap Add. It's on your home screen, like any other app.</>,
  ],
  "android-other": [
    <>
      Open your browser's menu, usually{" "}
      <Key>
        <EllipsisVertical aria-label="Menu" />
      </Key>{" "}
      or{" "}
      <Key>
        <Menu aria-label="Menu" />
      </Key>
    </>,
    <>
      Tap{" "}
      <Key label="Add to Home screen">
        <SquarePlus aria-hidden="true" />
      </Key>{" "}
      or Install.
    </>,
    <>Not there? Open this page in Chrome, where it always is.</>,
  ],
  "in-app": [
    <>
      Tap{" "}
      <Key>
        <EllipsisVertical aria-label="Menu" />
      </Key>{" "}
      or{" "}
      <Key>
        <Ellipsis aria-label="More" />
      </Key>{" "}
      at the top of this screen.
    </>,
    <>Tap Open in browser (or Open in Chrome, or in Safari).</>,
    <>In your browser, tap your picture at the top, then Add beside On your home screen.</>,
  ],
  computer: [
    <>
      Click{" "}
      <Key>
        <Download aria-label="Install" />
      </Key>{" "}
      at the end of the address bar.
    </>,
    <>Click Install.</>,
  ],
};

const INTRO: Partial<Record<InstallGuide, string>> = {
  "in-app":
    "You're reading this inside another app, which can't add things to your home screen. Open it in your own browser first.",
};

/** How to put the app on the home screen of the device it's open on. See useInstall. */
export const InstallDialog = () => {
  const open = useSyncExternalStore(subscribeToInstall, areStepsShown);
  const [guide] = useState(installGuide);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.origin);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={showSteps}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-background shadow-[0_0_0_1px_rgb(var(--foreground)/0.1)]">
            <Logo className="h-7 w-auto text-primary" />
          </span>
          <DialogTitle>Put it on your home screen</DialogTitle>
          <DialogDescription>
            {INTRO[guide] ??
              "It opens like an app, works without internet, and is a tap away each morning."}
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-4">
          {STEPS[guide].map((step, i) => (
            <li key={i} className="flex gap-3.5">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
              >
                {i + 1}
              </span>
              <p className="leading-8">{step}</p>
            </li>
          ))}
        </ol>
        {guide === "in-app" && (
          <Button variant="outline" size="lg" onClick={() => void copy()}>
            {copied ? <DrawnTick /> : <Link2 />}
            {copied ? "Copied. Paste it in your browser" : "Copy the link"}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
};
