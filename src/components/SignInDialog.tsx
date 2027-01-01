import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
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
import {
  createAccount,
  explain,
  PASSWORD_LENGTH,
  resendCode,
  sendCode,
  setPassword as savePassword,
  signInWithCode,
  signInWithGoogle,
  signInWithPassword,
} from "@/lib/account";

/** Supabase sends one code a minute to an address. */
const RESEND_AFTER = 60;

/** Where they are. Most people only see the first. */
type Step = { at: "start" } | { at: "code"; email: string; forgot: boolean };

const Problem = ({ children }: { children: string }) => (
  <p role="alert" className="text-destructive">
    {children}
  </p>
);

const PasswordInput = ({
  isNew,
  label = "Password",
  value,
  onChange,
}: {
  isNew: boolean;
  label?: string;
  value: string;
  onChange: (value: string) => void;
}) => {
  const id = useId();
  const [shown, setShown] = useState(false);

  return (
    <div>
      <Label htmlFor={id} className="mb-2 block">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={isNew ? PASSWORD_LENGTH : undefined}
          // The longest that Supabase takes.
          maxLength={72}
          aria-describedby={isNew ? `${id}-hint` : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 pr-12"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          tip={false}
          aria-label={shown ? "Hide password" : "Show password"}
          onClick={() => setShown(!shown)}
          className="absolute right-0.5 top-0.5 text-muted-foreground"
        >
          {shown ? <EyeOff /> : <Eye />}
        </Button>
      </div>
      {isNew && (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
          At least {PASSWORD_LENGTH} characters
        </p>
      )}
    </div>
  );
};

/** Runs something that can fail, and says why if it does. */
const useAttempt = () => {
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
  return { busy, problem, setProblem, attempt };
};

/** The code they've been sent. Someone who forgot their password chooses a new one with it. */
const CodeForm = ({
  email,
  forgot,
  onBack,
  onDone,
}: {
  email: string;
  forgot: boolean;
  onBack: () => void;
  onDone: () => void;
}) => {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  // A code works once. If only the password was refused, they don't need another.
  const [accepted, setAccepted] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER);
  const { busy, problem, setProblem, attempt } = useAttempt();

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void attempt(async () => {
      if (!accepted) await signInWithCode(email, code);
      setAccepted(true);
      if (forgot) await savePassword(password);
      toast("Signed in");
      onDone();
    });
  };

  const handleResend = async () => {
    setProblem("");
    setWait(RESEND_AFTER);
    try {
      await (forgot ? sendCode : resendCode)(email);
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
          disabled={accepted}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="h-14 text-2xl tabular-nums tracking-[0.25em]"
        />
      </div>
      {forgot && (
        <PasswordInput isNew label="New password" value={password} onChange={setPassword} />
      )}
      {problem && <Problem>{problem}</Problem>}
      <Button
        type="submit"
        size="lg"
        disabled={busy || code.length < 6 || (forgot && password.length < PASSWORD_LENGTH)}
        className="w-full"
      >
        {forgot ? "Save and sign in" : "Continue"}
      </Button>
      {!accepted && (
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
      )}
    </form>
  );
};

const SignInForm = ({
  creating,
  onCreating,
  onCode,
  onDone,
}: {
  creating: boolean;
  onCreating: (creating: boolean) => void;
  onCode: (email: string, forgot: boolean) => void;
  onDone: () => void;
}) => {
  const options = useSignInOptions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, problem, setProblem, attempt } = useAttempt();
  const address = email.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void attempt(async () => {
      if (creating) {
        if (await createAccount(address, password)) return onCode(address, false);
      } else {
        try {
          await signInWithPassword(address, password);
        } catch (error) {
          // They left before entering their code, so here's another.
          if ((error as { code?: string })?.code !== "email_not_confirmed") throw error;
          await resendCode(address);
          return onCode(address, false);
        }
      }
      toast("Signed in");
      onDone();
    });
  };

  const handleForgot = () => {
    if (!address) {
      setProblem("Type your email first, and we'll send you a code.");
      return;
    }
    void attempt(async () => {
      await sendCode(address);
      onCode(address, true);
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
        <form onSubmit={handleSubmit} className="space-y-4">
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
          <PasswordInput isNew={creating} value={password} onChange={setPassword} />
          {problem && <Problem>{problem}</Problem>}
          <Button
            type="submit"
            size="lg"
            disabled={busy || !address || password.length < (creating ? PASSWORD_LENGTH : 1)}
            className="w-full"
          >
            {creating ? "Create account" : "Sign in"}
          </Button>
          <div className="flex flex-wrap justify-between gap-x-2">
            <Button
              type="button"
              variant="ghost"
              className="-ml-3 px-3"
              onClick={() => {
                setProblem("");
                onCreating(!creating);
              }}
            >
              {creating ? "I have an account" : "Create an account"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="-mr-3 px-3"
              disabled={busy}
              onClick={handleForgot}
            >
              Forgot password
            </Button>
          </div>
        </form>
      )}
      {!options?.email && problem && <Problem>{problem}</Problem>}
    </div>
  );
};

const DEFAULT_WHY = "Keep your confessions on every device, give hearts and post publicly.";

export const SignInDialog = ({
  open,
  why = DEFAULT_WHY,
  onOpenChange,
}: {
  open: boolean;
  /** What they were about to do. */
  why?: string;
  onOpenChange: (open: boolean) => void;
}) => {
  const [step, setStep] = useState<Step>({ at: "start" });
  const [creating, setCreating] = useState(false);
  const close = () => {
    onOpenChange(false);
    setStep({ at: "start" });
    setCreating(false);
  };

  const title =
    step.at === "code"
      ? step.forgot
        ? "Reset your password"
        : "Check your email"
      : creating
        ? "Create an account"
        : "Sign in";

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {step.at === "code" ? (
              <>
                Enter the code sent to{" "}
                <span className="break-words font-medium text-foreground">{step.email}</span>
                {step.forgot ? ", and choose a new password." : "."}
              </>
            ) : (
              why
            )}
          </DialogDescription>
        </DialogHeader>
        {step.at === "code" ? (
          <CodeForm
            email={step.email}
            forgot={step.forgot}
            onBack={() => setStep({ at: "start" })}
            onDone={close}
          />
        ) : (
          <>
            <SignInForm
              creating={creating}
              onCreating={setCreating}
              onCode={(email, forgot) => setStep({ at: "code", email, forgot })}
              onDone={close}
            />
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
