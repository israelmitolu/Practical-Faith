import { useState } from "react";
import { Check } from "lucide-react";
import ConfettiExplosion from "react-confetti-explosion";
import { Mark } from "@/components/Mark";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { useConfessedToday } from "@/hooks/use-confessed-today";
import type { BuiltInConfession } from "@/lib/types";

const CONFETTI = ["#ffdd57", "#a9dbf7", "#a8e3a1", "#ffafa0", "#ddbdf5"];

/**
 * Today's words, large enough to read aloud from a phone on a table. Saying them
 * is marked the way a Bible is: the highlighter runs across the lines.
 */
export const TodaysConfession = ({
  today,
  confession,
}: {
  today: string;
  confession: BuiltInConfession;
}) => {
  const [confessed, setConfessed] = useConfessedToday(today);
  const [celebrating, setCelebrating] = useState(false);

  const handleClick = () => {
    setConfessed(!confessed);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCelebrating(!confessed && !reducedMotion);
  };

  return (
    <div>
      <p className="max-w-4xl text-pretty font-confession text-[clamp(2rem,1.1rem+4vw,3.75rem)] leading-[1.22]">
        <Mark category={confession.category} marked={confessed}>
          {confession.text}
        </Mark>
      </p>
      <p className="mt-5 text-muted-foreground">{confession.scripture}</p>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Button size="lg" aria-pressed={confessed} onClick={handleClick}>
          {confessed && <Check />}
          I've confessed this
        </Button>
        {celebrating && (
          <ConfettiExplosion
            force={0.7}
            duration={2800}
            particleCount={120}
            width={1200}
            colors={CONFETTI}
            onComplete={() => setCelebrating(false)}
          />
        )}
        <ShareActions confession={confession} />
      </div>

      <p role="status" className="mt-4 min-h-6">
        {confessed && "Gloryyy! You've confessed God's word today. 🙌"}
      </p>
    </div>
  );
};
