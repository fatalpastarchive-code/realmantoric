import Link from "next/link";
import { cn } from "@/lib/utils";

/** The name in the top left corner. On every page it leads back to the front page. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="Mantoric, front page" className={cn("inline-block shrink-0 select-none rounded-md", className)}>
      <span className="text-xl font-black tracking-tight text-white font-display">Mantoric</span>
    </Link>
  );
}
