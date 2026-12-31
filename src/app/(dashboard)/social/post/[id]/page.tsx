import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Replies } from "@/components/social/Replies";
import { ReplyForm } from "@/components/social/ReplyForm";
import { Thread } from "@/components/social/Thread";
import { getThread, listReplies } from "@/lib/queries";
import { findRoom } from "@/lib/rooms";
import { findTag } from "@/lib/tags";
import { getViewer, isApproved, requireMember } from "@/lib/viewer";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const viewer = await getViewer();
  const { id } = await params;
  if (!isApproved(viewer) || !/^\d{1,15}$/.test(id)) return {};
  const thread = await getThread(Number(id), viewer.id);
  return { title: thread && (thread.title || thread.work?.title || `Post by ${thread.author}`) };
}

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
