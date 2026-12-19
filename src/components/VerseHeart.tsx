import { useNavigate } from "react-router-dom";
import { HeartButton } from "@/components/HeartButton";
import { toast } from "@/components/ui/sonner";
import { useVerseHearts } from "@/hooks/use-verse-hearts";
import { heartVerse } from "@/lib/verse-hearts";

/** A heart for something that came with the app. It's saved in Mine too. */
export const VerseHeart = ({ id }: { id: string }) => {
  const { isOn, counts, mine } = useVerseHearts();
  const navigate = useNavigate();
  const hearted = mine.includes(id);
  if (!isOn && !hearted) return null;

  const handleHeart = async () => {
    const isFirst = mine.length === 0;
    await heartVerse(id);
    if (isFirst) {
      toast("Saved in Mine", {
        action: { label: "View", onClick: () => navigate("/mine?show=hearted") },
      });
    }
  };

  return <HeartButton count={counts[id] ?? 0} hearted={hearted} onHeart={handleHeart} />;
};
