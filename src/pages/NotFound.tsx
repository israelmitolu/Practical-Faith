import { Link } from "react-router-dom";
import { useTitle } from "@/hooks/use-title";

const NotFound = () => {
  useTitle("Page not found");

  return (
    <div className="py-16 text-center text-divine-blue">
      <h1 className="mb-2 text-3xl font-script">Page not found</h1>
      <p className="mb-6 font-elegant text-xl">
        That link doesn't lead anywhere. It may have moved.
      </p>
      <Link to="/explore" className="rounded-md px-2 py-2 underline">
        Explore confessions
      </Link>
    </div>
  );
};

export default NotFound;
