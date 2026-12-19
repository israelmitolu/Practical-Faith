import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: ReactNode;
  /** A drawing to stand beside the title. */
  picture?: ReactNode;
  description?: string;
  backTo?: { href: string; label: string };
}

/** The title, or its picture, grows out of the link that opened the page. */
const opened = { viewTransitionName: "page-mark" };

export const PageHeader = ({
  title,
  picture,
  description,
  backTo,
}: PageHeaderProps) => (
  <div className="mb-12">
    {backTo && (
      <Link
        to={backTo.href}
        viewTransition
        className="group -ml-1 mb-6 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft
          className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        {backTo.label}
      </Link>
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
          picture ? "text-[2.25rem]" : "text-[2.75rem]"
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
    {description && (
      <p className="mt-4 text-lg text-muted-foreground">{description}</p>
    )}
  </div>
);
