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
  story: {
    one: "Story",
    many: "Stories",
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
  game: {
    one: "Game",
    many: "Games",
    creator: "Studio",
    status: { want: "Want to play", current: "Playing", done: "Played" },
    now: "Playing",
  },
  album: {
    one: "Album",
    many: "Albums",
    creator: "Artist",
    status: { want: "Want to hear", current: "Listening", done: "Heard" },
    now: "Listening",
  },
  podcast: {
    one: "Podcast",
    many: "Podcasts",
    creator: "Host",
    status: { want: "Want to hear", current: "Listening", done: "Heard" },
    now: "Listening",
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

/** Lowest score that still belongs in each tier, for the club's averages and a member's own ratings alike. */
export const TIERS = [
  { id: "S", from: 9 },
  { id: "A", from: 8 },
  { id: "B", from: 7 },
  { id: "C", from: 5 },
  { id: "D", from: 0 },
] as const;

export function tierOf(score: number) {
  // Rounded the way the page shows it, so a displayed 9.0 is never in A.
  const shown = Math.round(score * 10) / 10;
  return TIERS.find((t) => shown >= t.from)!.id;
}
