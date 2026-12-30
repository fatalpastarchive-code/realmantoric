import Link from "next/link";
import { MarkRead } from "@/components/social/MarkRead";
import { listNotices, unreadCount } from "@/lib/queries";
import { timeAgo } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

const TEXT = {
  reply: "replied to your post",
  mention: "mentioned you",
  respect: "respects your post",
  follow: "started following you",
  review: "respects your review",
  host: "is your host. He will show you around",
  badge: "gave you a badge",
  guest: "is new here, and you are his host. Say hello",
};

export default async function NoticesPage() {
  const viewer = await requireMember();
  const [items, unread] = await Promise.all([listNotices(viewer.id), unreadCount(viewer.id)]);

  return (
    <div className="mx-auto max-w-[680px]">
      {unread > 0 && <MarkRead />}
      <h1 className="heading-lg">Notices</h1>
      {items.length === 0 ? (
        <p className="elite-card mt-5 text-foreground/70">Quiet for now. Replies and mentions will show up here.</p>
      ) : (
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
          {items.map((n) => (
            <li key={n.id}>
              <Link
                href={n.threadId ? `/social/post/${n.threadId}` : n.workId ? `/shelf/${n.workId}` : n.kind === "badge" ? "/profile" : `/profile/${n.actor}`}
                className="block px-5 py-4 hover:bg-white/[0.03]"
              >
                <span className="text-foreground/80">
                  <strong className="font-bold text-foreground">{n.actor}</strong> {TEXT[n.kind]}
                  <span className="text-sm text-foreground/60">, {timeAgo(n.createdAt)}</span>
                </span>
                {n.excerpt && <span className="mt-0.5 block truncate text-sm text-foreground/60">{n.excerpt}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
