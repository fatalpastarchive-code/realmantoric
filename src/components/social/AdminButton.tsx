"use client";

import { useState, useTransition } from "react";
import { decideApplication, decideWord, removeEvent, resolveReport, setMemberAccess, setWinter } from "@/actions/club";
import { cn } from "@/lib/utils";

const RUN = {
  application: decideApplication,
  report: resolveReport,
  access: setMemberAccess,
  word: decideWord,
  event: (id: number) => removeEvent(id),
  winter: (_: number, on: boolean) => setWinter(on),
};

type Props = {
  action: keyof typeof RUN;
  id: number;
  value: boolean;
  tone?: "solid" | "plain" | "danger";
  /** When set, the button asks for a second press with this text. */
  confirm?: string;
  children: string;
};

export function AdminButton({ action, id, value, tone = "plain", confirm, children }: Props) {
  const [asked, setAsked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onBlur={() => setAsked(false)}
      onClick={() => {
        if (confirm && !asked) return setAsked(true);
        start(async () => {
          try {
            await RUN[action](id, value);
            setAsked(false);
          } catch {
            setFailed(true);
          }
        });
      }}
      className={cn(
        "h-10 rounded-lg border px-4 text-sm font-bold disabled:opacity-50 cursor-pointer",
        tone === "solid" && "border-transparent bg-primary text-primary-foreground hover:bg-primary/85",
        tone === "plain" && "border-border bg-secondary hover:border-white/20",
        tone === "danger" && "border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/15",
      )}
    >
      {failed ? "Failed, try again" : asked ? confirm : children}
    </button>
  );
}
