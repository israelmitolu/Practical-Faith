import { useRef, useState, type FormEvent } from "react";
import {
  Bell,
  BellPlus,
  Download,
  ImagePlus,
  MessageSquare,
  Plus,
  Send,
  Shuffle,
  Smartphone,
} from "lucide-react";
import { AccountSection } from "@/components/AccountSection";
import { Avatar } from "@/components/Avatar";
import { PhotoCrop } from "@/components/PhotoCrop";
import { Rule } from "@/components/Rule";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useInstall } from "@/hooks/use-install";
import type { Profile } from "@/hooks/use-profile";
import { randomSeed } from "@/lib/avatar";
import { MAX_ZOOM, openPhoto, toAvatar, type Crop } from "@/lib/photo";
import { cn } from "@/lib/utils";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
  onSignIn: () => void;
  onReminder: () => void;
  onFeedback: () => void;
}

const CHOICES = 10;
const MIDDLE: Crop = { x: 0.5, y: 0.5, zoom: 1 };
const newFaces = (count: number) => Array.from({ length: count }, randomSeed);

/** Mounted only while the dialog is open, so the faces are drawn on demand. */
const ProfileForm = ({ profile, onDone }: { profile: Profile; onDone: () => void }) => {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [faces, setFaces] = useState(() => [profile.avatar, ...newFaces(CHOICES - 1)]);
  /** A photo just chosen, until it's saved or a face is picked instead. */
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [crop, setCrop] = useState(MIDDLE);
  const picker = useRef<HTMLInputElement>(null);

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    try {
      setPhoto(await openPhoto(file, 1200));
      setCrop(MIDDLE);
    } catch {
      toast.error("That photo can't be opened. Please try another.");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const changed = !!photo || name !== profile.name || avatar !== profile.avatar;
    profile.setName(name);
    profile.setAvatar(photo ? toAvatar(photo, crop) : avatar);
    if (changed) toast("Profile saved");
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-5">
      <div className="flex items-center gap-5">
        {photo ? (
          <PhotoCrop photo={photo} crop={crop} onChange={setCrop} className="h-28 w-28 shrink-0" />
        ) : (
          <Avatar avatar={avatar} className="h-28 w-28" />
        )}
        <div className="min-w-0 flex-1">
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
      </div>

      {photo && (
        <input
          type="range"
          aria-label="Zoom"
          min={1}
          max={MAX_ZOOM}
          step={0.02}
          value={crop.zoom}
          onChange={(e) => setCrop({ ...crop, zoom: Number(e.target.value) })}
          className="h-11 w-full accent-primary"
        />
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 px-3"
          onClick={() => picker.current?.click()}
        >
          <ImagePlus />
          Upload photo
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1 px-3"
          onClick={() => setFaces(newFaces(CHOICES))}
        >
          <Shuffle />
          More faces
        </Button>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          aria-label="Choose a photo"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => {
            void handlePhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <div role="group" aria-label="Avatar" className="grid grid-cols-5 gap-2.5">
        {faces.map((face, index) => {
          const chosen = !photo && face === avatar;
          return (
            <button
              key={face}
              type="button"
              aria-label={face === profile.avatar ? "Current avatar" : `Avatar ${index + 1}`}
              aria-pressed={chosen}
              onClick={() => {
                setPhoto(null);
                setAvatar(face);
              }}
              className={cn(
                "rounded-full border-[3px] p-0.5",
                chosen ? "border-primary" : "border-transparent"
              )}
            >
              <Avatar avatar={face} className="aspect-square h-auto w-full" />
            </button>
          );
        })}
      </div>

      <Button type="submit" size="lg" className="w-full">
        Save
      </Button>
    </form>
  );
};

/** Putting the app on the home screen, for as long as it isn't. */
const InstallRow = ({ onOffer }: { onOffer: () => void }) => {
  const { can, ready, offer } = useInstall();
  if (!can) return null;
  return (
    <div className="-mt-2 flex items-center justify-between gap-4">
      <p className="flex items-center gap-3">
        <Smartphone className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        On your home screen
      </p>
      <Button
        variant="outline"
        onClick={() => {
          onOffer();
          offer();
        }}
      >
        {ready ? <Download /> : <Plus />}
        {ready ? "Install" : "Add"}
      </Button>
    </div>
  );
};

export const ProfileDialog = ({
  open,
  onOpenChange,
  profile,
  onSignIn,
  onReminder,
  onFeedback,
}: ProfileDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      aria-describedby={undefined}
      className="sm:max-w-md"
      // Opening the profile isn't always to rename: the name isn't selected, and a phone's
      // keyboard stays down until they tap it.
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).focus();
      }}
    >
      <DialogHeader>
        <DialogTitle>Profile</DialogTitle>
      </DialogHeader>
      <ProfileForm profile={profile} onDone={() => onOpenChange(false)} />
      <Rule seed={4} />
      <div className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-3">
          <Bell className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Daily reminder
        </p>
        <Button variant="outline" onClick={onReminder}>
          <BellPlus />
          Set
        </Button>
      </div>
      <InstallRow onOffer={() => onOpenChange(false)} />
      <div className="-mt-2 flex items-center justify-between gap-4">
        <p className="flex items-center gap-3">
          <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Feedback
        </p>
        <Button variant="outline" onClick={onFeedback}>
          <Send />
          Send
        </Button>
      </div>
      <AccountSection onSignIn={onSignIn} onDone={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);
