"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { rateHost } from "@/actions/club";

type Props = { host: string; askMe: string; canRate: boolean };

/** What a new member sees above the feed until he has rated his welcome. */
export function HostCard({ host, askMe, canRate }: Props) {
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  return (
    <section aria-label="Your host" className="rounded-xl border border-signal/30 bg-card p-5">
      <h2 className="text-lg font-black tracking-tight">
        {canRate ? "How was your welcome?" : <>Welcome in. {host} is your host.</>}
      </h2>
      {canRate ? (
        <>
          <p className="mt-1 text-foreground/80">Did {host} make you feel at home? He only ever sees his average.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                disabled={pending}
                aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                onClick={() =>
                  start(async () => {
                    try {
                      await rateHost(n);
                    } catch {
                      setFailed(true);
                    }
                  })
                }
                className="h-11 min-w-12 rounded-lg border border-border bg-secondary px-3 text-base font-black tabular-nums hover:border-signal hover:text-signal disabled:opacity-50 cursor-pointer"
              >
                {n} ★
              </button>
            ))}
          </div>
          {failed && <p role="alert" className="mt-2 text-sm font-medium text-red-400">That did not work. Try again.</p>}
        </>
      ) : (
        <p className="mt-1 leading-relaxed text-foreground/80">
          Write a few lines about yourself below and mention{" "}
          <Link href={`/profile/${host}`} className="font-semibold text-signal hover:underline">
            @{host}
          </Link>
          , so he gets a notice and can answer you.{askMe && ` You can ask him about: ${askMe}.`}
        </p>
      )}
    </section>
  );
}
