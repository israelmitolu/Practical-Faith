import { useEffect, useState } from "react";
import {
  readConfessedDays,
  subscribeToSaved,
  writeConfessedDays,
} from "@/lib/storage";

/** The days someone has said that day's confession. */
export const useConfessedDays = () => {
  const [days, setDays] = useState(readConfessedDays);

  useEffect(() => subscribeToSaved(() => setDays(readConfessedDays())), []);

  const setConfessed = (day: string, confessed: boolean) => {
    // Read before writing, so another open tab's days are not lost.
    const others = readConfessedDays().filter((d) => d !== day);
    const next = confessed ? [...others, day].sort() : others;
    setDays(next);
    writeConfessedDays(next);
  };

  return { days, setConfessed };
};
