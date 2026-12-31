import type { Metadata } from "next";
import { WordForm } from "@/components/social/WordForm";
import { Prose } from "@/components/social/Prose";
import { listWords } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Dictionary" };

export default async function WordsPage() {
  const viewer = await requireMember();
  const words = await listWords({ approved: true });

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <header>
        <h1 className="heading-lg">The club dictionary</h1>
        <p className="mt-1 text-foreground/70">Our words, our jokes, and what they mean around here.</p>
      </header>
      {words.length === 0 ? (
        <p className="elite-card text-foreground/70">Empty so far. Send in the first word.</p>
      ) : (
        <dl className="divide-y divide-border rounded-xl border border-border bg-card">
          {words.map((w) => (
            <div key={w.id} id={`word-${w.id}`} className="scroll-mt-24 px-5 py-4">
              <dt className="text-lg font-black tracking-tight [overflow-wrap:anywhere]">{w.term}</dt>
              <dd className="mt-1 text-foreground/80">
                <Prose text={w.meaning} />
                {w.by && <p className="mt-1 text-sm text-foreground/60">Added by {w.by}</p>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <WordForm isAdmin={viewer.isAdmin} />
    </div>
  );
}
