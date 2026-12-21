import { useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, Mail } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { Rule } from "@/components/Rule";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useOwnPosts } from "@/hooks/use-posts";
import { deleteAccount, explain, signOut } from "@/lib/account";
import { cn } from "@/lib/utils";

const linkClass =
  "rounded-sm underline underline-offset-4 decoration-input hover:decoration-foreground disabled:opacity-50";

const SignedIn = ({ onDone }: { onDone: () => void }) => {
  const { email, sync } = useAccount();
  const { moderator } = useOwnPosts();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleSignOut = async () => {
    setBusy(true);
    try {
      const cleared = await signOut();
      toast(
        "Signed out",
        cleared
          ? undefined
          : {
              description: "Some changes hadn't synced. They're still on this device.",
              duration: 10_000,
            }
      );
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
          Everything in it will be permanently deleted.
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
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="break-words font-medium">{email}</p>
      {sync === "waiting" && (
        <p role="status" className="mt-1 text-muted-foreground">
          Not synced yet
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button variant="outline" disabled={busy} onClick={handleSignOut}>
          <LogOut />
          Sign out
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
        {moderator && (
          <Link to="/review" onClick={onDone} className={linkClass}>
            Review posts and feedback
          </Link>
        )}
      </div>
    </div>
  );
};

/** Google first, as most people expect, with email for everyone else. */
export const SignInChoices = ({
  onSignIn,
  className,
}: {
  onSignIn: () => void;
  className?: string;
}) => {
  const options = useSignInOptions();
  if (!options) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", className)}>
      {options.google ? (
        <GoogleButton />
      ) : (
        <Button variant="outline" onClick={onSignIn}>
          <Mail />
          Sign in with email
        </Button>
      )}
      {options.google && options.email && (
        <button type="button" onClick={onSignIn} className={linkClass}>
          Use email instead
        </button>
      )}
    </div>
  );
};

const SignedOut = ({ onSignIn }: { onSignIn: () => void }) => {
  if (!useSignInOptions()) return null;

  return (
    <>
      <Rule seed={6} />
      <div>
        <p>Sync across your devices</p>
        <SignInChoices onSignIn={onSignIn} className="mt-3" />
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
