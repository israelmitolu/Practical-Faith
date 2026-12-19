import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { MainNav } from "@/components/MainNav";
import { ThemeMenu } from "@/components/ThemeMenu";
import { avatarSvg } from "@/lib/avatar";

interface HeaderProps {
  avatar: string;
  onOpenProfile: () => void;
  onAdd: () => void;
}

export const Header = ({ avatar, onOpenProfile, onAdd }: HeaderProps) => {
  const svg = useMemo(() => avatarSvg(avatar), [avatar]);

  return (
    <header className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 md:h-20">
      <Link
        to="/"
        className="flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight"
      >
        <Logo className="h-6 w-auto text-primary" />
        Practical Faith
      </Link>
      <div className="flex items-center gap-1">
        <MainNav onAdd={onAdd} />
        <ThemeMenu />
        <button
          type="button"
          aria-label="Your profile"
          onClick={onOpenProfile}
          className="h-10 w-10 overflow-hidden rounded-full bg-accent"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </header>
  );
};
