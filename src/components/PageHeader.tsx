import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: ReactNode;
  /** A drawing to stand beside the title. */
  picture?: ReactNode;
  backTo?: { href: string; label: string };
  /** Something to choose, across from the way back. */
  choice?: ReactNode;
}

/** The title, or its picture, grows out of the link that opened the page. */
const opened = { viewTransitionName: "page-mark" };

export const PageHeader = ({
  title,
  picture,
  backTo,
  choice,
}: PageHeaderProps) => (
  <div className="mb-12">
    {backTo && (
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          to={backTo.href}
          viewTransition
          className="group -ml-1 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft
            className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          {backTo.label}
        </Link>
        {choice}
      </div>
    )}
    <div className="flex items-center gap-5 md:gap-7">
      {picture && (
        <span className="shrink-0" style={opened}>
          {picture}
        </span>
      )}
      <h1
        className={cn(
          "font-confession leading-[1.1] md:text-6xl md:leading-[1.1]",
          picture ? "text-[1.75rem]" : "text-[2.125rem]"
        )}
      >
        <span
          className="inline-block"
          style={backTo && !picture ? opened : undefined}
        >
          {title}
        </span>
      </h1>
    </div>
  </div>
);
