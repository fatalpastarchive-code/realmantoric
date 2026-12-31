import type { Metadata } from "next";
import Link from "next/link";
import { Crest } from "@/components/social/Crest";
import { FOUNDERS, listFounders, menLetIn } from "@/lib/queries";
import { fullDate } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Founders" };

export default async function FoundersPage() {
  await requireMember();
  const [men, letIn] = await Promise.all([listFounders(), menLetIn()]);
  const open = FOUNDERS - letIn;

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <header>
        <h1 className="heading-lg">The founders</h1>
        <p className="mt-1 text-foreground/70">
          The first {FOUNDERS} men through the door.{open > 0 && ` ${open} ${open === 1 ? "place" : "places"} left.`}
        </p>
      </header>
      <ol className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        {men.map((m) => (
          <li key={m.id}>
            <Link href={`/profile/${m.username}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-white/20">
              <Crest name={m.username} wears={m.wears} className="h-11 w-11" />
              <span className="min-w-0">
                <span className="block truncate font-bold">{m.username}</span>
                <span className="block text-sm text-foreground/60">{fullDate(m.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
