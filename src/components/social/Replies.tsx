import Link from "next/link";
import type { listReplies } from "@/lib/queries";
import { fullDate, timeAgo } from "@/lib/time";
import type { ApprovedViewer } from "@/lib/viewer";
import { Crest } from "./Crest";
import { PostMenu } from "./PostMenu";
import { Prose } from "./Prose";

type Props = {
  replies: Awaited<ReturnType<typeof listReplies>>;
  viewer: ApprovedViewer;
  threadAuthorId: number;
};

export function Replies({ replies, viewer, threadAuthorId }: Props) {
  return replies.length === 0 ? (
        <p className="px-1 text-foreground/70">No replies yet.</p>
      ) : (
        <ol aria-label="Replies" className="divide-y divide-border border-t border-border">
          {replies.map((r) => {
            const mine = r.authorId === viewer.id;
            return (
              <li key={r.id} className="flex gap-3 py-5 sm:gap-4 sm:px-5">
                <Crest name={r.author} wears={r.wears} className="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-foreground/60">
                      <Link href={`/profile/${r.author}`} className={`font-bold hover:underline ${mine ? "text-signal" : "text-foreground"}`}>
                        {r.author}
                      </Link>
                      {r.authorId === threadAuthorId && " (author)"}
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
                  <Prose text={r.body} className="member-text mt-1 text-base text-foreground/90" />
                </div>
              </li>
            );
          })}
        </ol>
      );
}
