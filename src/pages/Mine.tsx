import { ConfessionList } from "@/components/ConfessionList";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useTitle } from "@/hooks/use-title";

const Mine = () => {
  useTitle("Your confessions");
  const { own, openAdd } = useApp();

  return (
    <>
      <PageHeader
        title="Your confessions"
        description="Saved on this device. Only you can see them."
      />
      <ConfessionList
        confessions={own.confessions}
        emptyMessage="This page is yours. What has God said about you?"
      />
      {own.confessions.length === 0 && (
        <Button size="lg" className="mt-6" onClick={openAdd}>
          Write your first one
        </Button>
      )}
    </>
  );
};

export default Mine;
