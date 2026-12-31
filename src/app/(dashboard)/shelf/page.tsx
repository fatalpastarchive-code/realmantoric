import type { Metadata } from "next";
import Link from "next/link";
import { Score, ShelfList } from "@/components/shelf/ShelfList";
import { listWorks, type WorkItem } from "@/lib/queries";
import { asKind, KIND_IDS, KINDS, MIN_RATINGS } from "@/lib/shelf";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "The shelf" };

function right(w: WorkItem) {
  if (w.myRating) return <Score value={String(w.myRating)} label="you" mine />;
  if (w.myStatus) return <span className="shrink-0 text-sm text-foreground/60">{KINDS[w.kind].status[w.myStatus]}</span>;
  if (w.ratingAverage && w.ratingCount >= MIN_RATINGS) return <Score value={w.ratingAverage.toFixed(1)} label="club" />;
  return null;
}

export default async function ShelfPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireMember();
  const params = await searchParams;
  const get = (k: string) => (Array.isArray(params[k]) ? params[k][0] : params[k]);
  const kind = asKind(get("kind"));
  const search = get("find")?.trim().slice(0, 100) || undefined;
  const page = Math.min(Math.max(Number.parseInt(get("page") ?? "", 10) || 0, 0), 500);
  const { items, more } = await listWorks({ viewerId: viewer.id, kind, search, page });

  const link = (next: { kind?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (next.kind) q.set("kind", next.kind);
    if (search) q.set("find", search);
    if (next.page) q.set("page", String(next.page));
    return `/shelf${q.size ? `?${q}` : ""}`;
  };
  const add = new URLSearchParams();
  if (kind) add.set("kind", kind);
  if (search) add.set("title", search);
  const addHref = `/shelf/add${add.size ? `?${add}` : ""}`;

  return (
    <div className="mx-auto max-w-[680px] space-y-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="heading-lg">The Shelf</h1>
          <p className="mt-1 text-foreground/70">What the club has read, watched, played and heard.</p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Link href={`/top?kind=${kind ?? "film"}`} className="rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm font-bold hover:border-white/20">
            Tier list
          </Link>
          <Link href={addHref} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/85">
            Add a title
          </Link>
        </div>
      </header>

      <form action="/shelf" role="search" className="flex gap-2">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <input
          type="search"
          name="find"
          defaultValue={search}
          key={search}
          placeholder="Title or maker"
          aria-label="Search the shelf"
          className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-secondary/40 px-4 text-base placeholder:text-foreground/60"
        />
        <button className="h-11 rounded-lg border border-border bg-secondary px-4 text-sm font-bold hover:border-white/20 cursor-pointer">
          Search
        </button>
      </form>

      <nav aria-label="Kind" className="flex flex-wrap gap-2">
        {[undefined, ...KIND_IDS].map((k) => (
          <Link
            key={k ?? "all"}
            href={link({ kind: k })}
            aria-current={kind === k ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-2.5 text-sm font-bold",
              kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70 hover:text-foreground",
            )}
          >
            {k ? KINDS[k].many : "All"}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="elite-card text-foreground/70">
          {search ? `“${search}” is not on the shelf yet. ` : "Nothing here yet. "}
          <Link href={addHref} className="font-semibold text-signal hover:underline">
            Add it
          </Link>
        </p>
      ) : (
        <ShelfList rows={items.map((w) => ({ ...w, workId: w.id, right: right(w) }))} />
      )}
      {(page > 0 || more) && (
        <div className="flex justify-between text-sm font-semibold">
          {page > 0 ? <Link href={link({ kind, page: page - 1 })}>← Back</Link> : <span />}
          {more && <Link href={link({ kind, page: page + 1 })}>More →</Link>}
        </div>
      )}
    </div>
  );
}
