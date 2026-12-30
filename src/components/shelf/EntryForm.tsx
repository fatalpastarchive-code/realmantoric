"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { removeEntry, saveEntry, type FormState } from "@/actions/club";
import { GrowingTextarea } from "@/components/social/GrowingTextarea";
import type { EntryStatus, WorkKind } from "@/db/schema";
import { LIMITS } from "@/lib/limits";
import { KINDS } from "@/lib/shelf";
import { cn } from "@/lib/utils";

type Entry = { status: EntryStatus; rating: number | null; note: string; favourite: boolean };

const STATUSES: EntryStatus[] = ["want", "current", "done"];

export function EntryForm({ workId, kind, entry }: { workId: number; kind: WorkKind; entry: Entry | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntry.bind(null, workId), {});
  const [removing, startRemove] = useTransition();
  const [status, setStatus] = useState<EntryStatus | null>(entry?.status ?? null);
  const [rating, setRating] = useState<number | null>(entry?.rating ?? null);
  const [note, setNote] = useState(entry?.note ?? "");
  const [favourite, setFavourite] = useState(entry?.favourite ?? false);
  const [share, setShare] = useState(false);
  const [recommend, setRecommend] = useState(false);
  const [handled, setHandled] = useState(state);
  const [message, setMessage] = useState("");

  if (state !== handled) {
    setHandled(state);
    if (state.ok) {
      setMessage(share ? "Saved and posted in Culture" : "Saved");
      setShare(false);
      setRecommend(false);
    }
  }
  const touch = () => setMessage("");

  return (
    <form
      className="elite-card space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <fieldset>
        <legend className="sr-only">Where are you with it?</legend>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <label
              key={s}
              className={cn(
                "cursor-pointer rounded-lg border px-4 py-2.5 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal",
                status === s
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-foreground/80 hover:border-white/20",
              )}
            >
              <input
                type="radio"
                name="status"
                value={s}
                checked={status === s}
                onChange={() => {
                  setStatus(s);
                  touch();
                }}
                className="sr-only"
              />
              {KINDS[kind].status[s]}
            </label>
          ))}
        </div>
      </fieldset>

      {status === "done" && (
        <fieldset>
          <div className="flex items-baseline justify-between">
            <legend className="float-left text-sm font-bold">Your rating</legend>
            {rating !== null && (
              <button
                type="button"
                onClick={() => {
                  setRating(null);
                  touch();
                }}
                className="text-sm font-medium text-foreground/60 hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-10 overflow-hidden rounded-lg border border-border">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <label
                key={n}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center border-l border-border text-base font-black tabular-nums first:border-l-0 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-white",
                  rating === n
                    ? "bg-signal text-black"
                    : rating !== null && n < rating
                      ? "bg-signal/15 text-signal"
                      : "bg-secondary text-foreground/70 hover:text-foreground",
                )}
              >
                <input
                  type="radio"
                  name="rating"
                  value={n}
                  checked={rating === n}
                  onChange={() => {
                    setRating(n);
                    touch();
                  }}
                  className="sr-only"
                />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="rounded-lg border border-border bg-input p-3">
        <GrowingTextarea
          name="note"
          value={note}
          onChange={(v) => {
            setNote(v);
            touch();
          }}
          placeholder={status === "want" ? "Who told you about it?" : "What stayed with you?"}
          label="Your review"
          className="min-h-14"
        />
      </div>

      <div className="space-y-3">
        {status === "done" && (
          <label className="flex cursor-pointer items-center gap-3 text-foreground/80">
            <input
              type="checkbox"
              name="favourite"
              checked={favourite}
              onChange={(e) => {
                setFavourite(e.target.checked);
                touch();
              }}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            One of my favourites
          </label>
        )}
        <label className="flex cursor-pointer items-center gap-3 text-foreground/80">
          <input
            type="checkbox"
            name="share"
            checked={share}
            onChange={(e) => {
              setShare(e.target.checked);
              touch();
            }}
            className="h-4 w-4 accent-[var(--signal)]"
          />
          Also post it in Culture
        </label>
        {share && status === "done" && (
          <label className="ml-7 flex cursor-pointer items-center gap-3 text-foreground/80">
            <input
              type="checkbox"
              name="recommend"
              checked={recommend}
              onChange={(e) => setRecommend(e.target.checked)}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            I recommend it. Others can say if it was worth their time.
          </label>
        )}
      </div>

      {state.error && !pending && (
        <p role="alert" className="text-sm font-medium text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || !status || note.length > LIMITS.note}
          className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {pending ? "Saving" : share ? "Save and post" : "Save"}
        </button>
        <span role="status" className="text-sm text-foreground/70">
          {message}
        </span>
        {entry && (
          <button
            type="button"
            disabled={removing}
            onClick={() =>
              startRemove(async () => {
                await removeEntry(workId);
                setStatus(null);
                setRating(null);
                setNote("");
                setFavourite(false);
                setMessage("Taken off your shelf");
              })
            }
            className="ml-auto text-sm font-medium text-foreground/60 hover:text-foreground cursor-pointer"
          >
            Take off my shelf
          </button>
        )}
      </div>
    </form>
  );
}
