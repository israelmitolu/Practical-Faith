import { useMemo } from "react";
import { avatarSvg, isPhoto } from "@/lib/avatar";
import { cn } from "@/lib/utils";

/** Someone's face, or their photo. */
export const Avatar = ({ avatar, className }: { avatar: string; className?: string }) => {
  const photo = isPhoto(avatar);
  const svg = useMemo(() => (photo ? "" : avatarSvg(avatar)), [avatar, photo]);
  const shape = cn("block h-10 w-10 shrink-0 overflow-hidden rounded-full bg-accent", className);
  return photo ? (
    <img src={avatar} alt="" className={cn(shape, "object-cover")} />
  ) : (
    <span aria-hidden="true" className={shape} dangerouslySetInnerHTML={{ __html: svg }} />
  );
};
