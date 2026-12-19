import { useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { PictureDialog } from "@/components/PictureDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/sonner";
import { useCopy } from "@/hooks/use-copy";
import { getShareText } from "@/lib/share";
import type { Confession } from "@/lib/types";

export const ShareActions = ({ confession }: { confession: Confession }) => {
  const { copied, copy } = useCopy(confession);
  const [imageOpen, setImageOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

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
      <PictureDialog
        open={imageOpen}
        onOpenChange={setImageOpen}
        confession={confession}
        returnTo={trigger}
      />
    </>
  );
};
