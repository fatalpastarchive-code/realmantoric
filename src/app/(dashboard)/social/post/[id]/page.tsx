import Link from "next/link";
import { notFound } from "next/navigation";
import { Monogram } from "@/components/social/Monogram";
import { PostMenu } from "@/components/social/PostMenu";
import { Prose } from "@/components/social/Prose";
import { ReplyForm } from "@/components/social/ReplyForm";
import { Thread } from "@/components/social/Thread";
import { getThread, listReplies } from "@/lib/queries";
import { findRoom } from "@/lib/rooms";
import { fullDate, timeAgo } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireMember();
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  const thread = await getThread(Number(id), viewer.id);
  if (!thread) notFound();
  const replies = await listReplies(thread.id, viewer.id);

  return (
    <div className="mx-auto max-w-[680px] space-y-5">
      <Link href={`/social/feed?room=${thread.room}`} className="inline-block text-sm font-semibold text-foreground/70 hover:text-foreground">
        ← {findRoom(thread.room)?.name ?? "Feed"}
      </Link>
      <div className="rounded-xl border border-border bg-card">
        <Thread thread={thread} viewer={viewer} full />
      </div>

      <ReplyForm threadId={thread.id} author={thread.author} />

      {replies.length === 0 ? (
        <p className="px-1 text-foreground/70">No replies yet.</p>
      ) : (
        <ol aria-label="Replies" className="divide-y divide-border border-t border-border">
          {replies.map((r) => {
            const mine = r.authorId === viewer.id;
            return (
              <li key={r.id} className="flex gap-3 py-5 sm:gap-4 sm:px-5">
                <Monogram name={r.author} className={mine ? "border-signal/40 text-signal" : undefined} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-foreground/60">
                      <Link href={`/profile/${r.author}`} className="font-bold text-foreground hover:underline">
                        {r.author}
                      </Link>
                      {r.authorId === thread.authorId && " (author)"}
                      <span aria-hidden>, </span>
                      <time dateTime={new Date(r.createdAt).toISOString()} title={fullDate(r.createdAt)}>
                        {timeAgo(r.createdAt)}
                      </time>
                    </p>
                    <PostMenu
                      kind="reply"
                      id={r.id}
                      author={r.author}
                      authorId={r.authorId}
                      mine={mine}
                      canDelete={mine || viewer.isAdmin}
                    />
                  </div>
                  <Prose text={r.body} className="mt-1 text-base text-foreground/90" />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
