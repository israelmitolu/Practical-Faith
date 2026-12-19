import { moodOptions } from "@/lib/data";
import type { Mood } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface MoodSelectorProps {
  selectedMood: Mood | null;
  onSelectMood: (mood: Mood | null) => void;
}

export const MoodSelector = ({
  selectedMood,
  onSelectMood,
}: MoodSelectorProps) => (
  <Card className="border-divine-blue/20 shadow-md overflow-hidden bg-white/80 backdrop-blur-md mb-8 animate-fade-in">
    <CardHeader className="bg-divine-blue/10 backdrop-blur-sm pb-4 border-b border-divine-light/50">
      <CardTitle className="text-xl text-divine-blue text-center font-script">
        How do you feel today?
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-6">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-9">
        {moodOptions.map((mood) => {
          const selected = selectedMood === mood.value;
          return (
            <Button
              key={mood.value}
              variant="outline"
              aria-pressed={selected}
              className={`flex flex-col h-auto py-3 px-2 border-divine-blue/20 bg-white/70 backdrop-blur-sm hover:bg-divine-blue/10 transition-all ${
                selected
                  ? "bg-divine-blue/20 border-divine-blue/40 ring-1 ring-divine-blue/40 shadow-md"
                  : "shadow-sm"
              }`}
              onClick={() => onSelectMood(selected ? null : mood.value)}
            >
              <span className="text-2xl mb-1" aria-hidden="true">
                {mood.emoji}
              </span>
              <span className="text-xs font-medium font-elegant">
                {mood.label}
              </span>
            </Button>
          );
        })}
      </div>
    </CardContent>
  </Card>
);
