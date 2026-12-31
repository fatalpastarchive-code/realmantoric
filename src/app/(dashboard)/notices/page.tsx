import type { Metadata } from "next";
import Link from "next/link";
import { MarkRead } from "@/components/social/MarkRead";
import { PhoneSwitch } from "@/components/social/PhoneSwitch";
import { NOTICE_TEXT, noticeUrl } from "@/lib/notices";
import { listNotices, unreadCount } from "@/lib/queries";
import { timeAgo } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Notices" };

export default async function NoticesPage() {
  const viewer = await requireMember();
  const [items, unread] = await Promise.all([listNotices(viewer.id), unreadCount(viewer.id)]);

  return (
    <div className="mx-auto max-w-[680px]">
      {unread > 0 && <MarkRead />}
      <h1 className="heading-lg">Notices</h1>
      <PhoneSwitch />
      {items.length === 0 ? (
        <p className="elite-card mt-5 text-foreground/70">Quiet for now. Replies and mentions will show up here.</p>
      ) : (
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
          {items.map((n) => (
            <li key={n.id}>
              <Link
                href={noticeUrl(n)}
                className="block px-5 py-4 hover:bg-white/[0.03]"
              >
                <span className="text-foreground/80">
                  <strong className="font-bold text-foreground">{n.actor}</strong> {NOTICE_TEXT[n.kind]}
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
