import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useSignInOptions } from "@/hooks/use-account";
import { explain, sendCode, signInWithCode, signInWithGoogle } from "@/lib/account";

/** Supabase sends one code a minute to an address. */
const RESEND_AFTER = 60;

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const Problem = ({ children }: { children: string }) => (
  <p role="alert" className="text-destructive">
    {children}
  </p>
);

const CodeForm = ({
  email,
  onBack,
  onDone,
}: {
  email: string;
  onBack: () => void;
  onDone: () => void;
}) => {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [wait, setWait] = useState(RESEND_AFTER);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await signInWithCode(email, code);
      toast.success("You're signed in");
      onDone();
    } catch (error) {
      setProblem(explain(error));
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setProblem("");
    setWait(RESEND_AFTER);
    try {
      await sendCode(email);
      toast.success("Another code is on its way");
    } catch (error) {
      setProblem(explain(error));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <Label htmlFor="code" className="mb-2 block">
          Code
        </Label>
        <Input
          id="code"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="h-14 text-2xl tabular-nums tracking-[0.25em]"
        />
      </div>
      {problem && <Problem>{problem}</Problem>}
      <Button
        type="submit"
        size="lg"
        disabled={busy || code.length < 6}
        className="w-full"
      >
        {busy ? "Checking…" : "Sign in"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" className="-ml-3 px-3" onClick={onBack}>
          Use another email
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="-mr-3 px-3 tabular-nums"
          disabled={wait > 0}
          onClick={handleResend}
        >
          {wait > 0 ? `Send again in ${wait}s` : "Send again"}
        </Button>
      </div>
    </form>
  );
};

const SignInForm = ({ onSent }: { onSent: (email: string) => void }) => {
  const options = useSignInOptions();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      setProblem(explain(error));
      setBusy(false);
    }
  };

  const handleEmail = (e: FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    void attempt(async () => {
      await sendCode(address);
      onSent(address);
    });
  };

  return (
    <div className="space-y-5">
      {options?.google && (
        <Button
          size="lg"
          disabled={busy}
          onClick={() => void attempt(signInWithGoogle)}
          className="w-full border border-[#747775] bg-white text-[#1f1f1f] hover:bg-[#f2f2f2]"
        >
          <GoogleLogo />
          Continue with Google
        </Button>
      )}
      {options?.google && options.email && (
        <p className="text-center text-muted-foreground">or</p>
      )}
      {options?.email && (
        <form onSubmit={handleEmail} className="space-y-4">
          <div>
            <Label htmlFor="email" className="mb-2 block">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
            />
          </div>
          <Button
            type="submit"
            size="lg"
            disabled={busy || !email.trim()}
            className="w-full"
          >
            {busy ? "One moment…" : "Email me a code"}
          </Button>
        </form>
      )}
      {problem && <Problem>{problem}</Problem>}
    </div>
  );
};

export const SignInDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [sentTo, setSentTo] = useState("");
  const close = () => {
    onOpenChange(false);
    setSentTo("");
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{sentTo ? "Check your email" : "Keep your words safe"}</DialogTitle>
          <DialogDescription>
            {sentTo ? (
              <>
                We sent a code to{" "}
                <span className="break-words font-medium text-foreground">{sentTo}</span>.
                It can take a minute.
              </>
            ) : (
              "Sign in, and what you write will be there on your next phone or computer."
            )}
          </DialogDescription>
        </DialogHeader>
        {sentTo ? (
          <CodeForm email={sentTo} onBack={() => setSentTo("")} onDone={close} />
        ) : (
          <>
            <SignInForm onSent={setSentTo} />
            <p className="text-sm text-muted-foreground">
              No password needed.{" "}
              <Link
                to="/privacy"
                onClick={close}
                className="rounded-sm underline underline-offset-4"
              >
                What we keep, and who can see it
              </Link>
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
