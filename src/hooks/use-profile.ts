import { useCallback, useState } from "react";
import { randomSeed } from "@/lib/avatar";
import { readSetting, writeSetting } from "@/lib/storage";

/** The name and avatar someone chose. Kept on their device. */
export const useProfile = () => {
  const [name, setNameState] = useState(() => readSetting("name"));
  const [avatar, setAvatarState] = useState(() => {
    const saved = readSetting("avatar");
    if (saved) return saved;
    const seed = randomSeed();
    writeSetting("avatar", seed);
    return seed;
  });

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
