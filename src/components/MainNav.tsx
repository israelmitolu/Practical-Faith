import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { BookOpen, Compass, House, type LucideIcon } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "@/components/Avatar";
import { Glass } from "@/components/Glass";
import { useOwnPosts } from "@/hooks/use-posts";
import { buzz } from "@/lib/buzz";
import { prefersReducedMotion } from "@/lib/motion";
import { hasNews } from "@/lib/posts";
import { cn } from "@/lib/utils";

const TABS: { to: string; label: string; Icon?: LucideIcon; act?: string }[] = [
  { to: "/", label: "Home", Icon: House, act: "act-hop" },
  { to: "/explore", label: "Explore", Icon: Compass, act: "act-needle" },
  { to: "/bible", label: "Bible", Icon: BookOpen, act: "act-open" },
  { to: "/profile", label: "Profile" },
];

const tabAt = (pathname: string) =>
  TABS.findIndex(({ to }) => (to === "/" ? pathname === to : pathname.startsWith(to)));

/** The pages, along the top of a wide screen. The profile is the avatar beside them. */
export const TopNav = ({ className }: { className?: string }) => (
  <nav aria-label="Main" className={className}>
    <ul className="flex items-center gap-1">
      {TABS.filter(({ Icon }) => Icon).map(({ to, label }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "flex h-10 items-center rounded-full px-4 font-medium transition-colors",
                isActive ? "bg-foreground/[0.08]" : "text-muted-foreground hover:text-foreground"
              )
            }
          >
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

/** Moved this far, a finger on the bar is sliding along it. */
const SLIDE = 6;

/**
 * The bar at the bottom of a phone. Tap a tab, or press anywhere on it and slide: the pill
 * comes along under the finger, and lets go at the tab it's over.
 */
export const TabBar = ({ avatar }: { avatar: string }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const news = hasNews(useOwnPosts());
  const bar = useRef<HTMLUListElement>(null);
  const grip = useRef<{ x: number; sliding: boolean; over: number } | null>(null);
  const slid = useRef(false);
  /** Where the pill is held, in tabs from the left. Null when nobody has it. */
  const [held, setHeld] = useState<number | null>(null);
  const current = tabAt(pathname);
  const over = held === null ? current : Math.round(held);

  const placeOf = (x: number) => {
    const { left, width } = bar.current!.getBoundingClientRect();
    const along = ((x - left) / width) * TABS.length - 0.5;
    return Math.min(TABS.length - 1, Math.max(0, along));
  };

  const handleDown = (e: PointerEvent<HTMLUListElement>) => {
    slid.current = false;
    if (e.button === 0) grip.current = { x: e.clientX, sliding: false, over: current };
  };

  const handleMove = (e: PointerEvent<HTMLUListElement>) => {
    const now = grip.current;
    if (!now) return;
    if (!now.sliding) {
      if (Math.abs(e.clientX - now.x) < SLIDE) return;
      now.sliding = slid.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const place = placeOf(e.clientX);
    if (Math.round(place) !== now.over) {
      now.over = Math.round(place);
      buzz(6);
    }
    setHeld(place);
  };

  const handleUp = () => {
    const now = grip.current;
    grip.current = null;
    setHeld(null);
    if (now?.sliding && now.over !== current) navigate(TABS[now.over].to);
  };

  const handleCancel = () => {
    grip.current = null;
    setHeld(null);
  };

  const handleClick = (e: MouseEvent, to: string) => {
    // It was a slide, which has already gone where it's going.
    if (slid.current) return e.preventDefault();
    if (to === pathname) {
      scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  };

  return (
    <nav aria-label="Main" className="relative isolate min-w-0 flex-1 p-1">
      <Glass />
      <ul
        ref={bar}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleCancel}
        className="relative flex touch-none select-none [-webkit-touch-callout:none]"
      >
        {over >= 0 && (
          <li
            aria-hidden="true"
            data-held={held !== null}
            className={cn("tab-pill absolute inset-y-0 left-0 -z-10 w-1/4", held !== null && "scale-110")}
            style={{ transform: `translateX(${(held ?? current) * 100}%)` }}
          >
            <span
              className={cn(
                "block h-full rounded-full transition-colors duration-200",
                held !== null ? "glass-rim bg-foreground/[0.06]" : "bg-foreground/[0.09]"
              )}
            />
          </li>
        )}
        {TABS.map(({ to, label, Icon, act }, i) => (
          <li key={to} className="min-w-0 flex-1">
            <NavLink
              to={to}
              end={to === "/"}
              draggable={false}
              onClick={(e) => handleClick(e, to)}
              className={cn(
                "relative flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[min(0.6875rem,calc(3.1vw*var(--fit-words,1)))] font-semibold leading-tight transition-colors",
                i === over ? "text-primary" : "text-foreground/80"
              )}
            >
              {Icon ? (
                <Icon
                  // Each does what it is as it's reached: the needle swings, the book opens.
                  className={cn("h-6 w-6", i === over && act)}
                  strokeWidth={i === over ? 2.3 : 1.9}
                  aria-hidden="true"
                />
              ) : (
                <Avatar
                  avatar={avatar}
                  className={cn("h-6 w-6", i === over && "act-nod ring-2 ring-primary")}
                />
              )}
              <span className="max-w-full truncate">{label}</span>
              {to === "/profile" && news && (
                <span className="absolute right-[calc(50%-17.6px)] top-1 h-2.5 w-2.5 rounded-full bg-destructive">
                  <span className="sr-only">, new note</span>
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};
