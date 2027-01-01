import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SignInButton } from "@/components/AccountSection";
import { Avatar } from "@/components/Avatar";
import { Glass } from "@/components/Glass";
import { Logo } from "@/components/Logo";
import { MainNav } from "@/components/MainNav";
import { StreakButton } from "@/components/StreakButton";
import { ThemeMenu } from "@/components/ThemeMenu";
import { useAccount } from "@/hooks/use-account";
import { useScrollState } from "@/hooks/use-scroll-state";
import { cn } from "@/lib/utils";

interface HeaderProps {
  /** The top of the home page has the day's light on it. */
  inDaylight: boolean;
  avatar: string;
  onOpenProfile: () => void;
  onSignIn: () => void;
}

export const Header = ({ inDaylight, avatar, onOpenProfile, onSignIn }: HeaderProps) => {
  const { email } = useAccount();
  const { scrolled, down } = useScrollState();
  // Toasts come out below it while it's there. See index.css.
  useEffect(() => {
    document.documentElement.dataset.header = down ? "away" : "here";
  }, [down]);

  return (
    <header
      className={cn(
        "pointer-events-none sticky top-0 z-40 px-1.5 pt-[calc(0.5rem+env(safe-area-inset-top))] transition-transform duration-300 ease-out motion-reduce:transition-none md:px-4",
        // Out of the way while reading on a phone. Back as soon as they turn around.
        inDaylight && "in-daylight",
        down && "max-md:[&:not(:focus-within)]:-translate-y-full"
      )}
    >
      <div className="pointer-events-auto relative isolate mx-auto flex h-12 max-w-[70rem] items-center justify-between gap-2 px-2.5 sm:gap-4 sm:px-3 md:h-14 md:px-4">
        <Glass shown={scrolled} />
        {/* One line, always: on a phone the name is sized to the screen, so it fits whatever the text size. */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 rounded-md font-confession text-xl max-sm:text-[min(1.25rem,4.7vw)] sm:gap-2.5"
        >
          <Logo className="h-6 w-auto shrink-0 text-primary" />
          <span className="truncate whitespace-nowrap">Practical Faith</span>
        </Link>
        <div className="flex shrink-0 items-center sm:gap-1">
          <MainNav className="max-md:hidden" />
          <StreakButton />
          <ThemeMenu />
          {/* A phone has no room for it here. It's on Mine and in the profile. */}
          {!email && <SignInButton onSignIn={onSignIn} className="mx-2 h-9 px-4 max-md:hidden" />}
          <button
            type="button"
            aria-label="Your profile"
            onClick={onOpenProfile}
            className="rounded-full"
          >
            <Avatar avatar={avatar} />
          </button>
        </div>
      </div>
    </header>
  );
};
