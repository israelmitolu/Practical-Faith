import { useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { ShareImageDialog } from "@/components/ShareImageDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/sonner";
import { getShareText } from "@/lib/share";
import type { Confession } from "@/lib/types";

export const ShareActions = ({ confession }: { confession: Confession }) => {
  const [copied, setCopied] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getShareText(confession));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Please try again.");
    }
  };

  const shareToWhatsApp = () => {
    const text = encodeURIComponent(getShareText(confession));
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener");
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

  return (
    <>
      <Button variant="ghost" size="icon" aria-label={copied ? "Copied" : "Copy"} onClick={copy}>
        {copied ? <Check /> : <Copy />}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant="ghost" size="icon" aria-label="Share">
            <Share2 />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setImageOpen(true)}>Image</DropdownMenuItem>
          <DropdownMenuItem onClick={shareToWhatsApp}>WhatsApp</DropdownMenuItem>
          {"share" in navigator && (
            <DropdownMenuItem onClick={shareWithDevice}>
              More options
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ShareImageDialog
        open={imageOpen}
        onOpenChange={setImageOpen}
        confession={confession}
        returnTo={trigger}
      />
    </>
  );
};
