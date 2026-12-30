import type { Metadata } from "next";
import Link from "next/link";
import { Medal } from "@/components/badges/Badge";
import { findBadge } from "@/lib/badges";
import { HUNDRED } from "@/lib/hundred";
import { countWords, lastBadge, listThreads, menLetIn, roomPulse, topWorks } from "@/lib/queries";
import { ROOMS } from "@/lib/rooms";
import { MIN_RATINGS } from "@/lib/shelf";
import { hoursSince, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "The club | Mantoric" };

const tile =
  "group flex min-h-[132px] min-w-0 flex-col [overflow-wrap:anywhere] justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-signal/50";

function Tile({ href, name, children, className }: { href: string; name: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn(tile, className)}>
      <h3 className="text-sm font-bold text-foreground/70 group-hover:text-foreground">{name}</h3>
      {children}
    </Link>
  );
}

const big = "text-4xl font-black leading-none tracking-tight tabular-nums";

export default async function ClubPage() {
  const viewer = await requireMember();
  const [pulse, weekly, films, useful, words, badge, men] = await Promise.all([
    roomPulse(viewer.id),
    listThreads({ viewerId: viewer.id, tag: "weekly" }),
    topWorks("film", MIN_RATINGS),
    listThreads({ viewerId: viewer.id, tag: "recommend", byUse: true }),
    countWords(),
    lastBadge(),
    menLetIn(),
  ]);
  const topic = weekly.items[0];
  const film = films[0];
  const pick = useful.items[0];
  const left = Math.max(0, HUNDRED - men);

  const rooms = ROOMS.map((r) => {
    const now = pulse.get(r.id);
    return { ...r, week: now?.week ?? 0, last: now?.last, lit: !!now?.last && hoursSince(now.last.createdAt) < 24 };
  });
  const lit = rooms.filter((r) => r.lit).length;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <section aria-labelledby="rooms" className="min-w-0">
        <header className="mb-4 flex items-baseline justify-between gap-4">
          <h1 id="rooms" className="heading-lg">
            Rooms
          </h1>
          <p className="text-sm text-foreground/70">
            {lit === 0 ? "All quiet today" : lit === 1 ? "The light is on in 1 room" : `The light is on in ${lit} rooms`}
          </p>
        </header>
        <ul className="overflow-hidden rounded-xl border border-border bg-card">
          {rooms.map((r) => (
            <li key={r.id} className="border-b border-border last:border-b-0">
              <Link href={`/social/feed?room=${r.id}`} className="flex items-end gap-5 px-5 pt-5 hover:bg-white/[0.03]">
                <span aria-hidden className={cn("door", r.lit && "door-lit")}>
                  <span className="door-leaf block" />
                </span>
                <span className="min-w-0 flex-1 self-center pb-5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-xl font-black tracking-tight">{r.name}</span>
                    {r.week > 0 && (
                      <span className={cn("shrink-0 text-sm font-bold tabular-nums", r.lit ? "text-signal" : "text-foreground/60")}>
                        {r.week} this week
                      </span>
                    )}
                  </span>
                  {r.last ? (
                    <span className="mt-0.5 flex gap-1.5 text-sm text-foreground/70">
                      <span className="truncate">
                        <span className="font-bold text-foreground/90">{r.last.author}</span> {r.last.text}
                      </span>
                      <span className="shrink-0 text-foreground/60">{timeAgo(r.last.createdAt)}</span>
                    </span>
                  ) : (
                    <span className="mt-0.5 block text-sm text-foreground/70">{r.about} Be the first in.</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="around" className="min-w-0">
        <header className="mb-4">
          <h2 id="around" className="heading-lg">
            Around the club
          </h2>
        </header>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/weekly"
            className="group col-span-2 flex min-h-[190px] flex-col justify-between gap-6 rounded-xl bg-signal p-6 text-black transition-[filter] hover:brightness-110"
          >
            <h3 className="text-sm font-bold">Topic of the week</h3>
            <p className="line-clamp-4 text-balance text-2xl font-black leading-tight tracking-tight sm:text-3xl [overflow-wrap:anywhere]">
              {topic ? topic.title : "The first question is on its way."}
            </p>
            <p className="text-sm font-bold">
              {!topic
                ? "One question for everyone"
                : topic.replyCount === 0
                  ? "Nobody has answered yet"
                  : topic.replyCount === 1
                    ? "1 answer so far"
                    : `${topic.replyCount} answers so far`}
            </p>
          </Link>

          <Tile href="/top" name="What the club loves">
            {film ? (
              <span>
                <span className="line-clamp-2 text-lg font-black leading-snug tracking-tight [overflow-wrap:anywhere]">{film.title}</span>
                <span className="text-sm text-foreground/60">leads the films with {film.score.toFixed(1)}</span>
              </span>
            ) : (
              <span className="text-sm text-foreground/70">Rate three films and the list begins.</span>
            )}
          </Tile>

          <Tile href="/social/feed?tag=recommend&sort=useful" name="Recommendations">
            {pick ? (
              <span>
                <span className="line-clamp-2 text-lg font-black leading-snug tracking-tight [overflow-wrap:anywhere]">
                  {pick.work?.title || pick.title || pick.body}
                </span>
                <span className="text-sm text-foreground/60">
                  {pick.useful > 0 ? `helped ${pick.useful}, from ${pick.author}` : `from ${pick.author}`}
                </span>
              </span>
            ) : (
              <span className="text-sm text-foreground/70">Tell us what is worth our time.</span>
            )}
          </Tile>

          <Tile href="/events" name="Events">
            {left > 0 ? (
              <span>
                <span className={big}>{left}</span>
                <span className="mt-1 block text-sm text-foreground/60">more men and the doors open</span>
              </span>
            ) : (
              <span className="text-lg font-black leading-snug tracking-tight">See what is planned</span>
            )}
          </Tile>

          <Tile href="/magazine" name="The magazine">
            <span>
              <span className="block text-lg font-black leading-snug tracking-tight">{left > 0 ? "Coming soon" : "Being made"}</span>
              <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-secondary">
                <span className="block h-full rounded-full bg-signal" style={{ width: `${Math.min(100, (men / HUNDRED) * 100)}%` }} />
              </span>
              <span className="mt-2 block text-sm text-foreground/60">
                {Math.min(men, HUNDRED)} of {HUNDRED} men
              </span>
            </span>
          </Tile>

          <Tile href="/badges" name="Badges">
            {badge ? (
              <span className="flex items-center gap-3">
                <Medal badge={badge.badge} rank={badge.rank} className="h-12 w-12 shrink-0" />
                <span className="min-w-0 text-sm leading-snug">
                  <span className="block truncate font-bold">{badge.username}</span>
                  <span className="text-foreground/60">{findBadge(badge.badge)?.name}</span>
                </span>
              </span>
            ) : (
              <span className="text-sm text-foreground/70">Nobody has earned one yet.</span>
            )}
          </Tile>

          <Tile href="/words" name="Dictionary">
            <span>
              <span className={big}>{words}</span>
              <span className="mt-1 block text-sm text-foreground/60">{words === 1 ? "word of our own" : "words of our own"}</span>
            </span>
          </Tile>

          <Link
            href="/founders"
            className="col-span-2 flex items-baseline justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 transition-colors hover:border-signal/50"
          >
            <h3 className="font-black tracking-tight">Founders</h3>
            <p className="text-sm text-foreground/70">
              {left > 0 ? `${left} ${left === 1 ? "place" : "places"} left on the wall` : "The wall is full"}
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
