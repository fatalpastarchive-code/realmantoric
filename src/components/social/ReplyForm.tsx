"use client";

import { useActionState, useState } from "react";
import { createReply, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";
import { GrowingTextarea } from "./GrowingTextarea";

export function ReplyForm({ threadId, author, hint }: { threadId: number; author: string; hint?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createReply.bind(null, threadId), {});
  const [body, setBody] = useState("");
  const [handled, setHandled] = useState(state);
  const left = LIMITS.reply - body.length;

  if (state !== handled) {
    setHandled(state);
    if (state.ok) setBody("");
  }

  return (
    <form action={action} className="elite-card !p-4">
      {hint && <p className="mb-3 border-b border-border pb-3 text-sm font-medium text-signal">{hint}</p>}
      <GrowingTextarea
        name="body"
        value={body}
        onChange={setBody}
        placeholder={`Reply to @${author}`}
        label={`Reply to ${author}`}
        className="min-h-12"
      />
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-400">
          {state.error}
        </p>
      )}
      <div className="mt-2 flex items-center justify-end gap-3">
        {left < 200 && (
          <span className={`text-sm tabular-nums ${left < 0 ? "text-red-400" : "text-foreground/60"}`}>{left}</span>
        )}
        <button
          type="submit"
          disabled={pending || !body.trim() || left < 0}
          className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {pending ? "Sending" : "Reply"}
        </button>
      </div>
    </form>
  );
}
