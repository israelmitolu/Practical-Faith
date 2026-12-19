import { useState } from "react";
import { isBuiltIn, type Confession, type UserConfession } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Copy,
  Check,
  Share2,
  Sparkles,
  Trash2,
  Edit2,
  Save,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { CelebrationModal } from "@/components/CelebrationModal";
import { getShareText } from "@/lib/share";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ConfessionCardProps {
  confession: Confession;
  onUpdate?: (id: string, text: string) => boolean;
  onDelete?: (confession: UserConfession) => void;
}

/** A slight tilt of -1, 0 or 1 degrees that stays the same for each confession. */
const getTilt = (id: string) =>
  ([...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3) - 1;

export const ConfessionCard = ({
  confession,
  onUpdate,
  onDelete,
}: ConfessionCardProps) => {
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(confession.text);
  const scripture = isBuiltIn(confession) ? confession.scripture : null;
  const isToday = isBuiltIn(confession) && confession.isToday;

  const shareToWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(getShareText(confession))}`;
    window.open(url, "_blank", "noopener");
  };

  const shareWithDevice = async () => {
    try {
      await navigator.share({
        title: "Practical Faith",
        text: getShareText(confession),
      });
    } catch (error) {
      // Closing the share sheet is a choice, not an error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't share. Please try copying it instead.");
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(getShareText(confession));
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy. Please try again.");
    }
  };

  const handleSave = () => {
    if (!editedText.trim()) {
      toast.error("Confession text cannot be empty");
      return;
    }
    if (!onUpdate?.(confession.id, editedText)) {
      toast.error("Couldn't save. Your browser's storage is full or blocked.");
      return;
    }
    setIsEditing(false);
    toast.success("Confession updated");
  };

  return (
    <>
      <Card
        className="border-divine-blue/20 shadow-md hover:shadow-lg transition-all duration-300 bg-white/80 backdrop-blur-md relative overflow-hidden"
        style={{ transform: `rotate(${getTilt(confession.id)}deg)` }}
      >
        <div className="absolute top-0 right-0 w-20 h-20 bg-divine-gold/10 rounded-bl-full z-0" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-divine-accent/5 rounded-tr-full z-0" />

        {!isBuiltIn(confession) && !isEditing && (
          <div className="absolute top-2 right-2 z-20 flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit confession"
              className="hover:bg-blue-100"
              onClick={() => {
                setEditedText(confession.text);
                setIsEditing(true);
              }}
            >
              <Edit2 className="h-4 w-4 text-divine-blue" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete confession"
              className="hover:bg-red-100"
              onClick={() => onDelete?.(confession)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        )}

        <CardContent className="pt-6 pb-4 px-6 relative z-10">
          {isEditing ? (
            <div className="space-y-2">
              <Textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="font-elegant text-xl text-divine-blue leading-relaxed mb-3 min-h-[100px]"
                placeholder="Enter your confession..."
                aria-label="Confession text"
              />
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleSave}
                  className="bg-divine-blue hover:bg-divine-blue/90"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p
                className={cn(
                  "font-elegant text-xl text-divine-blue leading-relaxed mb-3 whitespace-pre-line break-words",
                  !isBuiltIn(confession) && "pt-6"
                )}
              >
                "{confession.text}"
              </p>
              {scripture && (
                <p className="text-divine-blue/70 text-sm font-display text-base">
                  {scripture}
                </p>
              )}
            </>
          )}
        </CardContent>

        <CardFooter className="px-6 py-4 bg-divine-blue/10 backdrop-blur-sm flex flex-wrap gap-2 justify-between items-center border-t border-divine-light/50">
          {isToday && (
            <Button
              variant="outline"
              size="sm"
              className="border-divine-blue/20 bg-white/50 backdrop-blur-sm text-divine-blue hover:bg-divine-blue/10 h-9 px-3 font-elegant"
              onClick={() => setShowCelebration(true)}
            >
              <Sparkles size={16} />
              <span className="ml-1.5">I've confessed this</span>
            </Button>
          )}

          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              className="border-divine-blue/20 bg-white/50 backdrop-blur-sm text-divine-blue hover:bg-divine-blue/10 h-9 px-3 font-elegant"
              onClick={copyToClipboard}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span className="ml-1.5">{copied ? "Copied" : "Copy"}</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-divine-blue/20 bg-white/50 backdrop-blur-sm text-divine-blue hover:bg-divine-blue/10 h-9 px-3 font-elegant"
                >
                  <Share2 size={16} />
                  <span className="ml-1.5">Share</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="font-elegant bg-white/90 backdrop-blur-md"
              >
                <DropdownMenuItem onClick={shareToWhatsApp}>
                  Share to WhatsApp
                </DropdownMenuItem>
                {"share" in navigator && (
                  <DropdownMenuItem onClick={shareWithDevice}>
                    Share...
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardFooter>
      </Card>

      {isToday && (
        <CelebrationModal
          isOpen={showCelebration}
          onClose={() => setShowCelebration(false)}
          isToday={true}
        />
      )}
    </>
  );
};
