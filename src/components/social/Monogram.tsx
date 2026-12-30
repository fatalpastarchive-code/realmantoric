import { cn } from "@/lib/utils";

/** Members are shown by initial. There are no profile pictures. */
export function Monogram({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-lg border border-border bg-secondary text-base font-black uppercase text-foreground",
        className,
      )}
    >
      {name.replace(/^_+/, "").charAt(0) || "_"}
    </span>
  );
}
