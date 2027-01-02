import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: ReactNode;
  /** The address of a picture for the title to sit on. */
  picture?: string;
  /** Something small to go before the title. */
  mark?: ReactNode;
  backTo?: { href: string; label: string };
  /** Something to do, across from the title. */
  action?: ReactNode;
}

export const PageHeader = ({ title, picture, mark, backTo, action }: PageHeaderProps) => (
  <div className="mb-7 md:mb-10">
    {backTo && (
      <Link
        to={backTo.href}
        viewTransition
        className="-ml-2 mb-3 inline-flex h-11 items-center gap-1 rounded-full pl-1.5 pr-3 font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        {backTo.label}
      </Link>
    )}
    {picture ? (
      // It grows out of the tile that opened the page.
      <div
        className="relative isolate flex h-44 items-end overflow-hidden rounded-3xl bg-[#15201b] p-5 text-white md:h-64 md:p-8"
        style={{ viewTransitionName: "page-mark" }}
      >
        <img src={picture} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(0_0_0/0.66),rgb(0_0_0/0.3)_60%,rgb(0_0_0/0.1))]" />
        <h1 className="title">{title}</h1>
      </div>
    ) : (
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {mark && (
            <div className="shrink-0" style={{ viewTransitionName: "page-mark" }}>
              {mark}
            </div>
          )}
          <h1 className="title min-w-0 text-balance">{title}</h1>
        </div>
        {action}
      </div>
    )}
  </div>
);
