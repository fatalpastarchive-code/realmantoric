"use client";

import { startTransition, useActionState, useState } from "react";
import { addWork, type FormState } from "@/actions/club";
import type { WorkKind } from "@/db/schema";
import { LIMITS } from "@/lib/limits";
import { KIND_IDS, KINDS } from "@/lib/shelf";
import { FindWork } from "./FindWork";
import { cn } from "@/lib/utils";

const input = "mt-2 block h-12 w-full rounded-xl border border-border bg-secondary/40 px-4 text-base";

export function AddWorkForm({ kind: initial, title }: { kind: WorkKind; title: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addWork, {});
  const [kind, setKind] = useState<WorkKind>(initial);

  return (
    <div className="space-y-6">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">What is it?</legend>
        {KIND_IDS.map((k) => (
          <label
            key={k}
            className={cn(
              "cursor-pointer rounded-lg px-4 py-2.5 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal",
              kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70",
            )}
          >
            <input
              type="radio"
              name="kind-choice"
              value={k}
              checked={kind === k}
              onChange={() => setKind(k)}
              className="sr-only"
            />
            {KINDS[k].one}
          </label>
        ))}
      </fieldset>
      <FindWork key={kind} kind={kind} title={title} />
      <details className="rounded-xl border border-border">
        <summary className="cursor-pointer px-5 py-4 text-sm font-bold">Not there? Add it by hand</summary>
        <form
          className="space-y-6 border-t border-border p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => action(data));
          }}
        >
          <input type="hidden" name="kind" value={kind} />
          <div>
            <label htmlFor="title" className="text-sm font-bold">
              Title
            </label>
            <input
              id="title"
              name="title"
              required
              defaultValue={title}
              maxLength={LIMITS.workTitle}
              autoComplete="off"
              className={input}
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-[1fr_120px]">
            <div>
              <label htmlFor="creator" className="text-sm font-bold">
                {KINDS[kind].creator} <span className="font-normal text-foreground/60">(optional)</span>
              </label>
              <input id="creator" name="creator" maxLength={LIMITS.creator} autoComplete="off" className={input} />
            </div>
            <div>
              <label htmlFor="year" className="text-sm font-bold">
                Year
              </label>
              <input id="year" name="year" inputMode="numeric" maxLength={4} autoComplete="off" className={input} />
            </div>
          </div>
          {state.error && (
            <p role="alert" className="font-medium text-red-400">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="h-12 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 cursor-pointer"
          >
            {pending ? "Adding" : "Put it on the shelf"}
          </button>
        </form>
      </details>
    </div>
  );
}
