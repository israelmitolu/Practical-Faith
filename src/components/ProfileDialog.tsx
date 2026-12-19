import { useMemo, useState, type FormEvent } from "react";
import { AccountSection } from "@/components/AccountSection";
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
import type { Profile } from "@/hooks/use-profile";
import { avatarSvg, randomSeed } from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
  onSignIn: () => void;
}

const CHOICES = 9;

/** Mounted only while the dialog is open, so the faces are drawn on demand. */
const ProfileForm = ({
  profile,
  onDone,
}: {
  profile: Profile;
  onDone: () => void;
}) => {
  const [name, setName] = useState(profile.name);
  const [seed, setSeed] = useState(profile.avatar);
  const [seeds] = useState(() => [
    profile.avatar,
    ...Array.from({ length: CHOICES }, randomSeed),
  ]);
  const faces = useMemo(
    () => seeds.map((s) => ({ seed: s, svg: avatarSvg(s) })),
    [seeds]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    profile.setName(name);
    profile.setAvatar(seed);
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <Label htmlFor="name" className="mb-2 block">
          Name
        </Label>
        <Input
          id="name"
          autoComplete="given-name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Avatar</legend>
        <div className="grid grid-cols-5 gap-3">
          {faces.map((face, index) => (
            <button
              key={face.seed}
              type="button"
              aria-label={index === 0 ? "Current avatar" : `Avatar ${index}`}
              aria-pressed={face.seed === seed}
              onClick={() => setSeed(face.seed)}
              className={cn(
                "aspect-square overflow-hidden rounded-full border-2 bg-accent",
                face.seed === seed ? "border-primary" : "border-transparent"
              )}
              dangerouslySetInnerHTML={{ __html: face.svg }}
            />
          ))}
        </div>
      </fieldset>
      <Button type="submit" size="lg" className="w-full">
        Save
      </Button>
    </form>
  );
};

export const ProfileDialog = ({
  open,
  onOpenChange,
  profile,
  onSignIn,
}: ProfileDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Your profile</DialogTitle>
        <DialogDescription>
          This is how the app greets you. Other people can't see it.
        </DialogDescription>
      </DialogHeader>
      <ProfileForm profile={profile} onDone={() => onOpenChange(false)} />
      <AccountSection onSignIn={onSignIn} onDone={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);
