import { useNavigate } from "react-router-dom";
import { HeartButton } from "@/components/HeartButton";
import { toast } from "@/components/ui/sonner";
import { useVerseHearts } from "@/hooks/use-verse-hearts";
import { heartVerse } from "@/lib/verse-hearts";

/**
 * A heart for something that came with the app. It's saved in the profile too. `onTakeBack`
 * is for a list of what they've hearted, which loses this one when it's taken back.
 */
export const VerseHeart = ({ id, onTakeBack }: { id: string; onTakeBack?: () => void }) => {
  const { isOn, counts, mine } = useVerseHearts();
  const navigate = useNavigate();
  const hearted = mine.includes(id);
  if (!isOn && !hearted) return null;

  const handleHeart = async () => {
    if (hearted && onTakeBack) return onTakeBack();
    const isFirst = mine.length === 0;
    await heartVerse(id);
    if (isFirst) {
      toast("Saved in your profile", {
        action: { label: "View", onClick: () => navigate("/profile?show=hearted") },
      });
    }
  };

  return <HeartButton count={counts[id] ?? 0} hearted={hearted} onHeart={handleHeart} />;
};
