import { useEffect, useRef, useState, type CSSProperties } from "react";
import { buzz } from "@/lib/buzz";
import { middleOf, party } from "@/lib/celebrate";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

const WISH = "Happy New Year";
/** How long it's up for, and when the party popper goes off. */
const UP = 3400;
const POP = 750;

/** Said once each time the app is opened, and not whenever someone comes back to this page. */
let said = false;

/** Words that turn over a letter at a time, like the board at a station. */
const Turning = ({ text, shown, onPop }: { text: string; shown: boolean; onPop?: () => void }) => {
  let nth = 0;
  return (
    <span data-shown={shown} className="turning col-start-1 row-start-1">
      {text.split(" ").map((word, i) => (
        <span key={i}>
          <span className="whitespace-nowrap">
            {[...word].map((letter, j) => (
              <span key={j} className="letter" style={{ "--nth": nth++ } as CSSProperties}>
                {letter}
              </span>
            ))}
          </span>{" "}
        </span>
      ))}
      <span className="letter" style={{ "--nth": nth } as CSSProperties}>
        {onPop ? (
          <button type="button" tabIndex={-1} onClick={onPop} className="popper -m-2 p-2">
            🎉
          </button>
        ) : (
          <span className="popper">🎉</span>
        )}
      </span>
    </span>
  );
};

/** The time of day, which in the first week of the year comes after a happy new year. */
export const Greeting = ({ usual, name, newYear }: { usual: string; name: string; newYear: boolean }) => {
  const [still] = useState(prefersReducedMotion);
  const [wishing, setWishing] = useState(newYear && !said);
  const line = useRef<HTMLSpanElement>(null);
  const to = name && `, ${name}`;

  useEffect(() => {
    if (!wishing || still) return;
    const popper = () => line.current?.querySelector(".popper");
    const pop = setTimeout(() => {
      const at = popper();
      // Nobody to see it, if they've already scrolled on.
      if (at && at.getBoundingClientRect().bottom > 0) party(middleOf(at));
    }, POP);
    const done = setTimeout(() => {
      said = true;
      setWishing(false);
    }, UP);
    return () => {
      clearTimeout(pop);
      clearTimeout(done);
    };
  }, [wishing, still]);

  if (!newYear) return <>{usual + to}</>;
  if (still) return <>{`${WISH}${to} 🎉`}</>;
  return (
    <>
      <span className="sr-only">{`${WISH}. ${usual}${to}`}</span>
      <span ref={line} aria-hidden="true" className={cn("grid", wishing && "wishing")}>
        <Turning text={WISH + to} shown={wishing} />
        <Turning
          text={usual + to}
          shown={!wishing}
          onPop={() => {
            buzz(12);
            setWishing(true);
          }}
        />
      </span>
    </>
  );
};
