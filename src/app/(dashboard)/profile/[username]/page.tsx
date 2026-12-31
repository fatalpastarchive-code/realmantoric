import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Score, ShelfList } from "@/components/shelf/ShelfList";
import { TierList } from "@/components/shelf/TierList";
import { Prose } from "@/components/social/Prose";
import { Crest } from "@/components/social/Crest";
import { ThreadList } from "@/components/social/Thread";
import { Medal } from "@/components/badges/Badge";
import { GiveBadge } from "@/components/badges/GiveBadge";
import { Journeys } from "@/components/social/Journeys";
import { CROWN, findBadge, findRank } from "@/lib/badges";
import { ToggleButton } from "@/components/social/ToggleButton";
import { getProfile, listBadges, listJourneys, listShelf, listThreads, type ShelfItem } from "@/lib/queries";
import { KIND_IDS, KINDS } from "@/lib/shelf";
import { fullDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { getViewer, isApproved, requireMember } from "@/lib/viewer";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const viewer = await getViewer();
  if (!isApproved(viewer)) return {};
  return { title: (await getProfile((await params).username, viewer.id))?.username };
}

const asRow = (s: ShelfItem) => ({
  ...s,
  right: s.rating ? (
    <Score value={String(s.rating)} mine />
  ) : (
    <span className="shrink-0 text-sm text-foreground/60">{KINDS[s.kind].status[s.status]}</span>
  ),
});

const TABS = [
  { id: "posts", name: "Posts" },
  { id: "reviews", name: "Reviews" },
  { id: "favourites", name: "Favourites" },
  { id: "tiers", name: "Tier list" },
  { id: "shelf", name: "Shelf" },
] as const;

