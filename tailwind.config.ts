import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const color = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: color("border"),
        input: color("input"),
        ring: color("ring"),
        background: color("background"),
        foreground: color("foreground"),
        surface: color("surface"),
        muted: { foreground: color("muted-foreground") },
        primary: {
          DEFAULT: color("primary"),
          foreground: color("primary-foreground"),
        },
        accent: color("accent"),
        destructive: color("destructive"),
        heart: color("heart"),
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        // Gentium is the printed page: confessions and headings. Mynerve is what
        // someone wrote in the margin. Figtree is for everything you press or read.
        sans: ["Figtree Variable", "system-ui", "sans-serif"],
        hand: ["Mynerve", "Gentium Book Plus", "cursive"],
        confession: ["Gentium Book Plus", "Georgia", "serif"],
      },
    },
  },
  plugins: [animate],
} satisfies Config;
