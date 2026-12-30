"use client";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import { removeJourney, startJourney, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";

const input = "mt-2 block h-11 w-full rounded-lg border border-border bg-input px-3 text-base placeholder:text-foreground/50";

export function JourneyForm({ today }: { today: string }) {
  const box = useRef<HTMLDetailsElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (before, data) => {
    const after = await startJourney(before, data);
    if (after.ok) {
      form.current?.reset();
      if (box.current) box.current.open = false;
    }
    return after;
  }, {});

  return (
    <details ref={box} className="rounded-xl border border-border bg-card">
      <summary className="cursor-pointer px-5 py-4 text-sm font-bold">Start a day counter</summary>
      <form
        ref={form}
        className="space-y-4 border-t border-border p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
      >
        <div>
          <label htmlFor="journey-title" className="text-sm font-bold">
            What are you doing?
          </label>
          <input id="journey-title" name="title" required maxLength={LIMITS.journey} autoComplete="off" placeholder="Learning the cello" className={input} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="journey-start" className="text-sm font-bold">
              First day
            </label>
            <input id="journey-start" name="startedOn" type="date" required defaultValue={today} max={today} className={`${input} [color-scheme:dark]`} />
          </div>
          <div>
            <label htmlFor="journey-goal" className="text-sm font-bold">
              For how many days? <span className="font-normal text-foreground/60">(optional)</span>
            </label>
            <input id="journey-goal" name="goalDays" inputMode="numeric" maxLength={4} autoComplete="off" placeholder="100" className={input} />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" disabled={pending} className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer">
            {pending ? "Starting" : "Start counting"}
          </button>
          {state.error && (
            <span role="alert" className="text-sm font-medium text-red-400">
              {state.error}
            </span>
          )}
        </div>
      </form>
    </details>
  );
}

export function RemoveJourney({ id, title }: { id: number; title: string }) {
  const [asked, setAsked] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={asked ? undefined : `Remove ${title}`}
      onBlur={() => setAsked(false)}
      onClick={() => (asked ? start(() => removeJourney(id)) : setAsked(true))}
      className="shrink-0 text-sm font-medium text-foreground/60 hover:text-foreground cursor-pointer"
    >
      {asked ? "Press again" : "Remove"}
    </button>
  );
}
