import { useId } from "react";
import { Medal } from "@/components/badges/Badge";
import { armsOf } from "@/lib/arms";
import { cn } from "@/lib/utils";

const SHIELD = "M32 3c8 5.500 16 7.500 25 7.500V33c0 14-10 23-25 28C17 56 7 47 7 33V10.500C16 10.500 24 8.500 32 3Z";

/** A member's own arms, drawn from his name. */
export function Arms({ name, className }: { name: string; className?: string }) {
  const id = useId();
  const { division, colours, charge } = armsOf(name);
  return (
    <svg viewBox="-2 -1 68 66" aria-hidden className={cn("shrink-0", className)}>
      <clipPath id={id}>
        <path d={SHIELD} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="-2" y="-2" width="70" height="70" fill={colours[0]} />
        <path d={division} fill={colours[1]} />
        <path d={charge} fill={colours[2]} fillRule="evenodd" />
      </g>
      <path d={SHIELD} fill="none" stroke={colours[2]} strokeOpacity="0.55" strokeWidth="2.500" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * What stands next to a name instead of a picture: the badge he wears, or his own arms.
 * `wears` comes from the database as "badge:rank", or empty.
 */
export function Crest({ name, wears, className = "h-10 w-10" }: { name: string; wears?: string | null; className?: string }) {
  const [badge, rank] = (wears ?? "").split(":");
  if (badge && rank) return <Medal badge={badge} rank={Number(rank)} className={cn("shrink-0", className)} />;
  return <Arms name={name} className={className} />;
}
