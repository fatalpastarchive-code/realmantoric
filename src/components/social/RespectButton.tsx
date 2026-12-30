"use client";

import { useOptimistic, useTransition } from "react";
import { setNoteRespect, setRespect, setSaved } from "@/actions/club";
import { cn } from "@/lib/utils";

const COPY = {
  post: { off: "Respect", on: "Respect given", run: setRespect },
  review: { off: "Respect", on: "Respect given", run: setNoteRespect },
  save: { off: "Save", on: "Saved", run: setSaved },
};

/** A quiet text button that flips. Respect for a post or a review, or keeping a post for later. */
export function QuietButton({ kind, id, active }: { kind: keyof typeof COPY; id: number; active: boolean }) {
  const [on, setOn] = useOptimistic(active);
  const [, start] = useTransition();
  const copy = COPY[kind];

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(!on);
          await copy.run(id, !on);
        })
      }
      className={cn(
        "-m-2 p-2 text-sm font-semibold transition-colors cursor-pointer",
        on ? "text-signal" : "text-foreground/60 hover:text-foreground",
      )}
    >
      {on ? copy.on : copy.off}
    </button>
  );
}
