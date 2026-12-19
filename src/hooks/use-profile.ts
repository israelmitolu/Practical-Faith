import { useCallback, useEffect, useState } from "react";
import { randomSeed } from "@/lib/avatar";
import { readSetting, subscribeToSaved, writeSetting } from "@/lib/storage";

/** Everyone gets a face, until they choose one. */
const readAvatar = () => {
  const saved = readSetting("avatar");
  if (saved) return saved;
  const seed = randomSeed();
  writeSetting("avatar", seed);
  return seed;
};

/** The name and avatar someone chose. */
export const useProfile = () => {
  const [name, setNameState] = useState(() => readSetting("name"));
  const [avatar, setAvatarState] = useState(readAvatar);

  useEffect(
    () =>
      subscribeToSaved(() => {
        setNameState(readSetting("name"));
        setAvatarState(readAvatar());
      }),
    []
  );

  const setName = useCallback((value: string) => {
    setNameState(value.trim());
    writeSetting("name", value.trim());
  }, []);

  const setAvatar = useCallback((seed: string) => {
    setAvatarState(seed);
    writeSetting("avatar", seed);
  }, []);

  return { name, avatar, setName, setAvatar };
};

export type Profile = ReturnType<typeof useProfile>;
