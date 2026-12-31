import { lazy, Suspense, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Send } from "lucide-react";
import { Mark } from "@/components/Mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAccount, useSignInOptions } from "@/hooks/use-account";
import { useFeed, useOwnPosts } from "@/hooks/use-posts";
import type { Profile } from "@/hooks/use-profile";
import type { useUserConfessions } from "@/hooks/use-user-confessions";
import { confirm } from "@/lib/confirm";
import { categoriesOf, userCategories } from "@/lib/data";
import { isPublic, setPublic } from "@/lib/posts";
import { plain } from "@/lib/rich-text";
import type { Category, UserConfession } from "@/lib/types";
import { cn } from "@/lib/utils";

const WordsEditor = lazy(() => import("@/components/WordsEditor"));

const LONGEST = 5000;

interface WriteFormProps {
  confession?: UserConfession;
  own: ReturnType<typeof useUserConfessions>;
  profile: Profile;
  /** What was being written when the dialog was last closed. */
  draft: Draft;
  onDraft: (draft: Draft) => void;
  /** Closes the dialog. `saved` is false if they've only gone to read something. */
  onDone: (saved: boolean) => void;
  onSignIn: () => void;
  /** Does something with what was saved, instead of saying that it was. */
  onSaved?: (id: string) => void;
}

interface Draft {
  text: string;
  categories: Category[];
  public: boolean;
}

const EMPTY: Draft = { text: "", categories: [], public: false };

const WhoCanRead = ({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
}) => (
  <div role="radiogroup" aria-label="Who can read it" className="flex gap-1 rounded-full bg-foreground/5 p-1">
    {[false, true].map((option) => (
      <label
        key={String(option)}
        className={cn(
          "flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
          value === option ? "bg-surface shadow-sm" : "text-muted-foreground"
        )}
      >
        <input
          type="radio"
          name="who"
          className="sr-only"
          checked={value === option}
          onChange={() => onChange(option)}
        />
        {option ? "Public" : "Private"}
      </label>
    ))}
  </div>
);

