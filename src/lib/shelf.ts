import type { EntryStatus, WorkKind } from "@/db/schema";

export const KINDS: Record<
  WorkKind,
  { one: string; many: string; creator: string; status: Record<EntryStatus, string>; now: string }
> = {
  book: {
    one: "Book",
    many: "Books",
    creator: "Author",
    status: { want: "Want to read", current: "Reading", done: "Read" },
    now: "Reading",
  },
  film: {
    one: "Film",
    many: "Films",
    creator: "Director",
    status: { want: "Want to watch", current: "Watching", done: "Watched" },
    now: "Watching",
  },
  series: {
    one: "Series",
    many: "Series",
    creator: "Creator",
    status: { want: "Want to watch", current: "Watching", done: "Watched" },
    now: "Watching",
  },
};

export const KIND_IDS = Object.keys(KINDS) as WorkKind[];

export function asKind(value: string | undefined): WorkKind | undefined {
  return KIND_IDS.find((k) => k === value);
}

export function byline(work: { creator: string; year: number | null }) {
  return [work.creator, work.year].filter(Boolean).join(", ");
}

/** The club's average means little with one or two votes, so it waits for three. */
export const MIN_RATINGS = 3;
