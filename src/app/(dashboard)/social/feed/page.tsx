import Link from "next/link";
import { Composer } from "@/components/social/Composer";
import { ThreadList } from "@/components/social/Thread";
import { listThreads, newestMembers } from "@/lib/queries";
import { findRoom, ROOMS } from "@/lib/rooms";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireMember();
  const params = await searchParams;
  const room = findRoom(one(params.room));
  const following = one(params.show) === "following";
  const search = one(params.q)?.trim().slice(0, 100) || undefined;
  const before = Number.parseInt(one(params.before) ?? "", 10) || undefined;

  const [{ items, next }, newest] = await Promise.all([
    listThreads({ viewerId: viewer.id, room: room?.id, following, search, before }),
    newestMembers(),
  ]);

  const query = new URLSearchParams();
  if (room) query.set("room", room.id);
  if (following) query.set("show", "following");
  if (search) query.set("q", search);
  const self = `/social/feed${query.size ? `?${query}` : ""}`;

  const heading = search ? `Posts with “${search}”` : room ? room.name : following ? "People you follow" : "The Sanctum";
  const sub = search
    ? null
    : room
      ? room.about
      : following
        ? "Only the men you follow, newest first."
        : "Everything from every room, newest first.";
  const empty = search
    ? "Nothing matches. Try a different word."
    : following
      ? "Nothing here yet. Open a member's name and follow him to see his posts here."
      : before
        ? "Nothing older than this."
        : "Nobody has written here yet. Start it off.";

  const side = "block rounded-lg px-3 py-2 text-sm font-semibold transition-colors";

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_240px]">
      <aside className="sticky top-24 hidden lg:block">
        <nav aria-label="Rooms" className="space-y-0.5">
          {[
            { href: "/social/feed", label: "All rooms", active: !room && !following && !search },
            { href: "/social/feed?show=following", label: "Following", active: following },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(side, l.active ? "bg-white/5 text-signal" : "text-foreground/70 hover:bg-white/5 hover:text-foreground")}
            >
              {l.label}
            </Link>
          ))}
          <div className="!my-3 border-t border-border" />
          {ROOMS.map((r) => (
            <Link
              key={r.id}
              href={`/social/feed?room=${r.id}`}
              className={cn(side, room?.id === r.id ? "bg-white/5 text-signal" : "text-foreground/70 hover:bg-white/5 hover:text-foreground")}
            >
              {r.name}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="mx-auto w-full max-w-[680px] space-y-5">
        <header>
          <h1 className="heading-lg text-foreground [overflow-wrap:anywhere]">{heading}</h1>
          {sub && <p className="mt-1 text-foreground/70">{sub}</p>}
          <div className="mt-4 flex gap-2 lg:hidden">
            {[
              { href: "/social/feed", label: "Everyone", active: !following && !room && !search },
              { href: "/social/feed?show=following", label: "Following", active: following },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-lg px-4 py-2.5 text-sm font-bold",
                  l.active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70",
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </header>
        {!search && !following && !before && <Composer key={room?.id ?? "all"} room={room?.id} />}
        <ThreadList threads={items} viewer={viewer} next={next} moreHref={self} empty={empty} />
      </div>

      <aside className="sticky top-24 hidden space-y-6 xl:block">
        <section>
          <h2 className="text-sm font-bold text-foreground">New in the club</h2>
          <ul className="mt-3 space-y-3">
            {newest.map((m) => (
              <li key={m.id}>
                <Link href={`/profile/${m.username}`} className="group block">
                  <span className="text-sm font-semibold text-foreground/90 group-hover:underline">{m.username}</span>
                  {m.bio && <span className="line-clamp-2 text-sm text-foreground/60">{m.bio}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="border-t border-border pt-5 text-sm leading-relaxed text-foreground/70">
          Write it yourself. No AI posts, no videos, no selling.{" "}
          <Link href="/rules" className="font-semibold text-foreground underline underline-offset-4">
            House rules
          </Link>
        </section>
      </aside>
    </div>
  );
}
