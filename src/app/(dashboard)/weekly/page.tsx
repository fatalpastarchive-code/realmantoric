import type { Metadata } from "next";
import Link from "next/link";
import { Composer } from "@/components/social/Composer";
import { Replies } from "@/components/social/Replies";
import { ReplyForm } from "@/components/social/ReplyForm";
import { Thread } from "@/components/social/Thread";
import { listReplies, listThreads } from "@/lib/queries";
import { fullDate } from "@/lib/time";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Topic of the week" };

export default async function WeeklyPage() {
  const viewer = await requireMember();
  const { items } = await listThreads({ viewerId: viewer.id, tag: "weekly" });
  const [now, ...past] = items;
  const replies = now ? await listReplies(now.id, viewer.id) : [];

  return (
    <div className="mx-auto max-w-[680px] space-y-5">
      <header>
        <h1 className="heading-lg">Topic of the week</h1>
        <p className="mt-1 text-foreground/70">One question for the whole club. Take your time with the answer.</p>
      </header>

      {now ? (
        <>
          <div className="rounded-xl border border-border bg-card">
            <Thread thread={now} viewer={viewer} full />
          </div>
          <ReplyForm threadId={now.id} author={now.author} />
          <Replies replies={replies} viewer={viewer} threadAuthorId={now.authorId} />
        </>
      ) : (
        <p className="elite-card text-foreground/70">No topic yet. The first one is on its way.</p>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="text-lg font-black tracking-tight">Earlier topics</h2>
          <ul className="mt-2 divide-y divide-border">
            {past.map((t) => (
              <li key={t.id}>
                <Link href={`/social/post/${t.id}`} className="block py-3 hover:underline">
                  <span className="font-bold">{t.title}</span>
                  <span className="text-foreground/60">
                    , {fullDate(t.createdAt)}, {t.replyCount === 1 ? "1 answer" : `${t.replyCount} answers`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {viewer.isAdmin && (
        <section className="border-t border-border pt-5">
          <h2 className="mb-3 text-lg font-black tracking-tight">Admin: open a new topic</h2>
          <Composer weekly />
        </section>
      )}
    </div>
  );
}
