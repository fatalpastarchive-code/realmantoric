"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

/** Dims until the page arrives, like the names in the menu. */
function Icon({ filled }: { filled: boolean }) {
  const { pending } = useLinkStatus();
  return <Bell className={cn("h-5 w-5 transition-opacity delay-100", filled && "fill-current", pending && "animate-pulse opacity-50")} aria-hidden />;
}

/** The way to the notices, next to the member's crest, with the number of new ones. */
export function NoticeBell({ unread }: { unread: number }) {
  const active = usePathname().startsWith("/notices");
  return (
    <Link
      href="/notices"
      title="Notices"
      aria-label={unread > 0 ? `Notices, ${unread} new` : "Notices"}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-secondary/40 hover:text-foreground",
        active ? "text-foreground" : "text-foreground/60",
      )}
    >
      <Icon filled={active} />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-signal px-1 text-center text-[10px] font-bold leading-4 text-black"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
