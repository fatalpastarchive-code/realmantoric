import type { Metadata } from "next";
import { ThreadList } from "@/components/social/Thread";
import { listThreads } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireMember();
  const { before } = await searchParams;
  const { items, next } = await listThreads({
    viewerId: viewer.id,
    saved: true,
    before: Number.parseInt(String(before ?? ""), 10) || undefined,
  });
  return (
    <div className="mx-auto max-w-[680px] space-y-5">
      <header>
        <h1 className="heading-lg">Saved</h1>
        <p className="mt-1 text-foreground/70">Posts you kept. Only you see this page.</p>
      </header>
      <ThreadList threads={items} viewer={viewer} next={next} moreHref="/saved" empty="Nothing yet. Press Save under a post to keep it here." />
    </div>
  );
}