function TitleLinks({ items }: { items: { workId: number; title: string }[] }) {
  return items.map((i, n) => (
    <span key={i.workId}>
      {n > 0 && ", "}
      <Link href={`/shelf/${i.workId}`} className="font-semibold text-foreground hover:underline">
        {i.title}
      </Link>
    </span>
  ));
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireMember();
  const { username } = await params;
  const profile = await getProfile(username, viewer.id);
  if (!profile) notFound();

  const query = await searchParams;
  const mine = profile.id === viewer.id;
  const tab = TABS.find((t) => t.id === query.tab)?.id ?? "posts";
  const before = Number.parseInt(String(query.before ?? ""), 10) || undefined;

  const [shelf, myShelf, posts, given, journeys] = await Promise.all([
    listShelf(profile.id),
    mine ? [] : listShelf(viewer.id),
    tab !== "posts" ? null : listThreads({ viewerId: viewer.id, authorId: profile.id, before }),
    listBadges(profile.id),
    listJourneys(profile.id),
  ]);

  const badges = profile.owner ? [{ badge: CROWN.id, rank: CROWN.rank, reason: "" }, ...given] : given;
  const now = [...new Set(KIND_IDS.map((k) => KINDS[k].now))]
    .map((label) => ({ label, items: shelf.filter((s) => s.status === "current" && KINDS[s.kind].now === label).slice(0, 3) }))
    .filter((g) => g.items.length > 0);
  const reviews = shelf.filter((s) => s.note && s.status !== "want");

  // What both have rated, closest opinions first: a ready-made thing to talk about.
  const mineByWork = new Map(myShelf.filter((s) => s.rating).map((s) => [s.workId, s.rating!]));
  const shared = shelf
    .filter((s) => s.rating && mineByWork.has(s.workId))
    .map((s) => ({ ...s, his: s.rating!, yours: mineByWork.get(s.workId)! }))
    .sort((a, b) => Math.abs(a.his - a.yours) - Math.abs(b.his - b.yours));

  const facts = [
    ...now.map((g) => ({ label: g.label, value: <TitleLinks items={g.items} /> })),
    ...(profile.askMe ? [{ label: mine ? "Ask you about" : "Ask him about", value: profile.askMe }] : []),
    ...(profile.hosted >= 3 && profile.hostAverage
      ? [{ label: "Host", value: `Welcomed ${profile.hosted} men, ${profile.hostAverage.toFixed(1)} out of 5` }]
      : []),
  ];
  const base = `/profile/${profile.username}`;
  const order = { current: 0, done: 1, want: 2 };

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <header className="elite-card">
        <div className="flex flex-wrap items-center gap-4">
          <Crest name={profile.username} wears={profile.wears} className="h-20 w-20" />
          <div className="min-w-[180px] flex-1">
            <h1 className="heading-lg [overflow-wrap:anywhere]">{profile.username}</h1>
            <p className="mt-1 text-sm text-foreground/60">
              {profile.city && `${profile.city}, `}
              {profile.city ? "joined" : "Joined"} {fullDate(profile.createdAt)}
            </p>
            <p className="mt-1 text-sm font-semibold">
              <span className="text-signal">{profile.points === 1 ? "1 point" : `${profile.points} points`}</span>
              {profile.founder && (
                <Link href="/founders" className="ml-3 text-foreground/80 hover:underline">
                  Founder
                </Link>
              )}
            </p>
          </div>
          {mine ? (
            <Link
              href="/settings"
              className="inline-flex h-10 items-center rounded-lg border border-border bg-secondary px-4 text-sm font-bold hover:border-white/20"
            >
              Edit profile
            </Link>
          ) : (
            <div className="flex gap-2">
              {!profile.muted && <ToggleButton kind="follow" memberId={profile.id} active={profile.following} />}
              <ToggleButton kind="mute" memberId={profile.id} active={profile.muted} />
            </div>
          )}
        </div>
        {profile.bio && <p className="prose-text mt-5 text-lg text-foreground/90">{profile.bio}</p>}
        {!profile.muted && badges.length > 0 && (
          <ul aria-label="Badges" className="mt-5 flex flex-wrap gap-x-5 gap-y-4 border-t border-border pt-5">
            {badges.map((b) => (
              <li key={b.badge} className="w-[88px] text-center" title={b.reason || findBadge(b.badge)?.about}>
                <Link href="/badges" className="block rounded-lg">
                  <Medal badge={b.badge} rank={b.rank} className="mx-auto h-14 w-14" />
                  <span className="mt-2 block text-xs font-bold leading-tight">{findBadge(b.badge)?.name}</span>
                  <span className="block text-xs" style={{ color: findRank(b.rank)?.colour }}>
                    {findRank(b.rank)?.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!profile.muted && badges.some((b) => b.reason) && (
          <ul className="mt-4 space-y-1 text-sm leading-relaxed text-foreground/70">
            {badges
              .filter((b) => b.reason)
              .map((b) => (
                <li key={b.badge} className="[overflow-wrap:anywhere]">
                  <strong className="font-bold text-foreground/90">{findBadge(b.badge)?.name}:</strong> {b.reason}
                </li>
              ))}
          </ul>
        )}
        {!profile.muted && facts.length > 0 && (
          <dl className="mt-5 space-y-3 border-t border-border pt-5 sm:space-y-2">
            {facts.map((f) => (
              <div key={f.label} className="sm:grid sm:grid-cols-[140px_1fr] sm:gap-4">
                <dt className="text-sm leading-6 text-foreground/60">{f.label}</dt>
                <dd className="leading-6 text-foreground/80 [overflow-wrap:anywhere]">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      {profile.muted ? (
        <p className="elite-card text-foreground/70">You muted {profile.username}. Unmute him to see his posts and shelf.</p>
      ) : (
        <>
          {viewer.isAdmin && <GiveBadge memberId={profile.id} name={mine ? "you" : profile.username} has={given} isOwner={viewer.isOwner} />}
          <Journeys items={journeys} mine={mine} />

          {shared.length > 0 && (
            <section>
              <h2 className="text-lg font-black tracking-tight">You both know</h2>
              <ul className="mt-2 divide-y divide-border">
                {shared.slice(0, 5).map((s) => (
                  <li key={s.workId} className="flex items-baseline justify-between gap-4 py-2.5">
                    <Link href={`/shelf/${s.workId}`} className="min-w-0 font-semibold hover:underline [overflow-wrap:anywhere]">
                      {s.title}
                    </Link>
                    <span className="shrink-0 text-sm tabular-nums text-foreground/60">
                      you <strong className="text-base font-black text-signal">{s.yours}</strong>, him{" "}
                      <strong className="text-base font-black text-foreground">{s.his}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label={`${profile.username}'s things`} className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={t.id === "posts" ? base : `${base}?tab=${t.id}`}
                scroll={false}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "rounded-lg px-4 py-2.5 text-sm font-bold",
                  tab === t.id ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70 hover:text-foreground",
                )}
              >
                {t.name}
              </Link>
            ))}
          </nav>

          {posts ? (
            <ThreadList
              threads={posts.items}
              viewer={viewer}
              next={posts.next}
              moreHref={base}
              empty={mine ? "You have not written anything yet." : `${profile.username} has not written anything yet.`}
            />
          ) : tab === "reviews" ? (
            reviews.length === 0 ? (
              <Empty mine={mine} />
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {reviews.map((r) => (
                  <li key={r.id} className="px-5 py-5">
                    <p className="text-lg leading-snug">
                      <Link href={`/shelf/${r.workId}`} className="font-black tracking-tight hover:underline [overflow-wrap:anywhere]">
                        {r.title}
                      </Link>{" "}
                      <span className="text-base text-foreground/60">
                        {KINDS[r.kind].one}
                        {r.year ? `, ${r.year}` : ""}
                      </span>
                      {r.rating && <span className="ml-2 whitespace-nowrap font-black text-signal">{r.rating}/10</span>}
                    </p>
                    <Prose text={r.note} className="member-text mt-2 text-foreground/90" />
                    <p className="mt-2 text-sm text-foreground/60">{fullDate(r.updatedAt)}</p>
                  </li>
                ))}
              </ul>
            )
          ) : tab === "tiers" ? (
            <Groups
              items={shelf.filter((s) => s.rating)}
              mine={mine}
              render={(items) => (
                <TierList
                  items={items
                    .map((s) => ({ workId: s.workId, title: s.title, score: s.rating! }))
                    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))}
                />
              )}
            />
          ) : (
            <Groups
              items={tab === "favourites" ? shelf.filter((s) => s.favourite) : shelf}
              mine={mine}
              render={(items) => <ShelfList rows={items.toSorted((a, b) => order[a.status] - order[b.status]).map(asRow)} />}
            />
          )}
        </>
      )}
    </div>
  );
}

function Empty({ mine }: { mine: boolean }) {
  return (
    <p className="elite-card text-foreground/70">
      Nothing here yet.{" "}
      {mine && (
        <Link href="/shelf" className="font-semibold text-signal hover:underline">
          Fill your shelf
        </Link>
      )}
    </p>
  );
}

/** One heading per kind, only for the kinds he has. */
function Groups({
  items,
  mine,
  render,
}: {
  items: ShelfItem[];
  mine: boolean;
  render: (items: ShelfItem[]) => React.ReactNode;
}) {
  if (items.length === 0) return <Empty mine={mine} />;
  return KIND_IDS.map((k) => ({ k, own: items.filter((i) => i.kind === k) }))
    .filter((g) => g.own.length > 0)
    .map((g) => (
      <section key={g.k}>
        <h2 className="mb-2 text-lg font-black tracking-tight">{KINDS[g.k].many}</h2>
        {render(g.own)}
      </section>
    ));
}
