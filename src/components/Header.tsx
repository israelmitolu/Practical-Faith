import { useEffect } from "react";
import { PenLine } from "lucide-react";
import { Link } from "react-router-dom";
import { SignInButton } from "@/components/AccountSection";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { TopNav } from "@/components/MainNav";
import { StreakButton } from "@/components/StreakButton";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { useOwnPosts } from "@/hooks/use-posts";
import type { Profile } from "@/hooks/use-profile";
import { useScrollState } from "@/hooks/use-scroll-state";
import { hasNews } from "@/lib/posts";
import { cn } from "@/lib/utils";

interface HeaderProps {
  /** On a phone, the home page starts with a picture that goes up behind this. */
  overPicture: boolean;
  /** The Bible has a bar of its own on a phone. */
  reading: boolean;
  profile: Profile;
  onSignIn: () => void;
  onWrite: () => void;
}

export const Header = ({ overPicture, reading, profile, onSignIn, onWrite }: HeaderProps) => {
  const { email } = useAccount();
  const news = hasNews(useOwnPosts());
  const { scrolled, down } = useScrollState();
  // Toasts come out below it while it's there. See index.css.
  useEffect(() => {
    document.documentElement.dataset.header = down ? "away" : "here";
  }, [down]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 h-[--header] pt-[env(safe-area-inset-top)] transition-[transform,background-color,color] duration-300 ease-out motion-reduce:transition-none",
        // Out of the way while reading on a phone. Back as soon as they turn around.
        down && "max-md:[&:not(:focus-within)]:-translate-y-full",
        overPicture && !scrolled
          ? "max-md:text-white max-md:[--gold:236_184_82] md:bg-background/95"
          : "bg-background/90 backdrop-blur-xl",
        reading && "max-md:hidden"
      )}
    >
      <div className="mx-auto flex h-full max-w-[76rem] items-center justify-between gap-4 px-5 md:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-md text-[length:calc(min(1.125rem,5vw)*var(--fit-words,1))] font-semibold tracking-[-0.012em]">
          <Logo className="h-[22px] w-auto shrink-0" />
          <span className="truncate whitespace-nowrap">Practical Faith</span>
        </Link>
        <TopNav className="max-md:hidden" />
        <div className="flex shrink-0 items-center gap-1.5 max-md:-mr-2">
          <StreakButton />
          <Button onClick={onWrite} variant="soft" className="h-10 px-4 max-md:hidden">
            <PenLine />
            Write
          </Button>
          {/* A phone has no room for these here. Both are a tap away on the profile. */}
          {!email && <SignInButton onSignIn={onSignIn} className="h-10 px-4 max-md:hidden" />}
          <Link
            to="/profile"
            aria-label={`Your profile${news ? ", new note" : ""}`}
            className="relative ml-1.5 rounded-full max-md:hidden"
          >
            <Avatar avatar={profile.avatar} />
            {news && (
              <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-destructive ring-2 ring-background" />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};
