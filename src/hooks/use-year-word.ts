import { useCallback, useEffect, useMemo, useState } from "react";
import { useToday } from "./use-today";
import { readSetting, subscribeToSaved, writeSetting } from "@/lib/storage";
import { formatWord, wordOn, type YearWord } from "@/lib/year-word";

/** The word someone has for the year, if any, and which year that is. */
export const useYearWord = () => {
  const today = useToday();
  const [saved, setSaved] = useState(() => readSetting("word"));
  useEffect(() => subscribeToSaved(() => setSaved(readSetting("word"))), []);

  const { word, year, inSeason } = useMemo(() => wordOn(saved, today), [saved, today]);
  const save = useCallback((value: string) => {
    setSaved(value);
    writeSetting("word", value);
  }, []);
  const choose = useCallback(
    (chosen: Omit<YearWord, "year">) => save(formatWord({ ...chosen, year })),
    [save, year]
  );
  const clear = useCallback(() => save(""), [save]);

  return { word, year, inSeason, choose, clear };
};
