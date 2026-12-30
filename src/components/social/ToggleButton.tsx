"use client";

import { useOptimistic, useTransition } from "react";
import { setFollow, setMute } from "@/actions/club";
import { cn } from "@/lib/utils";

const COPY = {
  follow: { off: "Follow", on: "Following", run: setFollow },
  mute: { off: "Mute", on: "Unmute", run: setMute },
};

export function ToggleButton({ kind, memberId, active }: { kind: "follow" | "mute"; memberId: number; active: boolean }) {
  const [on, setOn] = useOptimistic(active);
  const [, start] = useTransition();
  const copy = COPY[kind];
  const solid = kind === "follow" && !on;

  return (
    <button
      type="button"
      onClick={() =>
        start(async () => {
          setOn(!on);
          await copy.run(memberId, !on);
        })
      }
      className={cn(
        "h-10 rounded-lg border px-4 text-sm font-bold transition-colors cursor-pointer",
        solid
          ? "border-transparent bg-primary text-primary-foreground hover:bg-primary/85"
          : "border-border bg-secondary text-foreground hover:border-white/20",
      )}
    >
      {on ? copy.on : copy.off}
    </button>
  );
}
