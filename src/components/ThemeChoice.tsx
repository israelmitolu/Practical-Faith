import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Segments } from "@/components/ui/choice";

const THEMES = [
  { id: "light", label: <><Sun aria-hidden="true" />Light</> },
  { id: "dark", label: <><Moon aria-hidden="true" />Dark</> },
  { id: "system", label: <><Monitor aria-hidden="true" />Device</> },
];

export const ThemeChoice = () => {
  const { theme = "system", setTheme } = useTheme();
  return <Segments label="Theme" options={THEMES} value={theme} onChange={setTheme} />;
};
