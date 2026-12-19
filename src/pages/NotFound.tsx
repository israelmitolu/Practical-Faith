import { Link } from "react-router-dom";
import { useTitle } from "@/hooks/use-title";

const NotFound = () => {
  useTitle("Page not found");

  return (
    <div className="py-8">
      <h1 className="mb-3 font-confession text-5xl leading-tight">Page not found</h1>
      <p className="mb-6 text-lg text-muted-foreground">
        That link doesn't lead anywhere. It may have moved.
      </p>
      <Link to="/explore" className="rounded-md font-medium underline underline-offset-4">
        Explore confessions
      </Link>
    </div>
  );
};

export default NotFound;
