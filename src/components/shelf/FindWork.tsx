"use client";

import { useState, useTransition } from "react";
import { addFound, searchTitles } from "@/actions/club";
import type { WorkKind } from "@/db/schema";
import { LIMITS } from "@/lib/limits";
import { KINDS } from "@/lib/shelf";

type Found = NonNullable<Awaited<ReturnType<typeof searchTitles>>>;

/** Finds a title by name so nobody has to type the maker and the year. */
export function FindWork({ kind, title }: { kind: WorkKind; title: string }) {
  const [text, setText] = useState(title);
  const [found, setFound] = useState<Found | null>(null);
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState("");
  const [searching, search] = useTransition();
  const [adding, add] = useTransition();

  return (
    <section>
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setMessage("");
          search(async () => {
            const answer = await searchTitles(kind, text).catch(() => null);
            setFound(answer);
            if (answer === null) setMessage("The search is not answering right now. Add the title by hand below.");
            else if (answer.length === 0) setMessage("Nothing by that name. Try the original title, or add it by hand below.");
          });
        }}
      >
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={LIMITS.workTitle}
          placeholder={`Name of the ${KINDS[kind].one.toLowerCase()}`}
          aria-label={`Name of the ${KINDS[kind].one.toLowerCase()}`}
          className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-secondary/40 px-4 text-base placeholder:text-foreground/50"
        />
        <button
          type="submit"
          disabled={searching || !text.trim()}
          className="h-12 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 cursor-pointer"
        >
          {searching ? "Looking" : "Find it"}
        </button>
      </form>
      <p role="status" className="mt-3 text-foreground/70 empty:hidden">
        {message}
      </p>
      {found && found.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
          {found.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                disabled={adding}
                onClick={() => {
                  setPicked(f.id);
                  setMessage("");
                  add(async () => {
                    const answer = await addFound(kind, f.id);
                    if (answer?.error) setMessage(answer.error);
                  });
                }}
                className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-white/[0.03] disabled:opacity-60 cursor-pointer"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-black leading-snug tracking-tight [overflow-wrap:anywhere]">{f.title}</span>
                  {f.about && <span className="block text-sm text-foreground/60">{f.about}</span>}
                </span>
                <span className="shrink-0 text-sm font-bold text-signal">{adding && picked === f.id ? "Adding" : "Add"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
