import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import { subscribeToOutcomes } from "@/lib/posts";

/** Says how posting went. It can finish long after the words were written. */
export const usePostNews = (openProfile: () => void) => {
  const navigate = useNavigate();
  const latest = useRef({ navigate, openProfile });
  useEffect(() => {
    latest.current = { navigate, openProfile };
  });

  useEffect(
    () =>
      subscribeToOutcomes((outcome) => {
        switch (outcome) {
          case "live":
            toast(
              "Posted",
              // On Explore it appears in front of them.
              location.pathname === "/explore"
                ? undefined
                : {
                    action: {
                      label: "View",
                      onClick: () => latest.current.navigate("/explore"),
                    },
                  }
            );
            return;
          case "waiting":
            toast("Sent for approval", {
              description: "We read it before it goes up.",
              duration: 8000,
            });
            return;
          case "too_many":
            toast("That's five posts today", {
              description: "This one is saved as private. Post it tomorrow.",
              duration: 8000,
            });
            return;
          case "no_name":
            toast("Add your name to post", {
              action: { label: "Add", onClick: () => latest.current.openProfile() },
              duration: 10_000,
            });
            return;
          case "returned":
            if (location.pathname === "/profile") return;
            toast("There's a note about your post", {
              action: { label: "Read", onClick: () => latest.current.navigate("/profile?show=written") },
              duration: 12_000,
            });
            return;
          default:
            toast("This can't be posted", { description: "It's saved as private." });
        }
      }),
    []
  );
};
