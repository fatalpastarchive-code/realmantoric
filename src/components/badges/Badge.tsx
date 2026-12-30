import { useId } from "react";
import { findBadge, findRank } from "@/lib/badges";

/** One outline per rank, so the rank still reads without colour. */
const FRAME: Record<number, string> = {
  1: "M32 4a28 28 0 1 1 0 56a28 28 0 0 1 0-56Z",
  2: "M32 3 57 17.5v29L32 61 7 46.5v-29Z",
  3: "M32 3c8 5.5 16 7.5 25 7.5V33c0 14-10 23-25 28C17 56 7 47 7 33V10.5C16 10.5 24 8.500 32 3Z",
  4: "M32 2l8.400 7.700 11.400-1.100 2.600 11.100L64 26l-4.500 10.400L64 47l-9.700 5.700-2.600 9.300-11.300-1.500L32 63l-8.400-2.500L12.300 62l-2.600-9.300L0 47l4.500-10.600L0 26l9.600-6.300 2.600-11.100 11.400 1.100Z",
  7: "M20 3H44L61 20V44L44 61H20L3 44V20Z",
  8: "M32 0 41 9H55V23L64 32 55 41V55H41L32 64 23 55H9V41L0 32 9 23V9H23Z",
  9: "M32 -1 39 7 51 3 53 15 64 21 58 32 64 43 53 49 51 61 39 57 32 65 25 57 13 61 11 49 0 43 6 32 0 21 11 15 13 3 25 7Z",
};

/** The team's medals are filled, where the others are only tinted. That is what makes them stand out in a list. */
const FILL: Record<number, { top: string; bottom: string; line: string }> = {
  7: { top: "#1f55c4", bottom: "#0a1c4d", line: "#dbe8ff" },
  8: { top: "#ffffff", bottom: "#9fabb9", line: "#12161c" },
  9: { top: "#8b2fd6", bottom: "#2f0b57", line: "#ffd97a" },
};

/** The medal itself: a frame in the colour of the rank with the badge's symbol inside. */
export function Medal({ badge, rank, className = "h-14 w-14" }: { badge: string; rank: number; className?: string }) {
  const id = useId();
  const kind = findBadge(badge);
  const level = findRank(rank);
  if (!kind || !level) return null;
  const team = FILL[level.rank];
  const line = team?.line ?? level.colour;

  return (
    <svg
      viewBox="-3 -3 70 70"
      role="img"
      aria-label={`${kind.name}, ${level.name}`}
      className={className}
      style={team ? { filter: `drop-shadow(0 0 5px color-mix(in srgb, ${team.top} 70%, transparent))` } : undefined}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={team?.top ?? level.colour} stopOpacity={team ? 1 : 0.34} />
          <stop offset="1" stopColor={team?.bottom ?? level.colour} stopOpacity={team ? 1 : 0.08} />
        </linearGradient>
      </defs>
      <path d={FRAME[level.rank]} fill="#0c0c0c" />
      <path d={FRAME[level.rank]} fill={`url(#${id})`} stroke={level.colour} strokeWidth="2.500" strokeLinejoin="round" />
      {team && (
        <path
          d={FRAME[level.rank]}
          transform="translate(5.120 5.120) scale(0.84)"
          fill="none"
          stroke={line}
          strokeOpacity="0.55"
          strokeWidth="1.300"
          strokeLinejoin="round"
        />
      )}
      <g transform="translate(17 17) scale(1.25)" fill="none" stroke={line} strokeWidth={team ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d={kind.symbol} />
      </g>
    </svg>
  );
}
