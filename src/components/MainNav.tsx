import { BookHeart, Compass, Home, Plus, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const itemClass =
  "group flex w-full flex-col items-center gap-0.5 rounded-lg py-1 text-xs font-medium md:h-10 md:flex-row md:px-4 md:text-base md:hover:bg-accent";
const iconClass =
  "rounded-full px-4 py-1 transition-colors group-hover:bg-accent md:hidden";

const NavItem = ({
  to,
  label,
  Icon,
}: {
  to: string;
  label: string;
  Icon: LucideIcon;
}) => (
  <li className="flex-1 md:flex-none">
    <NavLink to={to} end={to === "/"} className={itemClass}>
      {({ isActive }) => (
        <>
          <span
            className={cn(
              iconClass,
              isActive &&
                "bg-primary text-primary-foreground group-hover:bg-primary"
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span
            className={cn(
              "decoration-2 underline-offset-8",
              isActive ? "md:underline" : "text-muted-foreground"
            )}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  </li>
);

/** Along the bottom on phones, in the header on wider screens. */
export const MainNav = ({ onAdd }: { onAdd: () => void }) => (
  <nav
    aria-label="Main"
    className="fixed inset-x-0 bottom-0 z-40 border-t bg-background px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-transparent md:p-0"
  >
    <ul className="mx-auto flex max-w-md items-center md:max-w-none">
      <NavItem to="/" label="Home" Icon={Home} />
      <NavItem to="/explore" label="Explore" Icon={Compass} />
      <li className="flex-1 md:order-last md:ml-2 md:flex-none">
        <button type="button" onClick={onAdd} className={itemClass}>
          <span className={iconClass}>
            <Plus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-muted-foreground">Add</span>
        </button>
      </li>
      <NavItem to="/mine" label="Mine" Icon={BookHeart} />
    </ul>
  </nav>
);
