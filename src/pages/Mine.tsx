import { ConfessionList } from "@/components/ConfessionList";
import { PageHeader } from "@/components/PageHeader";
import { useApp } from "@/hooks/use-app";
import { useTitle } from "@/hooks/use-title";

const Mine = () => {
  useTitle("Your confessions");
  const { own } = useApp();

  return (
    <>
      <PageHeader
        title="Your confessions"
        description="Saved on this device. Only you can see them."
      />
      <ConfessionList
        confessions={own.confessions}
        emptyMessage="You haven't written a confession yet. Tap Add to write your first one."
      />
    </>
  );
};

export default Mine;
