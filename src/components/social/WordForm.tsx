"use client";

import { useActionState, useState } from "react";
import { addWord, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";

const input = "mt-2 block w-full rounded-lg border border-border bg-input px-3 text-base placeholder:text-foreground/50";

export function WordForm({ isAdmin }: { isAdmin: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addWord, {});
  const [term, setTerm] = useState("");
  const [meaning, setMeaning] = useState("");
  const [handled, setHandled] = useState(state);

  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setTerm("");
      setMeaning("");
    }
  }

  return (
    <form action={action} className="elite-card space-y-4">
      <h2 className="text-lg font-black tracking-tight">Add a word</h2>
      <div>
        <label htmlFor="term" className="text-sm font-bold">
          Word or phrase
        </label>
        <input id="term" name="term" required value={term} maxLength={LIMITS.term} autoComplete="off" onChange={(e) => setTerm(e.target.value)} className={`${input} h-11`} />
      </div>
      <div>
        <label htmlFor="meaning" className="text-sm font-bold">
          What it means here
        </label>
        <textarea id="meaning" name="meaning" required rows={3} value={meaning} maxLength={LIMITS.meaning} onChange={(e) => setMeaning(e.target.value)} className={`${input} resize-none py-3 leading-relaxed`} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || !term.trim() || !meaning.trim()}
          className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {pending ? "Sending" : "Send it in"}
        </button>
        <span role="status" className={`text-sm ${state.error ? "font-medium text-red-400" : "text-foreground/70"}`}>
          {state.error ?? (state.ok && !term ? (isAdmin ? "Added." : "Sent. An admin will read it.") : "")}
        </span>
      </div>
    </form>
  );
}
