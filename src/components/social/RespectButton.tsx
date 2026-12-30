"use client";

import { useOptimistic, useTransition } from "react";
import { setRespect } from "@/actions/club";
import { cn } from "@/lib/utils";

export function RespectButton({ threadId, respected }: { threadId: number; respected: boolean }) {
  const [on, setOn] = useOptimistic(respected);
  const [, start] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(!on);
          await setRespect(threadId, !on);
        })
      }
      className={cn(
        "-m-2 p-2 text-sm font-semibold transition-colors cursor-pointer",
        on ? "text-signal" : "text-foreground/60 hover:text-foreground",
      )}
    >
      {on ? "Respect given" : "Respect"}
    </button>
  );
}
