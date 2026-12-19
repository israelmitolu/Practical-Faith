import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: string;
  description?: string;
  backTo?: { href: string; label: string };
}

export const PageHeader = ({ title, description, backTo }: PageHeaderProps) => (
  <div className="mb-8 pt-2">
    {backTo && (
      <Link
        to={backTo.href}
        className="-ml-2 mb-2 inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-sm text-divine-blue hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {backTo.label}
      </Link>
    )}
    <h1 className="text-3xl font-script text-divine-blue">{title}</h1>
    {description && (
      <p className="mt-1 font-elegant text-xl text-divine-blue/80">
        {description}
      </p>
    )}
  </div>
);
