"use client";

import { useOptimistic, useTransition } from "react";
import { setWears } from "@/actions/club";
import { CROWN, findBadge, findRank } from "@/lib/badges";
import { cn } from "@/lib/utils";
import { Crest } from "./Crest";

type Props = { name: string; wears: string; isOwner: boolean; has: { badge: string; rank: number }[] };

export function WearPicker({ name, wears, isOwner, has }: Props) {
  const [picked, setPicked] = useOptimistic(wears);
  const [, start] = useTransition();
  // An empty choice means "the best he has", so show which one that is.
  const best = isOwner ? "" : (has[0]?.badge ?? "arms");
  const current = has.some((h) => h.badge === picked) || picked === "arms" ? picked : best;
  const options = [
    ...(isOwner ? [{ value: "", crest: `${CROWN.id}:${CROWN.rank}`, label: CROWN.name }] : []),
    ...has.map((h) => ({
      value: h.badge,
      crest: `${h.badge}:${h.rank}`,
      label: `${findBadge(h.badge)?.name}, ${findRank(h.rank)?.name.toLowerCase()}`,
    })),
    { value: "arms", crest: "", label: "Your own arms" },
  ];

  return (
    <div>
      <h2 className="text-sm font-bold">What stands next to your name</h2>
      <p className="mt-1 text-sm text-foreground/60">
        Your arms are drawn from your name. When the club gives you a badge, you can wear that instead.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {options.map((o) => (
          <button
            key={o.value || "crown"}
            type="button"
            aria-pressed={current === o.value}
            onClick={() =>
              start(async () => {
                setPicked(o.value);
                await setWears(o.value);
              })
            }
            className={cn(
              "flex w-[112px] flex-col items-center gap-2 rounded-xl border px-2 py-4 text-center text-xs font-bold leading-tight cursor-pointer",
              current === o.value ? "border-signal bg-signal/10" : "border-border bg-secondary/40 hover:border-white/20",
            )}
          >
            <Crest name={name} wears={o.crest} className="h-14 w-14" />
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
