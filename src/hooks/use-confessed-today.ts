import { useState } from "react";
import { readSetting, writeSetting } from "@/lib/storage";

/** The reader's own calendar day, such as "2026-12-19". */
const today = () => new Date().toLocaleDateString("en-CA");

/** Whether today's confession has been said. Starts fresh each day. */
export const useConfessedToday = () => {
  const [confessed, setConfessed] = useState(
    () => readSetting("confessedOn") === today()
  );

  const change = (value: boolean) => {
    setConfessed(value);
    writeSetting("confessedOn", value ? today() : "");
  };

  return [confessed, change] as const;
};
