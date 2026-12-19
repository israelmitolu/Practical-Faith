import { ConfessionGrid } from "@/components/ConfessionGrid";
import { PageHeader } from "@/components/PageHeader";
import { useOwnConfessions } from "@/hooks/use-own-confessions";
import { useTitle } from "@/hooks/use-title";

const Mine = () => {
  useTitle("Your confessions");
  const own = useOwnConfessions();

  return (
    <>
      <PageHeader
        title="Your confessions"
        description="Saved on this device. Only you can see them."
      />
      <ConfessionGrid
        confessions={own.confessions}
        emptyMessage="You haven't written a confession yet. Tap Add to write your first one."
      />
    </>
  );
};

export default Mine;
