"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { createThread, type FormState } from "@/actions/club";
import { LIMITS } from "@/lib/limits";
import { ROOMS } from "@/lib/rooms";
import { findTag, MEMBER_TAGS } from "@/lib/tags";
import { GrowingTextarea } from "./GrowingTextarea";

/** `weekly` turns it into the form admins use to open the topic of the week. */
export function Composer({ room, tag: startTag, weekly = false }: { room?: string; tag?: string; weekly?: boolean }) {
  const DRAFT = weekly ? "mantoric-draft-weekly" : "mantoric-draft";
  const [state, action, pending] = useActionState<FormState, FormData>(createThread, {});
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [where, setWhere] = useState<string>(room ?? ROOMS[0].id);
  const [tag, setTag] = useState<string>(weekly ? "weekly" : (startTag ?? ""));
  const [handled, setHandled] = useState(state);
  const left = LIMITS.thread - body.length;

  // Clear the form once, when a post has gone through.
  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setTitle("");
      setBody("");
      if (!weekly) setTag(startTag ?? "");
    }
  }

  // An unfinished post survives a reload.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
      if (saved) setBody(saved);
    } catch {}
  }, [DRAFT]);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (body) localStorage.setItem(DRAFT, body);
        else localStorage.removeItem(DRAFT);
      } catch {}
    }, 300);
    return () => clearTimeout(timer);
  }, [DRAFT, body]);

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
        placeholder={weekly ? "The question" : "Title (optional)"}
        aria-label={weekly ? "The question" : "Title, optional"}
        required={weekly}
        className="w-full bg-transparent text-lg font-bold text-foreground outline-none placeholder:text-foreground/50"
      />
      <GrowingTextarea
        name="body"
        value={body}
        onChange={setBody}
        placeholder={weekly ? "Set it up in a few lines. What makes it hard to answer?" : "What's on your mind?"}
        label="Your post"
        className="mt-2 min-h-16"
      />
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-400">
          {state.error}
        </p>
      )}
      {weekly && <input type="hidden" name="room" value="lounge" />}
      {weekly && <input type="hidden" name="tag" value="weekly" />}
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
        {!weekly && (
        <>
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
        <select
          name="tag"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label="Type of post"
          className="h-10 min-w-0 rounded-lg border border-border bg-secondary px-3 text-sm font-semibold text-foreground"
        >
          <option value="" className="bg-popover">
            No label
          </option>
          {MEMBER_TAGS.map((t) => (
            <option key={t.id} value={t.id} className="bg-popover">
              {t.name}
            </option>
          ))}
        </select>
        </>
        )}
        {left < 300 && (
          <span className={`text-sm tabular-nums ${left < 0 ? "text-red-400" : "text-foreground/60"}`}>{left}</span>
        )}
        <button
          type="submit"
          disabled={pending || !body.trim() || left < 0}
          className="ml-auto h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {pending ? "Posting" : weekly ? "Open the topic" : "Post"}
        </button>
      </div>
      {body.length > 0 && (
        <p className="mt-3 text-sm text-foreground/60">
          {findTag(tag)?.reply ? `Readers will see: “${findTag(tag)!.reply}” ` : ""}
          For a footnote, write [^your note] where it belongs.
        </p>
      )}
    </form>
  );
}
