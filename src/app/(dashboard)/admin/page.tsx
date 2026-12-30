import Link from "next/link";
import { AdminButton } from "@/components/social/AdminButton";
import { listMembers, openReports, pendingApplications } from "@/lib/queries";
import { timeAgo } from "@/lib/time";
import { requireAdmin } from "@/lib/viewer";

const STATUS: Record<string, string> = { approved: "Member", denied: "Turned down", banned: "Banned" };

export default async function AdminPage() {
  const viewer = await requireAdmin();
  const [applications, reports, people] = await Promise.all([pendingApplications(), openReports(), listMembers()]);

  return (
    <div className="mx-auto max-w-[760px] space-y-10">
      <h1 className="heading-lg">Running the club</h1>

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
