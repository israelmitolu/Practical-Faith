import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { prefersReducedMotion } from "@/lib/motion";

const themes = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "Match device", Icon: Monitor },
];

const resolve = (theme: string) =>
  theme === "system"
    ? matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : theme;

/** The edge of a drop of ink, a little uneven, as a polygon around a point. */
const blot = (x: number, y: number, radius: number) => {
  const points = 72;
  return `polygon(${Array.from({ length: points }, (_, i) => {
    const angle = (i / points) * Math.PI * 2;
    // A few soft bulges, fixed, so the shape only grows and never wobbles.
    const r = radius * (1 + 0.06 * Math.sin(3 * angle + 0.6) + 0.035 * Math.sin(7 * angle + 2.1));
    return `${(x + Math.cos(angle) * r).toFixed(1)}px ${(y + Math.sin(angle) * r).toFixed(1)}px`;
  }).join(",")})`;
};

export const ThemeMenu = () => {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const trigger = useRef<HTMLButtonElement>(null);
  // The icon only turns when someone changed the theme, not as the page loads.
  const [turned, setTurned] = useState(false);

  // Colours the browser's own bar to match the page.
  useEffect(() => {
    const color = resolvedTheme === "dark" ? "#12211d" : "#f7f8f4";
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", color));
  }, [resolvedTheme]);

  const handleChange = (next: string) => {
    setTurned(true);
    const root = document.documentElement;
    const target = resolve(next);
    if (
      !document.startViewTransition ||
      prefersReducedMotion() ||
      root.classList.contains(target) ||
      !trigger.current
    ) {
      setTheme(next);
      return;
    }

    const { left, top, width, height } = trigger.current.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.15;

    root.classList.add("theme-wash");
    const wash = document.startViewTransition(() => {
      // Set it here as well as through next-themes, so the new picture is certain to
      // be in the new theme.
      root.classList.remove("light", "dark");
      root.classList.add(target);
      root.style.colorScheme = target;
      flushSync(() => setTheme(next));
    });
    wash.ready
      .then(() =>
        root.animate(
          { clipPath: [blot(x, y, 0), blot(x, y, reach)] },
          {
            duration: 700,
            easing: "cubic-bezier(0.55, 0.05, 0.25, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        )
      )
      .catch(() => {});
    void wash.finished.finally(() => root.classList.remove("theme-wash"));
  };

  const Icon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="ghost" size="icon" aria-label="Theme" tip={false}>
          <Icon key={resolvedTheme} className={turned ? "turn-in" : undefined} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme} onValueChange={handleChange}>
          {themes.map(({ value, label, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
