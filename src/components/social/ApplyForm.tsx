"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { submitApplication, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";

const input =
  "mt-2 block w-full rounded-xl border border-border bg-secondary/40 px-4 text-base text-foreground placeholder:text-foreground/50";

export function ApplyForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitApplication, {});
  const [form, setForm] = useState({ username: "", age: "", bio: "", motivation: "" });
  const [agreed, setAgreed] = useState(false);
  const bind = (name: keyof typeof form) => ({
    id: name,
    name,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [name]: e.target.value })),
  });
  const missing = LIMITS.motivationMin - form.motivation.trim().length;

  return (
    <form
      onSubmit={(e) => {
        // Submitting by hand keeps React from resetting the select and checkbox afterwards.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-7">
      <div className="grid gap-7 sm:grid-cols-[1fr_120px]">
        <div>
          <label htmlFor="username" className="text-sm font-bold">
            Name in the club
          </label>
          <input {...bind("username")} required autoComplete="off" autoCapitalize="none" maxLength={20} className={`${input} h-12`} />
          <p className="mt-1.5 text-sm text-foreground/60">Letters, numbers and underscores. Cannot be changed later.</p>
        </div>
        <div>
          <label htmlFor="age" className="text-sm font-bold">
            Age
          </label>
          <input {...bind("age")} required inputMode="numeric" placeholder="18+" maxLength={3} className={`${input} h-12`} />
        </div>
      </div>

      <div>
        <label htmlFor="bio" className="text-sm font-bold">
          One line about you <span className="font-normal text-foreground/60">(optional, members see this)</span>
        </label>
        <input {...bind("bio")} maxLength={LIMITS.bio} className={`${input} h-12`} />
      </div>

      <div>
        <label htmlFor="motivation" className="text-sm font-bold">
          Why do you want to join?
        </label>
        <textarea {...bind("motivation")} required maxLength={LIMITS.motivation} rows={6} className={`${input} resize-none py-3 leading-relaxed`} />
        <p className="mt-1.5 text-sm text-foreground/60">
          In your own words. Only admins read this.{" "}
          {missing > 0 && missing < LIMITS.motivationMin && `${missing} more characters to go.`}
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name="rules"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[var(--signal)]"
        />
        <span className="text-foreground/80">
          I have read the{" "}
          <Link href="/rules" target="_blank" className="font-semibold text-foreground underline underline-offset-4">
            house rules
          </Link>{" "}
          and I will keep to them.
        </span>
      </label>

      {state.error && (
        <p role="alert" className="font-medium text-red-400">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-2xl bg-primary text-base font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 cursor-pointer"
      >
        {pending ? "Sending" : "Knock on the door"}
      </button>
    </form>
  );
}
