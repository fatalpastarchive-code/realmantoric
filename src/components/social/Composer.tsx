"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { createThread, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";
import { ROOMS } from "@/lib/rooms";
import { GrowingTextarea } from "./GrowingTextarea";

const DRAFT = "mantoric-draft";

export function Composer({ room }: { room?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createThread, {});
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [where, setWhere] = useState<string>(room ?? ROOMS[0].id);
  const [handled, setHandled] = useState(state);
  const left = LIMITS.thread - body.length;

  // Clear the form once, when a post has gone through.
  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setTitle("");
      setBody("");
    }
  }

  // An unfinished post survives a reload.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
      if (saved) setBody(saved);
    } catch {}
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (body) localStorage.setItem(DRAFT, body);
        else localStorage.removeItem(DRAFT);
      } catch {}
    }, 300);
    return () => clearTimeout(timer);
  }, [body]);

  return (
    <form
      onSubmit={(e) => {
        // Submitting by hand keeps React from resetting the select and checkbox afterwards.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="elite-card !p-4 sm:!p-5">
      <input
        name="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={LIMITS.title}
        placeholder="Title (optional)"
        aria-label="Title, optional"
        className="w-full bg-transparent text-lg font-bold text-foreground outline-none placeholder:text-foreground/50"
      />
      <GrowingTextarea
        name="body"
        value={body}
        onChange={setBody}
        placeholder="What's on your mind?"
        label="Your post"
        className="mt-2 min-h-16"
      />
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-400">
          {state.error}
        </p>
      )}
      <div className="mt-3 flex items-center gap-3 border-t border-border pt-3">
        <select
          name="room"
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          aria-label="Room"
          className="h-10 min-w-0 rounded-lg border border-border bg-secondary px-3 text-sm font-semibold text-foreground"
        >
          {ROOMS.map((r) => (
            <option key={r.id} value={r.id} className="bg-popover">
              {r.name}
            </option>
          ))}
        </select>
        {left < 300 && (
          <span className={`text-sm tabular-nums ${left < 0 ? "text-red-400" : "text-foreground/60"}`}>{left}</span>
        )}
        <button
          type="submit"
          disabled={pending || !body.trim() || left < 0}
          className="ml-auto h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {pending ? "Posting" : "Post"}
        </button>
      </div>
    </form>
  );
}
