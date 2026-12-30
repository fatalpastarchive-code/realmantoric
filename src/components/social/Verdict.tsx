"use client";

import { useOptimistic, useTransition } from "react";
import { setVerdict } from "@/actions/club";
import { cn } from "@/lib/utils";

type Props = { threadId: number; mine: boolean; answer: boolean | null; useful: number; total: number };

/** Did the recommendation help? Unlike respect, the result is open to everyone. */
export function Verdict({ threadId, mine, answer, useful, total }: Props) {
  const [picked, setPicked] = useOptimistic(answer);
  const [, start] = useTransition();

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm">
      <span className="text-foreground/80">
        {total === 0 ? (mine ? "Nobody has tried it yet." : "Did it help you?") : `${useful} of ${total} found it useful.`}
      </span>
      {!mine && (
        <span className="flex gap-2">
          {[
            { value: true, label: "Useful" },
            { value: false, label: "Not for me" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={picked === o.value}
              onClick={() =>
                start(async () => {
                  const next = picked === o.value ? null : o.value;
                  setPicked(next);
                  await setVerdict(threadId, next);
                })
              }
              className={cn(
                "h-9 rounded-lg border px-3 font-bold cursor-pointer",
                picked === o.value
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-foreground/80 hover:border-white/20",
              )}
            >
              {o.label}
            </button>
          ))}
        </span>
      )}
    </div>
  );
}
