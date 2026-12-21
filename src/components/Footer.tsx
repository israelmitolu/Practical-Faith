import { Link } from "react-router-dom";
import { Garden } from "@/components/Garden";

const linkClass =
  "inline-flex h-11 items-center rounded-md underline-offset-4 hover:text-foreground hover:underline";

/** The garden, and the small print under its ground. */
export const Footer = ({ onFeedback }: { onFeedback: () => void }) => (
  <footer className="mx-auto mt-28 max-w-6xl px-5 md:mt-40 md:px-8">
    <Garden />
    {/* On phones the links wrap before they reach the write button in the corner. */}
    <div className="mt-2 flex flex-wrap gap-x-6 text-muted-foreground max-md:pr-16">
      <Link to="/privacy" className={linkClass}>
        Privacy
      </Link>
      <Link to="/guidelines" className={linkClass}>
        Guidelines
      </Link>
      <button type="button" onClick={onFeedback} className={linkClass}>
        Feedback
      </button>
      <a
        href="https://github.com/israelmitolu/Practical-Faith"
        target="_blank"
        rel="noreferrer"
        className={linkClass}
      >
        GitHub
      </a>
    </div>
  </footer>
);
