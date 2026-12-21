import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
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
      toast("Signed in");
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
      toast.success("Code sent");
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
        Sign in
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" className="-ml-3 px-3" onClick={onBack}>
          Change email
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="-mr-3 px-3 tabular-nums"
          disabled={wait > 0}
          onClick={handleResend}
        >
          {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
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
        <GoogleButton
          size="lg"
          disabled={busy}
          onClick={() => void attempt(signInWithGoogle)}
          className="w-full"
        />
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
            <Mail />
            Email me a code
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
          <DialogTitle>{sentTo ? "Check your email" : "Sign in"}</DialogTitle>
          <DialogDescription>
            {sentTo ? (
              <>
                Enter the code sent to{" "}
                <span className="break-words font-medium text-foreground">{sentTo}</span>.
              </>
            ) : (
              "Sync your confessions across your devices."
            )}
          </DialogDescription>
        </DialogHeader>
        {sentTo ? (
          <CodeForm email={sentTo} onBack={() => setSentTo("")} onDone={close} />
        ) : (
          <>
            <SignInForm onSent={setSentTo} />
            <Link
              to="/privacy"
              onClick={close}
              className="justify-self-center rounded-sm text-sm text-muted-foreground underline underline-offset-4"
            >
              Privacy
            </Link>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
