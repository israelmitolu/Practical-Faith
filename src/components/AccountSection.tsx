import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useOwnPosts } from "@/hooks/use-posts";
import { deleteAccount, explain, signOut } from "@/lib/account";

const SignedIn = ({ email }: { email: string }) => {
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
    } catch (error) {
      toast.error(explain(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">Account</h2>
      <div className="divide-y rounded-3xl bg-surface px-5">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="min-w-0">
            <p className="font-medium">Signed in</p>
            <p title={email} className="truncate text-sm text-muted-foreground">
              {email}
            </p>
          </div>
          <Button variant="soft" disabled={busy} onClick={handleSignOut}>
            Sign out
          </Button>
        </div>
        {moderator && (
          <div className="flex min-h-16 items-center justify-between gap-4 py-3">
            <p className="font-medium">Posts and feedback</p>
            <Button asChild variant="soft">
              <Link to="/review">Review</Link>
            </Button>
          </div>
        )}
        {confirming ? (
          <div className="py-4">
            <p className="font-medium">Delete your account?</p>
            <p className="mt-1 text-muted-foreground">Everything in it will be permanently deleted.</p>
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
        ) : (
          <div className="flex min-h-16 items-center py-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
              className="min-h-11 rounded-md font-medium text-destructive hover:underline hover:underline-offset-4"
            >
              Delete account
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

/** Opens the one place for signing in, whichever way they do it. */
export const SignInButton = ({
  onSignIn,
  className,
}: {
  onSignIn: () => void;
  className?: string;
}) =>
  useSignInOptions() && (
    <Button variant="outline" onClick={() => onSignIn()} className={className}>
      Sign in
    </Button>
  );

/** The account, in Settings. Signing in is at the top of the profile. */
export const AccountSection = () => {
  const { email } = useAccount();
  return email ? <SignedIn email={email} /> : null;
};
