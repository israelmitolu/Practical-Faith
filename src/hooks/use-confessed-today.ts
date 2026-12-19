import { useState } from "react";
import { readSetting, writeSetting } from "@/lib/storage";

/** Whether the given day's confession has been said. */
export const useConfessedToday = (today: string) => {
  const [confessedOn, setConfessedOn] = useState(() =>
    readSetting("confessedOn")
  );

  const change = (value: boolean) => {
    setConfessedOn(value ? today : "");
    writeSetting("confessedOn", value ? today : "");
  };

  return [confessedOn === today, change] as const;
};
