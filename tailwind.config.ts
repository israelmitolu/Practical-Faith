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
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        // Gentium is for the words people say. Everything else is Figtree.
        sans: ["Figtree Variable", "system-ui", "sans-serif"],
        confession: ["Gentium Book Plus", "Georgia", "serif"],
      },
    },
  },
  plugins: [animate],
} satisfies Config;
