import type { Metadata } from "next";
import Link from "next/link";
import { TierList } from "@/components/shelf/TierList";
import { topWorks } from "@/lib/queries";
import { asKind, KIND_IDS, KINDS, MIN_RATINGS } from "@/lib/shelf";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "What the club loves" };

export default async function TopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMember();
  const { kind: asked } = await searchParams;
  const kind = asKind(typeof asked === "string" ? asked : undefined) ?? "film";
  const items = await topWorks(kind, MIN_RATINGS);

  return (
    <div className="mx-auto max-w-[760px] space-y-5">
      <header>
        <h1 className="heading-lg">What the club loves</h1>
        <p className="mt-1 text-foreground/70">
          Sorted by the club&apos;s own average. A title needs {MIN_RATINGS} ratings to get in. Open one to read the reviews.
        </p>
      </header>
      <nav aria-label="Kind" className="flex flex-wrap gap-2">
        {KIND_IDS.map((k) => (
          <Link
            key={k}
            href={`/top?kind=${k}`}
            aria-current={kind === k ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-2.5 text-sm font-bold",
              kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70 hover:text-foreground",
            )}
          >
            {KINDS[k].many}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p className="elite-card text-foreground/70">
          No {KINDS[kind].many.toLowerCase()} with {MIN_RATINGS} ratings yet.{" "}
          <Link href={`/shelf?kind=${kind}`} className="font-semibold text-signal hover:underline">
            Rate what you know
          </Link>
        </p>
      ) : (
        <TierList items={items} decimals={1} />
      )}
    </div>
  );
}
