import Link from "next/link";
import { byline } from "@/lib/shelf";

type Row = { workId: number; title: string; creator: string; year: number | null; note?: string; right?: React.ReactNode };

/** Titles set in type, the way a spine would be. */
export function ShelfList({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {rows.map((r) => (
        <li key={r.workId}>
          <Link href={`/shelf/${r.workId}`} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.03]">
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-black leading-snug tracking-tight [overflow-wrap:anywhere]">{r.title}</span>
              {byline(r) && <span className="block text-sm text-foreground/60">{byline(r)}</span>}
              {r.note && <span className="mt-1 line-clamp-2 block text-foreground/80">{r.note}</span>}
            </span>
            {r.right}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Score({ value, label, mine = false }: { value: string; label?: string; mine?: boolean }) {
  return (
    <span className="shrink-0 text-right">
      <span className={`block text-2xl font-black leading-none tabular-nums ${mine ? "text-signal" : "text-foreground"}`}>{value}</span>
      {label && <span className="mt-1 block text-xs text-foreground/60">{label}</span>}
    </span>
  );
}
