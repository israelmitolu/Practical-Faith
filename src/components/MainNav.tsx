import { NavLink, useLocation } from "react-router-dom";
import { Glass } from "@/components/Glass";
import {
  AddIcon,
  ExploreIcon,
  HomeIcon,
  MineIcon,
  type Icon,
} from "@/components/icons";
import { useOwnPosts } from "@/hooks/use-posts";
import { seedFrom, strokePath } from "@/lib/marker";
import { hasNews } from "@/lib/posts";
import { cn } from "@/lib/utils";

const itemClass =
  "group relative isolate flex w-full flex-col items-center gap-0.5 rounded-lg py-1 text-xs font-medium md:h-11 md:flex-row md:px-4 md:text-base";
const iconClass =
  "h-7 w-7 transition-transform duration-200 group-hover:-rotate-6 group-active:scale-90 md:hidden";
const labelClass =
  "decoration-2 underline-offset-4 md:group-hover:underline";

/** Where each tab is along the bar on phones, so the ink can slide between them. */
const TABS = ["/", "/explore", "", "/mine"];

/** The current page, marked in today's ink. */
const Here = ({ label, className }: { label: string; className: string }) => (
  <svg
    viewBox="0 0 80 40"
    preserveAspectRatio="none"
    className={cn("absolute -z-10 h-8", className)}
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
  news = false,
}: {
  to: string;
  label: string;
  Icon: Icon;
  /** Something there hasn't been read. */
  news?: boolean;
}) => (
  <li className="flex-1 md:flex-none">
    <NavLink to={to} end={to === "/"} className={itemClass}>
      {({ isActive }) => (
        <>
          {isActive && (
            <Here
              label={label}
              className="here inset-x-1.5 inset-y-1.5 w-[calc(100%-0.75rem)] max-md:hidden"
            />
          )}
          <Icon className={iconClass} />
          <span className={cn(labelClass, !isActive && "md:text-muted-foreground")}>
            {label}
          </span>
          {news && (
            <span className="absolute right-[calc(50%-1.1rem)] top-0.5 h-2.5 w-2.5 rounded-full bg-destructive md:right-1.5 md:top-1.5">
              <span className="sr-only">, new note</span>
            </span>
          )}
        </>
      )}
    </NavLink>
  </li>
);

/** Floats along the bottom on phones. `className` picks which of the two this is. */
export const MainNav = ({
  onAdd,
  className,
}: {
  onAdd: () => void;
  className: string;
}) => {
  const { pathname } = useLocation();
  const news = hasNews(useOwnPosts());
  const tab = TABS.findIndex((to) =>
    to.length > 1 ? pathname.startsWith(to) : to === pathname
  );

  return (
    <nav aria-label="Main" className={className}>
      <Glass className="md:hidden" />
      <ul className="relative flex items-center">
        {tab >= 0 && (
          <li
            aria-hidden="true"
            className="nav-ink absolute inset-y-0 left-0 -z-10 flex w-1/4 justify-center md:hidden"
            style={{ transform: `translateX(${tab * 100}%)` }}
          >
            <Here label="tab" className="top-0.5 w-16" />
          </li>
        )}
        <NavItem to="/" label="Home" Icon={HomeIcon} />
        <NavItem to="/explore" label="Explore" Icon={ExploreIcon} />
        <li className="flex-1 md:flex-none">
          <button type="button" onClick={onAdd} className={itemClass}>
            <AddIcon className={iconClass} />
            <span className={cn(labelClass, "md:text-muted-foreground")}>Write</span>
          </button>
        </li>
        <NavItem to="/mine" label="Mine" Icon={MineIcon} news={news} />
      </ul>
    </nav>
  );
};
