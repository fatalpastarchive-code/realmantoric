import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/shelf/EntryForm";
import { RemoveWork } from "@/components/shelf/RemoveWork";
import { Monogram } from "@/components/social/Monogram";
import { PostMenu } from "@/components/social/PostMenu";
import { Prose } from "@/components/social/Prose";
import { getEntry, getWork, listThreads, listWorkEntries } from "@/lib/queries";
import { byline, KINDS, MIN_RATINGS } from "@/lib/shelf";
import { timeAgo } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

export default async function WorkPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireMember();
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  const work = await getWork(Number(id), viewer.id);
  if (!work) notFound();

  const [entry, others, posts] = await Promise.all([
    getEntry(work.id, viewer.id),
    listWorkEntries(work.id, viewer.id),
    listThreads({ viewerId: viewer.id, workId: work.id }),
  ]);
  const kind = KINDS[work.kind];

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <Link href={`/shelf?kind=${work.kind}`} className="inline-block text-sm font-semibold text-foreground/70 hover:text-foreground">
        ← {kind.many}
      </Link>

      <header className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="heading-xl text-balance [overflow-wrap:anywhere]">{work.title}</h1>
          <p className="mt-2 text-lg text-foreground/70">{byline(work) || kind.one}</p>
        </div>
        {work.ratingAverage && work.ratingCount >= MIN_RATINGS ? (
          <p className="shrink-0 text-right">
            <span className="block text-5xl font-black leading-none tracking-tight tabular-nums">{work.ratingAverage.toFixed(1)}</span>
            <span className="mt-1 block text-sm text-foreground/60">from {work.ratingCount} men</span>
          </p>
        ) : null}
      </header>
      {work.ratingCount > 0 && work.ratingCount < MIN_RATINGS && (
        <p className="text-sm text-foreground/60">The club average appears after {MIN_RATINGS} ratings.</p>
      )}

      <EntryForm key={work.id} workId={work.id} kind={work.kind} entry={entry ?? null} />

      <section>
        <h2 className="text-lg font-black tracking-tight">On other shelves</h2>
        {others.length === 0 ? (
          <p className="mt-2 text-foreground/70">Nobody else yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {others.map((e) => (
              <li key={e.id} className="flex gap-4 py-4">
                <Monogram name={e.username} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm leading-relaxed text-foreground/60">
                      <Link href={`/profile/${e.username}`} className="font-bold text-foreground hover:underline">
                        {e.username}
                      </Link>{" "}
                      {e.rating ? (
                        <span className="font-black text-signal">{e.rating}/10</span>
                      ) : (
                        kind.status[e.status].toLowerCase()
                      )}
                      , {timeAgo(e.updatedAt)}
                    </p>
                    {e.note && (
                      <PostMenu kind="note" id={e.id} author={e.username} authorId={e.memberId} mine={false} canDelete={false} />
                    )}
                  </div>
                  {e.note && <Prose text={e.note} className="mt-1 text-foreground/90" />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {posts.items.length > 0 && (
        <section>
          <h2 className="text-lg font-black tracking-tight">Talked about in</h2>
          <ul className="mt-2 divide-y divide-border">
            {posts.items.map((t) => (
              <li key={t.id}>
                <Link href={`/social/post/${t.id}`} className="block py-3 hover:underline">
                  <span className="font-bold">{t.author}</span>
                  <span className="text-foreground/60">
                    , {timeAgo(t.createdAt)}, {t.replyCount === 1 ? "1 reply" : `${t.replyCount} replies`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {viewer.isAdmin && <RemoveWork workId={work.id} />}
    </div>
  );
}
