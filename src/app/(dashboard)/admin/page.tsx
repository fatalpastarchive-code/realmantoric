import type { Metadata } from "next";
import Link from "next/link";
import { AdminButton } from "@/components/social/AdminButton";
import { isWinter, listMembers, listWords, menLetIn, openReports, pendingApplications } from "@/lib/queries";
import { HUNDRED } from "@/lib/hundred";
import { timeAgo } from "@/lib/time";
import { requireAdmin } from "@/lib/viewer";

export const metadata: Metadata = { title: "Admin" };

const STATUS: Record<string, string> = { approved: "Member", denied: "Turned down", banned: "Banned" };

export default async function AdminPage() {
  const viewer = await requireAdmin();
  const [applications, reports, people, words, winter, men] = await Promise.all([
    pendingApplications(),
    openReports(),
    listMembers(),
    listWords({ approved: false }),
    isWinter(),
    menLetIn(),
  ]);

  return (
    <div className="mx-auto max-w-[760px] space-y-10">
      <h1 className="heading-lg">Running the club</h1>
      {men >= HUNDRED - 10 && (
        <section className="rounded-xl border border-signal/30 bg-card p-5">
          <h2 className="text-lg font-black tracking-tight">
            {men >= HUNDRED ? "A hundred men are in. Events are open." : `${HUNDRED - men} to go until a hundred`}
          </h2>
          <p className="mt-1 leading-relaxed text-foreground/80">
            To do before the first event: build the vote where members choose the film or book. Then make the first issue of the
            magazine. Ask Claude for both.
          </p>
        </section>
      )}

      <section>
        <h2 className="text-lg font-black tracking-tight">At the door ({applications.length})</h2>
        {applications.length === 0 && <p className="mt-2 text-foreground/70">Nobody is waiting.</p>}
        <ul className="mt-4 space-y-4">
          {applications.map((a) => (
            <li key={a.memberId} className="elite-card">
              <p className="text-foreground/70">
                <strong className="text-foreground">{a.username}</strong>, {a.age}, applied {timeAgo(a.createdAt)}
              </p>
              {a.bio && <p className="prose-text mt-2 text-foreground/80">{a.bio}</p>}
              <p className="prose-text mt-3 text-foreground/90">{a.motivation}</p>
              <div className="mt-4 flex gap-2">
                <AdminButton action="application" id={a.memberId} value tone="solid">
                  Let him in
                </AdminButton>
                <AdminButton action="application" id={a.memberId} value={false} confirm="Press again to turn down">
                  Turn down
                </AdminButton>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-black tracking-tight">Reports ({reports.length})</h2>
        {reports.length === 0 && <p className="mt-2 text-foreground/70">No open reports.</p>}
        <ul className="mt-4 space-y-4">
          {reports.map((r) => (
            <li key={r.id} className="elite-card">
              <p className="text-foreground/70">
                <strong className="text-neon-amber">{r.reason}</strong>, reported by {r.reporter} {timeAgo(r.createdAt)}
              </p>
              <blockquote className="prose-text mt-3 rounded-lg bg-secondary p-4 text-foreground/90">
                <span className="mb-1 block text-sm font-bold">{r.author} wrote:</span>
                {r.body}
              </blockquote>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <AdminButton action="report" id={r.id} value tone="danger" confirm="Press again to remove">
                  {`Remove ${r.kind === "thread" ? "post" : r.kind}`}
                </AdminButton>
                <AdminButton action="report" id={r.id} value={false}>
                  Leave it up
                </AdminButton>
                <Link href={r.kind === "note" ? `/shelf/${r.workId}` : `/social/post/${r.threadId}`} className="px-3 py-2 text-sm font-semibold text-foreground/70 hover:text-foreground">
                  See it in place
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-black tracking-tight">Words for the dictionary ({words.length})</h2>
        {words.length === 0 && <p className="mt-2 text-foreground/70">Nothing to read.</p>}
        <ul className="mt-4 space-y-4">
          {words.map((w) => (
            <li key={w.id} className="elite-card">
              <p>
                <strong>{w.term}</strong> {w.by && <span className="text-sm text-foreground/60">from {w.by}</span>}
              </p>
              <p className="prose-text mt-2 text-foreground/80">{w.meaning}</p>
              <div className="mt-4 flex gap-2">
                <AdminButton action="word" id={w.id} value tone="solid">
                  Add it
                </AdminButton>
                <AdminButton action="word" id={w.id} value={false} confirm="Press again to delete">
                  Leave it out
                </AdminButton>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black tracking-tight">Snow and lights</h2>
          <p className="mt-1 text-foreground/70">{winter ? "On for everyone." : "Off."} Changes at once.</p>
        </div>
        <AdminButton key={String(winter)} action="winter" id={0} value={!winter}>
          {winter ? "Turn off" : "Turn on"}
        </AdminButton>
      </section>

      <section>
        <h2 className="text-lg font-black tracking-tight">Members</h2>
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
          {people.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <p className="min-w-0">
                <span className="block truncate font-semibold">{m.username}</span>
                <span className="text-sm text-foreground/60">{STATUS[m.status]}</span>
              </p>
              {m.id === viewer.id ? (
                <span className="text-sm text-foreground/60">You</span>
              ) : m.status === "approved" ? (
                <AdminButton action="access" id={m.id} value={false} tone="danger" confirm="Press again to ban">
                  Ban
                </AdminButton>
              ) : (
                <AdminButton action="access" id={m.id} value>
                  Let back in
                </AdminButton>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
