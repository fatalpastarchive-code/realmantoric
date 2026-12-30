"use client";

import { startTransition, useActionState, useRef } from "react";
import { createEvent, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";

const input = "mt-2 block w-full rounded-lg border border-border bg-input px-3 text-base";

export function EventForm() {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (before, data) => {
    const after = await createEvent(before, data);
    if (after.ok) form.current?.reset();
    return after;
  }, {});

  return (
    <form
      ref={form}
      className="elite-card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        // The field holds the admin's local time; the server needs a moment that is the same everywhere.
        const local = String(data.get("when"));
        data.set("startsAt", local ? String(new Date(local).getTime()) : "");
        startTransition(() => action(data));
      }}
    >
      <div>
        <label htmlFor="event-title" className="text-sm font-bold">
          What is it?
        </label>
        <input id="event-title" name="title" required maxLength={LIMITS.eventTitle} autoComplete="off" className={`${input} h-11`} />
      </div>
      <div>
        <label htmlFor="event-when" className="text-sm font-bold">
          When, in your own time
        </label>
        <input id="event-when" name="when" type="datetime-local" required className={`${input} h-11 [color-scheme:dark]`} />
      </div>
      <div>
        <label htmlFor="event-details" className="text-sm font-bold">
          Details
        </label>
        <textarea id="event-details" name="details" rows={4} maxLength={LIMITS.eventDetails} className={`${input} resize-none py-3 leading-relaxed`} />
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer">
          {pending ? "Adding" : "Add the event"}
        </button>
        <span role="status" className={`text-sm ${state.error ? "font-medium text-red-400" : "text-foreground/70"}`}>
          {state.error ?? (state.ok ? "Added." : "")}
        </span>
      </div>
    </form>
  );
}
