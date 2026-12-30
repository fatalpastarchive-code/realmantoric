"use client";

import { useState, useTransition } from "react";
import { removeWork } from "@/actions/club";

export function RemoveWork({ workId }: { workId: number }) {
  const [asked, setAsked] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onBlur={() => setAsked(false)}
      onClick={() => (asked ? start(() => removeWork(workId)) : setAsked(true))}
      className="text-sm font-medium text-red-400 hover:underline cursor-pointer"
    >
      {asked ? "Press again: this deletes everyone's ratings of it" : "Admin: remove this title"}
    </button>
  );
}
