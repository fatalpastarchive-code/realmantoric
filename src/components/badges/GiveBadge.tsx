"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { giveBadge, takeBadge, type FormState } from "@/actions/club";
import { BADGES, findBadge, findRank, findTeamBadge, RANKS, TEAM } from "@/lib/badges";
import { LIMITS } from "@/lib/limits";
import { cn } from "@/lib/utils";
import { Medal } from "./Badge";

const select = "h-11 min-w-0 rounded-lg border border-border bg-secondary px-3 text-base font-semibold";

type Props = { memberId: number; name: string; has: { badge: string; rank: number }[]; isOwner: boolean };

/** Admins only. Sits on another member's profile. */
export function GiveBadge({ memberId, name, has, isOwner }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(giveBadge.bind(null, memberId), {});
  const [removing, start] = useTransition();
  const [badge, setBadge] = useState<string>(BADGES[0].id);
  const [rank, setRank] = useState(1);
  const [reason, setReason] = useState("");
  const [handled, setHandled] = useState(state);
  const team = findTeamBadge(badge);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) setReason("");
  }

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="cursor-pointer px-5 py-4 text-sm font-bold">Admin: badges for {name}</summary>
      <form
        className="space-y-4 border-t border-border p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Medal badge={badge} rank={team?.rank ?? rank} className="h-16 w-16 shrink-0" />
          <select name="badge" aria-label="Badge" value={badge} onChange={(e) => setBadge(e.target.value)} className={select}>
            {BADGES.map((b) => (
              <option key={b.id} value={b.id} className="bg-popover">
                {b.name}
              </option>
            ))}
            {isOwner && (
              <optgroup label="The team" className="bg-popover">
                {TEAM.map((b) => (
                  <option key={b.id} value={b.id} className="bg-popover">
                    {b.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {team && (
            <span className="text-sm font-bold" style={{ color: findRank(team.rank)?.colour }}>
              Always {findRank(team.rank)?.name.toLowerCase()}
              <input type="hidden" name="rank" value={1} />
            </span>
          )}
          {!team && (
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Rank</legend>
              {RANKS.map((r) => (
                <label
                  key={r.rank}
                  className={cn(
                    "cursor-pointer rounded-lg border px-3 py-2.5 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-signal",
                    rank === r.rank ? "border-current" : "border-border opacity-60",
                  )}
                  style={{ color: r.colour }}
                >
                  <input
                    type="radio"
                    name="rank"
                    value={r.rank}
                    checked={rank === r.rank}
                    onChange={() => setRank(r.rank)}
                    className="sr-only"
                  />
                  {r.name}
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <input
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={LIMITS.badgeReason}
          aria-label="Why, everyone can read this"
          placeholder="Why? Everyone can read this. Optional."
          autoComplete="off"
          className="block h-11 w-full rounded-lg border border-border bg-input px-3 text-base placeholder:text-foreground/50"
        />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer"
          >
            {has.some((h) => h.badge === badge) ? (team ? "Save the reason" : "Change the rank") : "Give it"}
          </button>
          <span role="status" className={`text-sm ${state.error ? "font-medium text-red-400" : "text-foreground/70"}`}>
            {state.error ?? (state.ok ? "Done. He gets a notice." : "")}
          </span>
        </div>
        {has.length > 0 && (
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4">
            {has
              .filter((h) => isOwner || !findTeamBadge(h.badge))
              .map((h) => (
                <button
                  key={h.badge}
                  type="button"
                  disabled={removing}
                  onClick={() => start(() => takeBadge(memberId, h.badge))}
                  className="text-sm font-medium text-red-400 hover:underline cursor-pointer"
                >
                  Take back {findBadge(h.badge)?.name ?? h.badge}
                </button>
              ))}
          </div>
        )}
      </form>
    </details>
  );
}
