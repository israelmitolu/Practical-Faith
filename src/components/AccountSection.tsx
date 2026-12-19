import { useState } from "react";
import { Link } from "react-router-dom";
import { Rule } from "@/components/Rule";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { deleteAccount, explain, signOut } from "@/lib/account";

const STATUS = {
  saved: "Everything is saved to your account.",
  saving: "Saving to your account…",
  waiting: "Some changes aren't saved to your account yet. We'll keep trying.",
};

const linkClass =
  "rounded-sm underline underline-offset-4 decoration-input hover:decoration-foreground disabled:opacity-50";

const SignedIn = ({ onDone }: { onDone: () => void }) => {
  const { email, sync } = useAccount();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleSignOut = async () => {
    setBusy(true);
    try {
      const cleared = await signOut();
      if (cleared) toast.success("Signed out");
      else {
        toast("Signed out", {
          description:
            "Your latest changes couldn't reach your account, so they're still on this device.",
          duration: 10_000,
        });
      }
      onDone();
    } catch (error) {
      toast.error(explain(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      toast.success("Account deleted");
      onDone();
    } catch (error) {
      toast.error(explain(error));
    } finally {
      setBusy(false);
    }
  };

  if (confirming) {
    return (
      <div>
        <p className="font-medium">Delete your account?</p>
        <p className="mt-1 text-muted-foreground">
          This removes everything saved in it, for good. What's on this device stays.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={handleDelete}
            className="bg-destructive text-background hover:bg-destructive/90"
          >
            Delete account
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="break-words font-medium">{email}</p>
      <p role="status" className="mt-1 text-muted-foreground">
        {STATUS[sync]}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button variant="outline" disabled={busy} onClick={handleSignOut}>
          {busy ? "Signing out…" : "Sign out"}
        </Button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(true)}
          className={linkClass}
        >
          Delete account
        </button>
        <Link to="/privacy" onClick={onDone} className={linkClass}>
          Privacy
        </Link>
      </div>
    </div>
  );
};

const SignedOut = ({ onSignIn }: { onSignIn: () => void }) => {
  const options = useSignInOptions();
  if (!options) return null;

  return (
    <>
      <Rule seed={6} />
      <div>
        <p className="-rotate-1 font-hand text-2xl leading-tight">
          New phone? Take your words with you.
        </p>
        <Button variant="outline" className="mt-4" onClick={onSignIn}>
          Sign in
        </Button>
      </div>
    </>
  );
};

/** The account, at the foot of the profile. Shows nothing if signing in isn't possible. */
export const AccountSection = ({
  onSignIn,
  onDone,
}: {
  onSignIn: () => void;
  onDone: () => void;
}) => {
  const { email } = useAccount();
  if (!email) return <SignedOut onSignIn={onSignIn} />;
  return (
    <>
      <Rule seed={6} />
      <SignedIn onDone={onDone} />
    </>
  );
};
