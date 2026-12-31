import { Search } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Nav } from "@/components/layout/Nav";
import { NoticeBell } from "@/components/layout/NoticeBell";
import { Lights } from "@/components/winter/Winter";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";

type Props = { username: string; isAdmin: boolean; unread: number; waiting: number; winter: boolean; wears: string | null };

export function Topbar({ winter, wears, unread, ...props }: Props) {
  return (
    <>
      <header className="glass sticky top-0 z-50 w-full border-b border-border">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 md:h-16">
          <Logo />
          <Nav variant="top" {...props} />
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <form
              action="/social/feed"
              role="search"
              className="flex min-w-0 items-center gap-2 rounded-lg border border-border/60 bg-secondary/40 px-3 focus-within:border-white/25"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-foreground/60" aria-hidden />
              <input
                type="search"
                name="q"
                placeholder="Search posts"
                aria-label="Search posts"
                className="h-9 w-28 min-w-0 bg-transparent text-base outline-none placeholder:text-foreground/60 md:text-sm lg:w-36"
              />
            </form>
            <NoticeBell unread={unread} />
            <ProfileDropdown username={props.username} wears={wears} />
          </div>
        </div>
        {winter && <Lights />}
      </header>
      <Nav variant="bottom" {...props} />
    </>
  );
}
