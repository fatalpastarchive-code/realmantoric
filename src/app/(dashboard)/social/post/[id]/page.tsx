import Link from "next/link";
import { notFound } from "next/navigation";
import { Replies } from "@/components/social/Replies";
import { ReplyForm } from "@/components/social/ReplyForm";
import { Thread } from "@/components/social/Thread";
import { getThread, listReplies } from "@/lib/queries";
import { findRoom } from "@/lib/rooms";
import { findTag } from "@/lib/tags";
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

      <ReplyForm threadId={thread.id} author={thread.author} hint={findTag(thread.tag)?.reply} />

      <Replies replies={replies} viewer={viewer} threadAuthorId={thread.authorId} />
    </div>
  );
}
