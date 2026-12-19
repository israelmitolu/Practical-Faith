import { useParams } from "react-router-dom";
import { ConfessionGrid } from "@/components/ConfessionGrid";
import { PageHeader } from "@/components/PageHeader";
import { useTitle } from "@/hooks/use-title";
import { getByMood, moodOptions } from "@/lib/data";
import NotFound from "./NotFound";

const MoodPage = () => {
  const { mood } = useParams();
  const match = moodOptions.find((m) => m.value === mood);
  const title = match && `When you feel ${match.label.toLowerCase()}`;
  useTitle(title ?? "Page not found");

  if (!match || !title) return <NotFound />;

  return (
    <>
      <PageHeader
        title={title}
        backTo={{ href: "/explore", label: "Explore" }}
      />
      <ConfessionGrid confessions={getByMood(match.value)} />
    </>
  );
};

export default MoodPage;
