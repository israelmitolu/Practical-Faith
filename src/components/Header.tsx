import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/Avatar";
import { Glass } from "@/components/Glass";
import { Logo } from "@/components/Logo";
import { MainNav } from "@/components/MainNav";
import { StreakButton } from "@/components/StreakButton";
import { ThemeMenu } from "@/components/ThemeMenu";
import { useScrollState } from "@/hooks/use-scroll-state";
import { cn } from "@/lib/utils";

interface HeaderProps {
  avatar: string;
  onOpenProfile: () => void;
}

export const Header = ({ avatar, onOpenProfile }: HeaderProps) => {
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
        down && "max-md:[&:not(:focus-within)]:-translate-y-full"
      )}
    >
      <div className="pointer-events-auto relative isolate mx-auto flex h-12 max-w-[70rem] items-center justify-between gap-4 px-3 md:h-14 md:px-4">
        <Glass shown={scrolled} />
        <Link to="/" className="flex items-center rounded-md font-confession text-xl">
          <Logo className="h-6 w-auto shrink-0 text-primary" />
          {/* On a phone the name folds away once the page has moved, leaving the heart. */}
          <span
            className={cn(
              "ml-2.5 overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] duration-300 ease-out motion-reduce:transition-none max-md:max-w-[10rem]",
              scrolled && "max-md:ml-0 max-md:max-w-0 max-md:opacity-0"
            )}
          >
            Practical Faith
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <MainNav className="max-md:hidden" />
          <StreakButton />
          <ThemeMenu />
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
