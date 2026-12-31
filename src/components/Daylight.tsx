import type { Design } from "@/lib/picture/design";
import { pictureUrl } from "@/lib/picture/pictures";
import { cn } from "@/lib/utils";

/**
 * The light of a picture on the page around it, from behind the header down to where it
 * runs out. It changes along with the picture. The smallest copy is plenty for a blur.
 */
export const Daylight = ({ designs, shown }: { designs: Design[]; shown: number }) => (
  <div aria-hidden="true" className="daylight">
    {designs.map(({ background }, i) => (
      <img
        key={i}
        src={pictureUrl(background, 1)}
        alt=""
        className={cn(i !== shown && "opacity-0")}
      />
    ))}
  </div>
);
