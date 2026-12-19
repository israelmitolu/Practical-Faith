import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: ReactNode;
  description?: string;
  backTo?: { href: string; label: string };
}

export const PageHeader = ({ title, description, backTo }: PageHeaderProps) => (
  <div className="mb-10">
    {backTo && (
      <Link
        to={backTo.href}
        className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {backTo.label}
      </Link>
    )}
    <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
    {description && (
      <p className="mt-3 text-lg text-muted-foreground">{description}</p>
    )}
  </div>
);
