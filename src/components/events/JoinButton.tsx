"use client";

import { useOptimistic, useTransition } from "react";
import { joinEvent } from "@/actions/club";
import { cn } from "@/lib/utils";

export function JoinButton({ eventId, going }: { eventId: number; going: boolean }) {
  const [on, setOn] = useOptimistic(going);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(!on);
          await joinEvent(eventId, !on);
        })
      }
      className={cn(
        "h-10 rounded-lg border px-5 text-sm font-bold cursor-pointer",
        on ? "border-signal/40 text-signal" : "border-transparent bg-primary text-primary-foreground hover:bg-primary/85",
      )}
    >
      {on ? "You are in" : "I am in"}
    </button>
  );
}
