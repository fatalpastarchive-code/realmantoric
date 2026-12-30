"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LibraryBig, MessagesSquare, DoorOpen, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { username: string; isAdmin: boolean; unread: number; waiting: number };

export function useNavItems({ username, isAdmin, unread, waiting }: Props) {
  return [
    { label: "Feed", href: "/social/feed", icon: MessagesSquare, badge: 0 },
    { label: "Club", href: "/social/rooms", icon: DoorOpen, badge: 0 },
    { label: "Shelf", href: "/shelf", icon: LibraryBig, badge: 0 },
    { label: "Notices", href: "/notices", icon: Bell, badge: unread },
    { label: "Profile", href: `/profile/${username}`, icon: User, badge: 0 },
    ...(isAdmin ? [{ label: "Admin", href: "/admin", icon: ShieldCheck, badge: waiting }] : []),
  ];
}

/** The pressed item dims until its page arrives, so a slow connection does not look like a dead button. */
function Label({ children }: { children: string }) {
  const { pending } = useLinkStatus();
  return <span className={cn("transition-opacity delay-100", pending && "animate-pulse opacity-50")}>{children}</span>;
}

export function Nav({ variant, ...props }: Props & { variant: "top" | "bottom" }) {
  const pathname = usePathname();
  const items = useNavItems(props);

  return (
    <nav
      aria-label="Main"
      className={
        variant === "top"
          ? "hidden items-center gap-0.5 rounded-lg border border-border/60 bg-secondary/40 p-1 md:flex"
          : "fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      }
    >
      {items.map(({ label, href, icon: Icon, badge }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center transition-colors",
              variant === "top"
                ? "gap-2 rounded-md px-3 py-2 text-xs font-bold"
                : "h-[60px] flex-1 flex-col justify-center gap-1 text-[11px] font-semibold",
              variant === "top" && active && "bg-primary text-primary-foreground",
              variant === "bottom" && active && "text-foreground",
              !active && "text-foreground/60 hover:text-foreground",
            )}
          >
            <Icon className={variant === "top" ? "h-3.5 w-3.5" : "h-5 w-5"} aria-hidden />
            <Label>{label}</Label>
            {badge > 0 && (
              <span
                className={cn(
                  "min-w-4 rounded-full bg-signal px-1 text-center text-[10px] font-bold leading-4 text-black",
                  variant === "bottom" && "absolute left-1/2 top-1.5 ml-1.5",
                )}
              >
                {badge > 99 ? "99+" : badge}
                <span className="sr-only"> new</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
