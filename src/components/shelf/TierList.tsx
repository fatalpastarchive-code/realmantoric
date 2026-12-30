import Link from "next/link";
import { TIERS, tierOf } from "@/lib/shelf";

type Item = { workId: number; title: string; score: number };

const LOOK: Record<string, string> = {
  S: "bg-signal text-black",
  A: "bg-signal/60 text-black",
  B: "bg-signal/30 text-foreground",
  C: "bg-white/10 text-foreground",
  D: "bg-white/5 text-foreground/60",
};

/** Titles sorted into S to D by score. Expects the best first. */
export function TierList({ items, decimals = 0 }: { items: Item[]; decimals?: number }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {TIERS.map((t) => {
        const row = items.filter((i) => tierOf(i.score) === t.id);
        return (
          <section key={t.id} aria-label={`Tier ${t.id}`} className="grid min-h-16 grid-cols-[56px_1fr] sm:grid-cols-[72px_1fr]">
            <h2 className={`flex items-center justify-center text-2xl font-black sm:text-3xl ${LOOK[t.id]}`}>{t.id}</h2>
            <ul className="flex flex-wrap content-center gap-2 p-3">
              {row.map((i) => (
                <li key={i.workId} className="max-w-full">
                  <Link
                    href={`/shelf/${i.workId}`}
                    className="flex items-baseline gap-2 rounded-lg border border-border bg-secondary px-3 py-2 font-bold leading-snug hover:border-white/25"
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">{i.title}</span>
                    <span className="text-sm font-black tabular-nums text-foreground/60">{i.score.toFixed(decimals)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
