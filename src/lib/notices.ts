import type { NoticeKind } from "@/db/schema";

/** Read after a member's name, on the notices page and on phones. */
export const NOTICE_TEXT: Record<NoticeKind, string> = {
  reply: "replied to your post",
  mention: "mentioned you",
  respect: "respects your post",
  follow: "started following you",
  review: "respects your review",
  host: "is your host. He will show you around",
  badge: "gave you a badge",
  guest: "is new here, and you are his host. Say hello",
};

export function noticeUrl(n: { kind: NoticeKind; threadId?: number | null; workId?: number | null; actor: string }) {
  if (n.threadId) return `/social/post/${n.threadId}`;
  if (n.workId) return `/shelf/${n.workId}`;
  return n.kind === "badge" ? "/profile" : `/profile/${n.actor}`;
}
