import { NavLink } from "react-router-dom";
import {
  AddIcon,
  ExploreIcon,
  MineIcon,
  TodayIcon,
  type Icon,
} from "@/components/icons";
import { seedFrom, strokePath } from "@/lib/marker";
import { cn } from "@/lib/utils";

const itemClass =
  "group relative isolate flex w-full flex-col items-center gap-0.5 rounded-lg py-1 text-xs font-medium md:h-11 md:flex-row md:px-4 md:text-base";
const iconClass =
  "h-7 w-7 transition-transform duration-200 group-hover:-rotate-6 group-active:scale-90 md:hidden";
const labelClass =
  "decoration-2 underline-offset-4 md:group-hover:underline";

/** The current page, marked in today's ink. */
const Here = ({ label }: { label: string }) => (
  <svg
    viewBox="0 0 80 40"
    preserveAspectRatio="none"
    className="here absolute left-1/2 top-0.5 -z-10 h-8 w-16 -translate-x-1/2 md:inset-x-1.5 md:inset-y-1.5 md:h-8 md:w-[calc(100%-0.75rem)] md:translate-x-0"
    aria-hidden="true"
  >
    <path
      fill="var(--mark)"
      d={strokePath({ from: 3, to: 77, y: 20, height: 34, seed: seedFrom(label) })}
    />
  </svg>
);

const NavItem = ({
  to,
  label,
  Icon,
}: {
  to: string;
  label: string;
  Icon: Icon;
}) => (
  <li className="flex-1 md:flex-none">
    <NavLink to={to} end={to === "/"} className={itemClass}>
      {({ isActive }) => (
        <>
          {isActive && <Here label={label} />}
          <Icon className={iconClass} />
          <span className={cn(labelClass, !isActive && "text-muted-foreground")}>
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
      <NavItem to="/" label="Today" Icon={TodayIcon} />
      <NavItem to="/explore" label="Explore" Icon={ExploreIcon} />
      <li className="flex-1 md:flex-none">
        <button type="button" onClick={onAdd} className={itemClass}>
          <AddIcon className={iconClass} />
          <span className={cn(labelClass, "text-muted-foreground")}>Write</span>
        </button>
      </li>
      <NavItem to="/mine" label="Mine" Icon={MineIcon} />
    </ul>
  </nav>
);
