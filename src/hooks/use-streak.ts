import { useMemo } from "react";
import { useConfessedDays } from "./use-confessed-days";
import { useToday } from "./use-today";
import { streakOf } from "@/lib/streak";

/** The streak as it stands, kept up to date as days are confessed and pass. */
export const useStreak = () => {
  const { days } = useConfessedDays();
  const today = useToday();
  const streak = useMemo(() => streakOf(days, today), [days, today]);
  return { streak, today, days };
};
