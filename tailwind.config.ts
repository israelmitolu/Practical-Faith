import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import defaults from "tailwindcss/defaultTheme";

const color = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    // In pixels, so that larger text from Settings has more of the screen, not less: the words
    // grow, and the room around them, the buttons and the pictures stay as they are.
    spacing: Object.fromEntries(
      Object.entries(defaults.spacing).map(([step, size]) => [
        step,
        size.endsWith("rem") ? `${parseFloat(size) * 16}px` : size,
      ])
    ),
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
        gold: color("gold"),
      },
      fontSize: {
        // The smallest text stays readable at the smallest size someone can choose.
        sm: ["max(0.875rem, 11px)", "1.43"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        // Serif is scripture and what people confess. Sans is the app. Both can be changed in
        // Settings, which is why they're variables.
        sans: ["var(--font-app)", "system-ui", "sans-serif"],
        scripture: ["var(--font-scripture)", "Georgia", "serif"],
      },
    },
  },
  plugins: [animate],
} satisfies Config;
