import type { Metadata } from "next";
import Link from "next/link";
import { Composer } from "@/components/social/Composer";
import { ThreadList } from "@/components/social/Thread";
import { HostCard } from "@/components/social/HostCard";
import { findMembers, getTour, listThreads, listWords, listWorks, newestMembers } from "@/lib/queries";
import { LayoutGrid, Users, type LucideIcon } from "lucide-react";
import { ICONS } from "@/lib/icons";
import { PLACES } from "@/lib/places";
import { findRoom, ROOMS } from "@/lib/rooms";
import { KINDS } from "@/lib/shelf";
import { findTag } from "@/lib/tags";
import { hoursSince } from "@/lib/time";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

type Search = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Search): Promise<Metadata> {
  const params = await searchParams;
  const search = one(params.q)?.trim().slice(0, 60);
  if (search) return { title: `Search: ${search}` };
  const place = findTag(one(params.tag)) ?? findRoom(one(params.room));
  return { title: place?.name ?? (one(params.show) === "following" ? "Following" : "The Main Hall") };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function Symbol({ icon: Icon }: { icon?: LucideIcon }) {
  return Icon ? <Icon aria-hidden className="h-4 w-4 shrink-0 opacity-80" /> : null;
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireMember();
  const params = await searchParams;
  const room = findRoom(one(params.room));
  const tag = findTag(one(params.tag));
  const byUse = tag?.id === "recommend" && one(params.sort) === "useful";
  const following = one(params.show) === "following";
  const search = one(params.q)?.trim().slice(0, 100) || undefined;
  const before = Number.parseInt(one(params.before) ?? "", 10) || undefined;

  const [{ items, next }, newest, tour, words, titles, men] = await Promise.all([
    listThreads({ viewerId: viewer.id, room: room?.id, tag: tag?.id, byUse, following, search, before }),
    newestMembers(),
    getTour(viewer.id),
    search ? listWords({ approved: true, search }) : [],
    search ? listWorks({ viewerId: viewer.id, search, page: 0 }).then((r) => r.items) : [],
    search ? findMembers(search) : [],
  ]);
  const found = [
    ...words.slice(0, 5).map((w) => ({ key: `w${w.id}`, href: `/words#word-${w.id}`, name: w.term, from: "Dictionary", text: w.meaning })),
    ...titles.slice(0, 5).map((t) => ({ key: `t${t.id}`, href: `/shelf/${t.id}`, name: t.title, from: KINDS[t.kind].one, text: t.creator })),
    ...men.map((m) => ({ key: `m${m.id}`, href: `/profile/${m.username}`, name: m.username, from: "Member", text: "" })),
  ];

  const query = new URLSearchParams();
  if (room) query.set("room", room.id);
  if (tag) query.set("tag", tag.id);
  if (following) query.set("show", "following");
  if (search) query.set("q", search);
  const self = `/social/feed${query.size ? `?${query}` : ""}`;

  const heading = search ? `Posts with “${search}”` : tag ? tag.name : room ? room.name : following ? "People you follow" : "The Main Hall";
  const sub = search
    ? null
    : tag
      ? byUse
        ? "The ones that helped most, on top."
        : "Every post with this label, newest first."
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

  const side = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors";

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_240px]">
      <aside className="sticky top-24 hidden lg:block">
        <nav aria-label="Rooms" className="space-y-0.5">
          {[
            { href: "/social/feed", label: "All rooms", icon: LayoutGrid, active: !room && !tag && !following && !search },
            { href: "/social/feed?show=following", label: "Following", icon: Users, active: following },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(side, l.active ? "bg-white/5 text-signal" : "text-foreground/70 hover:bg-white/5 hover:text-foreground")}
            >
              <Symbol icon={l.icon} />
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
              <Symbol icon={ICONS[r.id]} />
              {r.name}
            </Link>
          ))}
          <div className="!my-3 border-t border-border" />
          {PLACES.map((p) => (
            <Link key={p.href} href={p.href} className={cn(side, "text-foreground/70 hover:bg-white/5 hover:text-foreground")}>
              <Symbol icon={ICONS[p.href]} />
              {p.name}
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
              { href: "/social/feed", label: "Everyone", active: !following && !room && !tag && !search },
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
        {tag?.id === "recommend" && !search && (
          <nav aria-label="Order" className="flex gap-2">
            {[
              { href: "/social/feed?tag=recommend&sort=useful", label: "Most useful", active: byUse },
              { href: "/social/feed?tag=recommend", label: "Newest", active: !byUse },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.active ? "page" : undefined}
                className={cn("rounded-lg px-4 py-2.5 text-sm font-bold", l.active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
        {found.length > 0 && !before && (
          <section aria-label="Also in the club" className="rounded-xl border border-border bg-card">
            <h2 className="border-b border-border px-5 py-3 text-sm font-bold">Also in the club</h2>
            <ul className="divide-y divide-border">
              {found.map((f) => (
                <li key={f.key}>
                  <Link href={f.href} className="block px-5 py-3 hover:bg-white/[0.03]">
                    <span className="font-bold [overflow-wrap:anywhere]">{f.name}</span>{" "}
                    <span className="text-sm text-signal">{f.from}</span>
                    {f.text && <span className="line-clamp-1 text-sm text-foreground/60">{f.text}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {tour && !search && !before && <HostCard host={tour.host} askMe={tour.askMe} canRate={hoursSince(tour.createdAt) >= 72} />}
        {!search && !following && !before && !byUse && tag?.id !== "weekly" && (
          <Composer key={`${room?.id}-${tag?.id}`} room={room?.id} tag={tag?.id} />
        )}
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
