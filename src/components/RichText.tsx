import type { CSSProperties, ReactNode } from "react";
import { categoriesOf } from "@/lib/data";
import { parse, type Span } from "@/lib/rich-text";
import type { Confession } from "@/lib/types";
import { cn } from "@/lib/utils";

const Styled = ({ text, bold, italic, marked }: Span) => {
  let words: ReactNode = text;
  if (italic) words = <em>{words}</em>;
  if (bold) words = <strong>{words}</strong>;
  return marked ? <mark className="marked">{words}</mark> : <>{words}</>;
};

/** A confession as it was written, highlighted in its category's colour. */
export const RichText = ({
  confession,
  className,
}: {
  confession: Confession;
  className?: string;
}) => {
  const [category] = categoriesOf(confession);
  return (
    <div
      className={cn("rich-text", className)}
      style={{ "--mark": `var(--mark-${category?.value ?? "faith"})` } as CSSProperties}
    >
      {parse(confession.text).map(({ heading, spans }, i) => {
        const words = spans.map((span, j) => <Styled key={j} {...span} />);
        if (heading) return <h3 key={i}>{words}</h3>;
        return <p key={i}>{words.length ? words : <br />}</p>;
      })}
    </div>
  );
};
