"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { deleteReply, deleteThread, sendReport, setMute } from "@/actions/club";
import { REPORT_REASONS } from "@/lib/limits";

type Props = {
  kind: "thread" | "reply" | "note";
  id: number;
  author: string;
  authorId: number;
  mine: boolean;
  canDelete: boolean;
  /** Where to go after the thing on this page is deleted. */
  leaveTo?: string;
};

const item =
  "block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-white/5 disabled:opacity-50 cursor-pointer";

export function PostMenu({ kind, id, author, authorId, mine, canDelete, leaveTo }: Props) {
  const [view, setView] = useState<"closed" | "menu" | "report" | "delete">("closed");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (view === "closed") return;
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setView("closed");
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView("closed");
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [view]);

  const run = (work: () => Promise<void>, done?: string) =>
    start(async () => {
      try {
        await work();
        setView("closed");
        setNote(done ?? "");
      } catch {
        setView("closed");
        setNote("That did not work. Try again.");
      }
    });

  return (
    <div ref={box} className="relative flex items-center gap-2">
      <span role="status" className="text-xs text-foreground/70">
        {note}
      </span>
      <button
        type="button"
        aria-label={`Options for this ${kind === "thread" ? "post" : kind}`}
        aria-expanded={view !== "closed"}
        onClick={() => {
          setNote("");
          setView(view === "closed" ? "menu" : "closed");
        }}
        className="-my-2 rounded-lg p-2.5 text-foreground/60 hover:bg-white/5 hover:text-foreground cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {view !== "closed" && (
        <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-xl border border-white/10 bg-popover p-1.5 shadow-2xl animate-fade-in">
          {view === "menu" && (
            <>
              {!mine && (
                <button type="button" className={item} onClick={() => setView("report")}>
                  Report
                </button>
              )}
              {!mine && (
                <button
                  type="button"
                  className={item}
                  disabled={pending}
                  onClick={() => run(() => setMute(authorId, true), `@${author} muted`)}
                >
                  Mute @{author}
                </button>
              )}
              {canDelete && (
                <button type="button" className={`${item} text-red-400`} onClick={() => setView("delete")}>
                  Delete
                </button>
              )}
            </>
          )}

          {view === "report" && (
            <>
              <p className="px-3 py-2 text-xs text-foreground/70">What is wrong with it? Only admins see this.</p>
              {REPORT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={item}
                  disabled={pending}
                  onClick={() => run(() => sendReport(kind, id, reason), "Report sent")}
                >
                  {reason}
                </button>
              ))}
            </>
          )}

          {view === "delete" && (
            <>
              <p className="px-3 py-2 text-xs text-foreground/70">Delete this for everyone?</p>
              <button
                type="button"
                className={`${item} text-red-400`}
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    await (kind === "thread" ? deleteThread(id) : deleteReply(id));
                    if (leaveTo) router.push(leaveTo);
                  })
                }
              >
                Yes, delete it
              </button>
              <button type="button" className={item} onClick={() => setView("closed")}>
                Keep it
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
