"use client";

import { useActionState, useState } from "react";
import { updateProfile, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";

type Values = { bio: string; city: string; askMe: string };

const input = "mt-2 block w-full rounded-lg border border-border bg-input px-3 text-base";

export function ProfileForm(saved: Values) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});
  const [form, setForm] = useState<Values>({ bio: saved.bio, city: saved.city, askMe: saved.askMe });
  const same = (Object.keys(form) as (keyof Values)[]).every((k) => form[k].trim() === saved[k]);
  const bind = (name: keyof Values) => ({
    id: name,
    name,
    value: form[name],
    maxLength: LIMITS[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="bio" className="text-sm font-bold">
          About you
        </label>
        <textarea {...bind("bio")} rows={3} className={`${input} resize-none py-3 leading-relaxed`} />
      </div>
      <div>
        <label htmlFor="askMe" className="text-sm font-bold">
          Ask me about
        </label>
        <input {...bind("askMe")} placeholder="Beekeeping, moving abroad, Dune" className={`${input} h-11 placeholder:text-foreground/50`} />
        <p className="mt-1.5 text-sm text-foreground/60">Gives someone an easy way to start talking to you.</p>
      </div>
      <div>
        <label htmlFor="city" className="text-sm font-bold">
          City <span className="font-normal text-foreground/60">(optional, members see this)</span>
        </label>
        <input {...bind("city")} className={`${input} h-11`} />
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || same}
          className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          Save
        </button>
        <span role="status" className="text-sm text-foreground/70">
          {state.error ?? (state.ok && same ? "Saved" : "")}
        </span>
      </div>
    </form>
  );
}
