import { Link } from "react-router-dom";
import { useTitle } from "@/hooks/use-title";

const NotFound = () => {
  useTitle("Page not found");

  return (
    <div className="py-8">
      <h1 className="mb-6 font-confession text-5xl leading-tight">Page not found</h1>
      <Link to="/explore" className="rounded-md font-medium underline underline-offset-4">
        Explore confessions
      </Link>
    </div>
  );
};

export default NotFound;