const WriteForm = ({
  confession,
  own,
  profile,
  draft,
  onDraft,
  onDone,
  onSignIn,
  onSaved,
}: WriteFormProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { email } = useAccount();
  const signInOptions = useSignInOptions();
  const feed = useFeed();
  const posts = useOwnPosts();
  const [name, setName] = useState(profile.name);
  const [needsName] = useState(!profile.name);
  const [initial] = useState(draft.text);

  const change = (part: Partial<Draft>) => onDraft({ ...draft, ...part });
  const { text, categories } = draft;
  const toggleCategory = (category: Category) =>
    change({
      categories: categories.includes(category)
        ? categories.filter((c) => c !== category)
        : [...categories, category],
    });

  // A moderator decides about these now.
  const post = confession && posts.posts[confession.id];
  const decided = post?.status === "hidden" || (post?.status === "removed" && !post.note);
  // Offline is fine: it's posted later.
  const postsAreOn = feed.state === "ready" || feed.state === "failed";
  const canPost =
    !decided && (draft.public || (postsAreOn && (!!email || !!signInOptions)));
  const tooLong = text.length > LONGEST;
  const ready = plain(text).trim() && !tooLong && (!draft.public || name.trim());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const id = confession
      ? own.update(confession.id, text, categories) && confession.id
      : own.add(text, categories);
    if (!id) {
      toast.error("Couldn't save. Your browser's storage is full or blocked.");
      return;
    }
    if (draft.public && needsName) profile.setName(name);
    if (canPost) setPublic(id, draft.public);
    onDone(true);
    onSaved?.(id);
    if (draft.public && !email) onSignIn();
    // Posting has its own news.
    else if (confession && !draft.public) toast("Changes saved");
    // On the Mine page it appears in front of them.
    else if (!confession && !onSaved && !draft.public && pathname !== "/mine") {
      toast("Saved", {
        action: { label: "View", onClick: () => navigate("/mine") },
      });
    }
  };

  const [category] = categories;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
      style={{ "--mark": `var(--mark-${category ?? "faith"})` } as CSSProperties}
    >
      {post?.note && (
        <p className="-rotate-[0.5deg] border-l-[3px] border-[var(--mark)] pl-4 font-hand text-lg leading-snug">
          {post.note}
        </p>
      )}
      <div>
        <Suspense fallback={<div className="h-[12.5rem] rounded-xl border border-input bg-surface" />}>
          <WordsEditor text={initial} onChange={(next) => change({ text: next })} />
        </Suspense>
        {text.length > LONGEST * 0.9 && (
          <p
            role="status"
            className={cn("mt-2 text-sm tabular-nums", tooLong ? "text-destructive" : "text-muted-foreground")}
          >
            {text.length.toLocaleString("en")} / {LONGEST.toLocaleString("en")}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="sr-only">Categories</legend>
        <div className="-mx-1.5 flex flex-wrap gap-x-1">
          {userCategories.map(({ value, label }) => {
            const selected = categories.includes(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCategory(value)}
                className="h-11 rounded-md px-1.5 text-lg font-medium hover:underline hover:underline-offset-4"
              >
                {selected ? (
                  <Mark category={value} drawn>
                    {label}
                  </Mark>
                ) : (
                  <span className="px-[0.22em]">{label}</span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {canPost && (
        <WhoCanRead value={draft.public} onChange={(value) => change({ public: value })} />
      )}

      {draft.public && needsName && (
        <div>
          <Label htmlFor="author" className="mb-2 block">
            Your name
          </Label>
          <Input
            id="author"
            autoComplete="name"
            maxLength={60}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      )}

      <div>
        {canPost && draft.public && (
          <p className="mb-3 text-center text-sm text-muted-foreground">
            By posting you agree to the{" "}
            <Link
              to="/guidelines"
              onClick={() => onDone(false)}
              className="rounded-sm underline underline-offset-4"
            >
              guidelines
            </Link>
          </p>
        )}
        <Button type="submit" size="lg" disabled={!ready} className="w-full">
          {draft.public && !(confession && isPublic(posts, confession.id)) ? (
            <>
              <Send />
              Post
            </>
          ) : (
            "Save"
          )}
        </Button>
      </div>
    </form>
  );
};

type FormProps = Omit<WriteFormProps, "draft" | "onDraft">;

const sameDraft = (a: Draft, b: Draft) =>
  a.text === b.text &&
  a.public === b.public &&
  a.categories.length === b.categories.length &&
  a.categories.every((category) => b.categories.includes(category));

/**
 * Changes to something already saved. Closing the dialog forgets them, so `onChanged`
 * says whether there are any, for asking first.
 */
const EditForm = ({
  onChanged,
  ...props
}: FormProps & { confession: UserConfession; onChanged: (changed: boolean) => void }) => {
  const { confession } = props;
  const posts = useOwnPosts();
  const [saved] = useState<Draft>(() => ({
    text: confession.text,
    categories: categoriesOf(confession).map((c) => c.value),
    // One that came back is usually being changed to post it again.
    public: isPublic(posts, confession.id) || !!posts.posts[confession.id]?.note,
  }));
  const [draft, setDraft] = useState(saved);
  const handleDraft = (next: Draft) => {
    setDraft(next);
    onChanged(!sameDraft(next, saved));
  };
  return <WriteForm {...props} draft={draft} onDraft={handleDraft} />;
};

export const WriteDialog = ({
  open,
  onOpenChange,
  confession,
  ...rest
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What to edit. Nothing means something new. */
  confession?: UserConfession;
} & Pick<FormProps, "own" | "profile" | "onSignIn" | "onSaved">) => {
  // Something new is kept if the dialog is closed by accident.
  const [draft, setDraft] = useState(EMPTY);
  // Changes to something saved aren't, so closing asks first.
  const changed = useRef(false);
  const close = () => {
    changed.current = false;
    onOpenChange(false);
  };

  const handleOpenChange = async (next: boolean) => {
    if (next || !changed.current) return onOpenChange(next);
    const discard = await confirm({
      title: "Discard your changes?",
      description: "What you've changed here won't be saved.",
      yes: "Discard",
      no: "Keep editing",
      destructive: true,
    });
    if (discard) close();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => void handleOpenChange(next)}>
      <DialogContent
        aria-describedby={undefined}
        className="sm:max-w-lg"
        // The editor takes the focus itself, once it has loaded.
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{confession ? "Edit" : "Write something"}</DialogTitle>
        </DialogHeader>
        {confession ? (
          <EditForm
            {...rest}
            confession={confession}
            onDone={close}
            onChanged={(isChanged) => (changed.current = isChanged)}
          />
        ) : (
          <WriteForm
            {...rest}
            draft={draft}
            onDraft={setDraft}
            onDone={(saved) => {
              if (saved) setDraft(EMPTY);
              close();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
