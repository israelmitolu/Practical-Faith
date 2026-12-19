import { Link } from "react-router-dom";
import { Garden } from "@/components/Garden";

const linkClass =
  "inline-flex h-11 items-center rounded-md underline-offset-4 hover:text-foreground hover:underline";

/** The garden, and the small print under its ground. */
export const Footer = () => (
  <footer className="mx-auto mt-16 max-w-6xl px-5 md:mt-24 md:px-8">
    <Garden />
    <div className="mt-2 flex gap-x-6 text-muted-foreground">
      <Link to="/privacy" className={linkClass}>
        Privacy
      </Link>
      <Link to="/guidelines" className={linkClass}>
        Guidelines
      </Link>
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
