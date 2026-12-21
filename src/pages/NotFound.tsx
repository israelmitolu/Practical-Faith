import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MoodFace } from "@/components/MoodFace";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";

const NotFound = () => {
  useTitle("Page not found");

  // The host sends the app for any address, so tell search engines this one isn't a page.
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return () => robots.remove();
  }, []);

  return (
    <div className="max-w-xl py-4 md:py-10">
      <MoodFace mood="fearful" acting className="mb-6 w-20 md:w-24" />
      <h1 className="font-confession text-[2.125rem] leading-[1.1] md:text-6xl md:leading-[1.1]">
        This page isn't here
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        The link may be old, or mistyped.
      </p>
      <p className="mt-10 -rotate-1 font-hand text-xl leading-snug md:text-2xl">
        But “the word of our God stands forever.”
      </p>
      <p className="mt-1 -rotate-1 font-hand text-lg text-muted-foreground">Isaiah 40:8</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link to="/">Go to today</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/explore">Explore</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
