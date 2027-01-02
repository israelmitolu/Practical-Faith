import { Link } from "react-router-dom";
import { addressOf, nameOf, type Reference } from "@/lib/bible";

/** A passage to go to: where it is, and its words once they're here. */
export const VerseLink = ({
  reference,
  text,
  onOpen,
  children,
}: {
  reference: Reference;
  text?: string;
  onOpen?: () => void;
  /** In place of the plain words. */
  children?: React.ReactNode;
}) => (
  <Link
    to={addressOf(reference)}
    onClick={onOpen}
    className="-mx-3 block rounded-xl px-3 py-3 transition-colors hover:bg-accent/70"
  >
    <span className="block font-semibold">{nameOf(reference)}</span>
    <span className="mt-0.5 line-clamp-4 font-scripture leading-relaxed">
      {children ?? text ?? <span className="block h-6 w-2/3 rounded bg-accent" />}
    </span>
  </Link>
);
