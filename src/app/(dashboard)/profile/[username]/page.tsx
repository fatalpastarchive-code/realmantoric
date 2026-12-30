import Link from "next/link";
import { notFound } from "next/navigation";
import { Score, ShelfList } from "@/components/shelf/ShelfList";
import { Monogram } from "@/components/social/Monogram";
import { ThreadList } from "@/components/social/Thread";
import { ToggleButton } from "@/components/social/ToggleButton";
import { getProfile, listShelf, listThreads, type ShelfItem } from "@/lib/queries";
import { asKind, KIND_IDS, KINDS } from "@/lib/shelf";
import { fullDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { requireMember } from "@/lib/viewer";

const asRow = (s: ShelfItem) => ({
  ...s,
  right: s.rating ? (
    <Score value={String(s.rating)} mine />
  ) : (
    <span className="shrink-0 text-sm text-foreground/60">{KINDS[s.kind].status[s.status]}</span>
  ),
});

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
  const kind = asKind(String(query.tab));
  const before = Number.parseInt(String(query.before ?? ""), 10) || undefined;

  const [shelf, myShelf, posts] = await Promise.all([
    listShelf(profile.id),
    mine ? [] : listShelf(viewer.id),
    kind ? null : listThreads({ viewerId: viewer.id, authorId: profile.id, before }),
  ]);

  const favourites = KIND_IDS.map((k) => ({ kind: k, items: shelf.filter((s) => s.favourite && s.kind === k) })).filter(
    (g) => g.items.length > 0,
  );
  const now = [
    { label: "Reading", items: shelf.filter((s) => s.status === "current" && s.kind === "book").slice(0, 3) },
    { label: "Watching", items: shelf.filter((s) => s.status === "current" && s.kind !== "book").slice(0, 3) },
  ].filter((g) => g.items.length > 0);

  // What both have rated, closest opinions first: a ready-made thing to talk about.
  const mineByWork = new Map(myShelf.filter((s) => s.rating).map((s) => [s.workId, s.rating!]));
  const shared = shelf
    .filter((s) => s.rating && mineByWork.has(s.workId))
    .map((s) => ({ ...s, his: s.rating!, yours: mineByWork.get(s.workId)! }))
    .sort((a, b) => Math.abs(a.his - a.yours) - Math.abs(b.his - b.yours));

  const facts = [
    ...now.map((g) => ({ label: g.label, value: <TitleLinks items={g.items} /> })),
    ...favourites.map((g) => ({
      label: `Favourite ${KINDS[g.kind].many.toLowerCase()}`,
      value: <TitleLinks items={g.items} />,
    })),
    ...(profile.askMe ? [{ label: mine ? "Ask you about" : "Ask him about", value: profile.askMe }] : []),
  ];
  const base = `/profile/${profile.username}`;
  const list = shelf.filter((s) => s.kind === kind);
  const order = { current: 0, done: 1, want: 2 };

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <header className="elite-card">
        <div className="flex flex-wrap items-center gap-4">
          <Monogram name={profile.username} className="h-16 w-16 rounded-xl text-3xl" />
          <div className="min-w-[180px] flex-1">
            <h1 className="heading-lg [overflow-wrap:anywhere]">{profile.username}</h1>
            <p className="mt-1 text-sm text-foreground/60">
              {profile.city && `${profile.city}, `}
              {profile.city ? "joined" : "Joined"} {fullDate(profile.createdAt)}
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

          <nav aria-label={`${profile.username}'s things`} className="flex gap-2 overflow-x-auto no-scrollbar">
            {[undefined, ...KIND_IDS].map((k) => (
              <Link
                key={k ?? "posts"}
                href={k ? `${base}?tab=${k}` : base}
                scroll={false}
                aria-current={kind === k ? "page" : undefined}
                className={cn(
                  "rounded-lg px-4 py-2.5 text-sm font-bold",
                  kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/70 hover:text-foreground",
                )}
              >
                {k ? KINDS[k].many : "Posts"}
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
          ) : list.length === 0 ? (
            <p className="elite-card text-foreground/70">
              Nothing here yet.{" "}
              {mine && (
                <Link href={`/shelf?kind=${kind}`} className="font-semibold text-signal hover:underline">
                  Fill your shelf
                </Link>
              )}
            </p>
          ) : (
            <ShelfList rows={list.toSorted((a, b) => order[a.status] - order[b.status]).map(asRow)} />
          )}
        </>
      )}
    </div>
  );
}
