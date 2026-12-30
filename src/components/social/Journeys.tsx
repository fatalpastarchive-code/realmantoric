import { dayNumber, today } from "@/lib/time";
import { JourneyForm, RemoveJourney } from "./JourneyForm";

type Journey = { id: number; title: string; startedOn: string; goalDays: number | null };

/** Day counters: what he is working on, and which day it is. */
export function Journeys({ items, mine }: { items: Journey[]; mine: boolean }) {
  if (items.length === 0 && !mine) return null;
  return (
    <section aria-label="Day counters" className="space-y-3">
      {items.map((j) => {
        const day = Math.max(1, dayNumber(j.startedOn));
        const done = j.goalDays !== null && day > j.goalDays;
        return (
          <div key={j.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-5">
              <p className="shrink-0 text-center">
                <span className="block text-sm font-semibold text-foreground/60">{done ? "Done" : "Day"}</span>
                <span className="block min-w-14 text-4xl font-black leading-none tracking-tight tabular-nums text-signal">
                  {done ? j.goalDays : day}
                </span>
              </p>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-black leading-snug tracking-tight [overflow-wrap:anywhere]">{j.title}</h2>
                <p className="text-sm text-foreground/60">
                  {done ? `Finished his ${j.goalDays} days` : j.goalDays ? `of ${j.goalDays} days` : "and counting"}
                </p>
              </div>
              {mine && <RemoveJourney id={j.id} title={j.title} />}
            </div>
            {j.goalDays && (
              <div aria-hidden className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-signal" style={{ width: `${Math.min(100, (day / j.goalDays) * 100)}%` }} />
              </div>
            )}
          </div>
        );
      })}
      {mine && <JourneyForm today={today()} />}
    </section>
  );
}
