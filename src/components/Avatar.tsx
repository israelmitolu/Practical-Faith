import { useMemo } from "react";
import { avatarSvg } from "@/lib/avatar";

/** Someone's face, beside their name. */
export const Avatar = ({ seed }: { seed: string }) => {
  const svg = useMemo(() => avatarSvg(seed), [seed]);
  return (
    <span
      aria-hidden="true"
      className="block h-10 w-10 shrink-0 overflow-hidden rounded-full bg-accent"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};
