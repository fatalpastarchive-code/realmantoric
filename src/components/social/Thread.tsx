import Link from "next/link";
import type { ThreadItem } from "@/lib/queries";
import { KINDS } from "@/lib/shelf";
import { findRoom } from "@/lib/rooms";
import { findTag } from "@/lib/tags";
import { fullDate, timeAgo } from "@/lib/time";
import type { ApprovedViewer } from "@/lib/viewer";
import { Crest } from "./Crest";
import { PostMenu } from "./PostMenu";
import { Prose } from "./Prose";
import { QuietButton } from "./RespectButton";
import { Verdict } from "./Verdict";

const FOLD = 600;

function fold(text: string) {
  const lines = text.split("\n").slice(0, 10).join("\n");
  if (lines.length <= FOLD) return lines;
  return lines.slice(0, FOLD).replace(/\s+\S*$/, "");
}

export function Thread({ thread, viewer, full = false }: { thread: ThreadItem; viewer: ApprovedViewer; full?: boolean }) {
  const href = `/social/post/${thread.id}`;
  const room = findRoom(thread.room);
  const tag = findTag(thread.tag);
  const mine = thread.authorId === viewer.id;
  const shown = full ? thread.body : fold(thread.body);
  const cut = shown.length < thread.body.length;
  const Title = full ? "h1" : "h2";

  return (
    <article className="flex gap-3 px-4 py-5 sm:gap-4 sm:px-5">
      <Crest name={thread.author} wears={thread.wears} className="h-11 w-11" />
      <div className="min-w-0 flex-1">
        <header className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm leading-relaxed text-foreground/60">
            <Link href={`/profile/${thread.author}`} className={`font-bold hover:underline ${mine ? "text-signal" : "text-foreground"}`}>
              {thread.author}
            </Link>{" "}
            in{" "}
            <Link href={`/social/feed?room=${thread.room}`} className="font-medium hover:text-foreground hover:underline">
              {room?.name ?? thread.room}
            </Link>
            <span aria-hidden>, </span>
            <time dateTime={new Date(thread.createdAt).toISOString()} title={fullDate(thread.createdAt)}>
              {timeAgo(thread.createdAt)}
            </time>
          </p>
          <PostMenu
            kind="thread"
            id={thread.id}
            author={thread.author}
            authorId={thread.authorId}
            mine={mine}
            canDelete={mine || viewer.isAdmin}
            leaveTo={full ? "/social/feed" : undefined}
          />
        </header>

        {tag && (
          <Link
            href={tag.id === "weekly" ? "/weekly" : `/social/feed?tag=${tag.id}`}
            className="mt-1 inline-block rounded-md border border-signal/30 px-2 py-0.5 text-xs font-bold text-signal hover:bg-signal/10"
          >
            {tag.name}
          </Link>
        )}

        {thread.title && (
          <Title className={`member-text mt-1 text-balance font-black tracking-tight text-foreground ${full ? "text-2xl sm:text-3xl" : "text-xl"}`}>
            {full ? thread.title : <Link href={href}>{thread.title}</Link>}
          </Title>
        )}

        {thread.work && (
          <p className="mt-1 text-lg leading-snug">
            <Link href={`/shelf/${thread.work.id}`} className="font-black tracking-tight text-foreground hover:underline">
              {thread.work.title}
            </Link>{" "}
            <span className="text-base text-foreground/60">
              {KINDS[thread.work.kind].one}
              {thread.work.year ? `, ${thread.work.year}` : ""}
            </span>
            {thread.rating && <span className="ml-2 whitespace-nowrap font-black text-signal">{thread.rating}/10</span>}
          </p>
        )}

        <Prose text={cut ? `${shown}…` : shown} className={`member-text mt-2 text-foreground/90 ${full ? "text-[17px]" : "text-base"}`} />
        {cut && (
          <Link href={href} className="mt-2 inline-block text-sm font-semibold text-signal hover:underline">
            Read the rest
          </Link>
        )}

        {tag?.id === "recommend" && (
          <Verdict
            threadId={thread.id}
            mine={mine}
            answer={thread.myVerdict === null ? null : Boolean(thread.myVerdict)}
            useful={thread.useful}
            total={thread.verdicts}
          />
        )}

        <footer className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          {!full && (
            <Link href={href} className="-m-2 p-2 text-sm font-semibold text-foreground/60 hover:text-foreground">
              {thread.replyCount === 0 ? "Reply" : thread.replyCount === 1 ? "1 reply" : `${thread.replyCount} replies`}
            </Link>
          )}
          {mine ? (
            !!thread.respectCount && (
              <span className="text-sm text-foreground/60">
                {thread.respectCount} {thread.respectCount === 1 ? "man respects" : "men respect"} this. Only you see this.
              </span>
            )
          ) : (
            <QuietButton kind="post" id={thread.id} active={thread.respected} />
          )}
          <QuietButton kind="save" id={thread.id} active={thread.saved} />
        </footer>
      </div>
    </article>
  );
}

export function ThreadList({
  threads,
  viewer,
  next,
  moreHref,
  empty,
}: {
  threads: ThreadItem[];
  viewer: ApprovedViewer;
  next: number | null;
  moreHref: string;
  empty: string;
}) {
  if (threads.length === 0) {
    return <p className="elite-card text-foreground/70">{empty}</p>;
  }
  return (
    <>
      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {threads.map((t) => (
          <Thread key={t.id} thread={t} viewer={viewer} />
        ))}
      </div>
      <div className="py-4 text-center text-sm text-foreground/60">
        {next ? (
          <Link
            href={`${moreHref}${moreHref.includes("?") ? "&" : "?"}before=${next}`}
            className="inline-block rounded-lg border border-border px-5 py-2.5 font-semibold text-foreground hover:border-white/20"
          >
            Older posts
          </Link>
        ) : (
          "That's everything. Go live your day."
        )}
      </div>
    </>
  );
}
