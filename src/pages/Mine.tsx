import { ConfessionList } from "@/components/ConfessionList";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { useTitle } from "@/hooks/use-title";

/** Offered once there's something worth keeping. */
const SignInOffer = ({ onSignIn }: { onSignIn: () => void }) => {
  if (!useSignInOptions()) return null;
  return (
    <button
      type="button"
      onClick={onSignIn}
      className="-mt-9 mb-9 flex min-h-11 items-center rounded-md text-left font-medium underline underline-offset-4 decoration-input hover:decoration-foreground"
    >
      Sign in to keep them if you change phones
    </button>
  );
};

const Mine = () => {
  useTitle("Your confessions");
  const { own, openAdd, openSignIn } = useApp();
  const { email } = useAccount();
  const empty = own.confessions.length === 0;

  return (
    <>
      <PageHeader
        title="Your confessions"
        description={
          email
            ? "Saved to your account. Other people can't see them."
            : "Saved on this device. Only you can see them."
        }
      />
      {!email && !empty && <SignInOffer onSignIn={openSignIn} />}
      <ConfessionList
        confessions={own.confessions}
        emptyMessage="This page is yours. What has God said about you?"
      />
      {empty && (
        <Button size="lg" className="mt-6" onClick={openAdd}>
          Write your first one
        </Button>
      )}
    </>
  );
};

export default Mine;
