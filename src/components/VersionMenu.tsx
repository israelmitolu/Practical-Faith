import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { findVersion, VERSIONS, type Version } from "@/lib/versions";
import { hasYouVersion, readLent } from "@/lib/youversion";

/** Which Bible to read. */
export const VersionMenu = ({
  version,
  onChange,
}: {
  version: Version;
  onChange: (version: Version) => void;
}) => {
  const [more, setMore] = useState<Version[] | "asking" | "failed">(hasYouVersion ? "asking" : []);
  const find = async () => {
    if (Array.isArray(more)) return;
    setMore("asking");
    try {
      setMore(await readLent());
    } catch {
      setMore("failed");
    }
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && void find()}>
      <DropdownMenuTrigger asChild>
        <Button variant="soft" aria-label={`Version, ${version.name}`} className="gap-1 pl-4 pr-3">
          {version.short}
          <ChevronDown className="!h-4 !w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        collisionPadding={12}
        className="glass-thick max-h-[--radix-dropdown-menu-content-available-height] max-w-[--radix-dropdown-menu-content-available-width] overflow-y-auto"
      >
        <DropdownMenuRadioGroup value={version.id} onValueChange={(id) => onChange(findVersion(id))}>
          {[...VERSIONS, ...(Array.isArray(more) ? more : [])].map(({ id, short, name, about }) => (
            <DropdownMenuRadioItem key={id} value={id}>
              <span className="w-14 shrink-0 self-start font-semibold">{short}</span>
              <span>
                <span className="block font-medium">{name}</span>
                <span className="block text-sm text-muted-foreground">{about}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {!Array.isArray(more) && (
          <DropdownMenuItem disabled className="pl-8">
            {more === "asking" ? "Finding more…" : "Go online for more versions"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
