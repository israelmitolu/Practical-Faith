import { useState } from "react";
import { BookHeart, Compass, Home, Plus } from "lucide-react";
import { NavLink } from "react-router-dom";
import { AddConfessionDialog } from "@/components/AddConfessionDialog";
import { cn } from "@/lib/utils";

interface BottomNavbarProps {
  onAddConfession: (text: string, categories: string[]) => boolean;
}

const itemClass =
  "flex w-full flex-col items-center gap-0.5 rounded-xl py-1.5 text-sm text-divine-blue transition-colors hover:bg-divine-blue/5";

const links = {
  home: { to: "/", label: "Home", Icon: Home },
  explore: { to: "/explore", label: "Explore", Icon: Compass },
  mine: { to: "/mine", label: "Mine", Icon: BookHeart },
};

const NavItem = ({ to, label, Icon }: (typeof links)[keyof typeof links]) => (
  <li className="flex-1">
    <NavLink to={to} end={to === "/"} className={itemClass}>
      {({ isActive }) => (
        <>
          <span
            className={cn(
              "rounded-full px-4 py-1 transition-colors",
              isActive && "bg-divine-blue text-white"
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className={cn(isActive && "font-semibold")}>{label}</span>
        </>
      )}
    </NavLink>
  </li>
);

export const BottomNavbar = ({ onAddConfession }: BottomNavbarProps) => {
  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-divine-blue/10 bg-white/90 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-md items-center">
          <NavItem {...links.home} />
          <NavItem {...links.explore} />
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className={itemClass}
            >
              <span className="rounded-full px-4 py-1">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              Add
            </button>
          </li>
          <NavItem {...links.mine} />
        </ul>
      </nav>

      <AddConfessionDialog
        open={showAddForm}
        onOpenChange={setShowAddForm}
        onAdd={onAddConfession}
      />
    </>
  );
};
