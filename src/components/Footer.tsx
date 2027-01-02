import { Link } from "react-router-dom";
import { Garden } from "@/components/Garden";

const linkClass =
  "inline-flex h-11 items-center rounded-md underline-offset-4 hover:underline";

/** The garden, and the small print on its ground. It goes on under the bar of a phone. */
export const Footer = ({ onFeedback }: { onFeedback: () => void }) => (
  <footer className="mt-12 md:mt-20">
    <Garden />
    <div className="relative -mt-px bg-[rgb(var(--garden-earth,var(--garden-ground)))] transition-colors duration-1000 pb-[calc(var(--tabs)+20px)] pt-3 text-white/90 md:pb-8">
      <div className="mx-auto flex max-w-[76rem] flex-wrap justify-center gap-x-6 px-5 md:justify-start md:px-8">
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
    </div>
  </footer>
);
