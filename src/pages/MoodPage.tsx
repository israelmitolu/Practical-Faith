import { useParams } from "react-router-dom";
import { ConfessionList } from "@/components/ConfessionList";
import { MoodFace } from "@/components/MoodFace";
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
        picture={<MoodFace mood={match.value} acting className="w-24 md:w-28" />}
        backTo={{ href: "/explore", label: "Explore" }}
      />
      <ConfessionList confessions={getByMood(match.value)} />
    </>
  );
};

export default MoodPage;
