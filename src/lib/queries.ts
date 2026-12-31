import "server-only";
import { cache } from "react";
import { and, asc, count, desc, eq, gt, isNull, like, lt, notInArray, or, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import { CROWN, TEAM } from "@/lib/badges";
import { HUNDRED } from "@/lib/hundred";
import {
  applications,
  badges,
  entries,
  events,
  follows,
  journeys,
  members,
  mutes,
  notices,
  replies,
  reports,
  saves,
  switches,
  threads,
  tours,
  words,
  works,
  type WorkKind,
} from "@/db/schema";

const PAGE = 20;

const escapeLike = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

/** Fully qualified, because Drizzle drops the table name when a query has only one table. */
const MEMBER = sql.raw(`"members"."id"`);
const WORK = sql.raw(`"works"."id"`);
const ENTRY = sql.raw(`"entries"."id"`);

/** The first address in ADMIN_EMAILS is the owner, the only one who has the crown. */
const OWNER = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .find(Boolean);
const isOwnerRow = OWNER ? sql`lower("members"."email") = ${OWNER}` : sql`0`;

/** What the member wears, as "badge:rank". His own choice first, then the crown for the owner, then his highest badge. */
const wears = sql<string | null>`case
  when "members"."wears" = 'arms' then null
  else coalesce(
    (select badge || ':' || rank from badges where member_id = ${MEMBER} and badge = "members"."wears"),
    case when ${isOwnerRow} then 'crown:9' end,
    (select badge || ':' || rank from badges where member_id = ${MEMBER} order by rank desc, created_at limit 1)
  ) end`;

export async function wornBy(memberId: number) {
  const row = await db.select({ wears }).from(members).where(eq(members.id, memberId)).get();
  return row?.wears ?? null;
}

const mutedBy = (viewerId: number) =>
  db.select({ id: mutes.mutedId }).from(mutes).where(eq(mutes.memberId, viewerId));

const usefulCount = sql<number>`(
  select count(*) from verdicts v join members m on m.id = v.member_id
  where v.thread_id = ${threads.id} and v.useful = 1 and m.status = 'approved'
)`;
const uselessCount = sql<number>`(
  select count(*) from verdicts v join members m on m.id = v.member_id
  where v.thread_id = ${threads.id} and v.useful = 0 and m.status = 'approved'
)`;

function threadFields(viewerId: number) {
  return {
    id: threads.id,
    room: threads.room,
    title: threads.title,
    body: threads.body,
    tag: threads.tag,
    createdAt: threads.createdAt,
    authorId: threads.authorId,
    rating: threads.rating,
    work: { id: works.id, kind: works.kind, title: works.title, year: works.year },
    author: sql<string>`${members.username}`,
    wears,
    replyCount: sql<number>`(
      select count(*) from replies r join members m on m.id = r.author_id
      where r.thread_id = ${threads.id} and r.deleted_at is null and m.status = 'approved'
        and r.author_id not in (select muted_id from mutes where member_id = ${viewerId})
    )`,
    respected: sql<number>`exists(
      select 1 from respects where thread_id = ${threads.id} and member_id = ${viewerId}
    )`.mapWith(Boolean),
    saved: sql<number>`exists(
      select 1 from saves where thread_id = ${threads.id} and member_id = ${viewerId}
    )`.mapWith(Boolean),
    useful: usefulCount,
    verdicts: sql<number>`(
      select count(*) from verdicts v join members m on m.id = v.member_id
      where v.thread_id = ${threads.id} and m.status = 'approved'
    )`,
    myVerdict: sql<number | null>`(
      select useful from verdicts where thread_id = ${threads.id} and member_id = ${viewerId}
    )`,
    /** Counts are private: only the author ever receives one. */
    respectCount: sql<number | null>`case when ${threads.authorId} = ${viewerId}
      then (select count(*) from respects where thread_id = ${threads.id}) end`,
  };
}

export async function listThreads(opts: {
  viewerId: number;
  room?: string;
  following?: boolean;
  authorId?: number;
  workId?: number;
  tag?: string;
  /** Only what the viewer has kept for later. */
  saved?: boolean;
  /** The most useful recommendations instead of the newest. One page, no paging. */
  byUse?: boolean;
  search?: string;
  before?: number;
}) {
  const { viewerId, room, following, authorId, workId, tag, saved, byUse, search, before } = opts;
  const pattern = search ? escapeLike(search) : undefined;

  const rows = await db
    .select(threadFields(viewerId))
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .leftJoin(works, eq(works.id, threads.workId))
    .where(
      and(
        isNull(threads.deletedAt),
        workId ? eq(threads.workId, workId) : undefined,
        eq(members.status, "approved"),
        authorId ? eq(threads.authorId, authorId) : notInArray(threads.authorId, mutedBy(viewerId)),
        room ? eq(threads.room, room) : undefined,
        tag ? eq(threads.tag, tag) : undefined,
        saved
          ? inArray(threads.id, db.select({ id: saves.threadId }).from(saves).where(eq(saves.memberId, viewerId)))
          : undefined,
        before ? lt(threads.id, before) : undefined,
        following
          ? inArray(
              threads.authorId,
              db.select({ id: follows.followedId }).from(follows).where(eq(follows.followerId, viewerId)),
            )
          : undefined,
        pattern
          ? or(sql`${threads.title} like ${pattern} escape '\\'`, sql`${threads.body} like ${pattern} escape '\\'`)
          : undefined,
      ),
    )
    .orderBy(...(byUse ? [sql`${usefulCount} - ${uselessCount} desc`, desc(threads.id)] : [desc(threads.id)]))
    .limit(PAGE + 1);

  const items = rows.slice(0, PAGE);
  return { items, next: !byUse && rows.length > PAGE ? items[items.length - 1].id : null };
}

export type ThreadItem = Awaited<ReturnType<typeof listThreads>>["items"][number];

export const getThread = cache(async (id: number, viewerId: number) => {
  return db
    .select(threadFields(viewerId))
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .leftJoin(works, eq(works.id, threads.workId))
    .where(and(eq(threads.id, id), isNull(threads.deletedAt), eq(members.status, "approved")))
    .get();
});

export async function listReplies(threadId: number, viewerId: number) {
  return db
    .select({
      id: replies.id,
      body: replies.body,
      createdAt: replies.createdAt,
      authorId: replies.authorId,
      author: sql<string>`${members.username}`,
      wears,
    })
    .from(replies)
    .innerJoin(members, eq(members.id, replies.authorId))
    .where(
      and(
        eq(replies.threadId, threadId),
        isNull(replies.deletedAt),
        eq(members.status, "approved"),
        notInArray(replies.authorId, mutedBy(viewerId)),
      ),
    )
    .orderBy(asc(replies.id));
}

/**
 * Earned only from other members: a respected post or review is 1, a recommendation that helped is 2,
 * a well rated welcome (4 or 5 stars) is 5. Writing a lot earns nothing by itself.
 */
const pointsOf = sql<number>`(
  (select count(*) from respects r join threads t on t.id = r.thread_id join members m on m.id = r.member_id
    where t.author_id = ${MEMBER} and t.deleted_at is null and m.status = 'approved')
  + (select count(*) from entry_respects r join entries e on e.id = r.entry_id join members m on m.id = r.member_id
    where e.member_id = ${MEMBER} and e.note <> '' and m.status = 'approved')
  + 2 * (select count(*) from verdicts v join threads t on t.id = v.thread_id join members m on m.id = v.member_id
    where t.author_id = ${MEMBER} and t.deleted_at is null and v.useful = 1 and m.status = 'approved')
  + 5 * (select count(*) from tours where host_id = ${MEMBER} and stars >= 4)
)`;

export const FOUNDERS = HUNDRED;
const isFounder = sql<number>`(
  select count(*) from members o where o.status in ('approved', 'banned') and o.id < ${MEMBER}
) < ${FOUNDERS}`.mapWith(Boolean);

/** Everyone who was ever let in. It never goes down, so what opens at a hundred stays open. */
export async function menLetIn() {
  const row = await db
    .select({ n: count() })
    .from(members)
    .where(inArray(members.status, ["approved", "banned"]))
    .get();
  return row?.n ?? 0;
}

export async function listFounders() {
  return db
    .select({ id: members.id, username: sql<string>`${members.username}`, wears, createdAt: members.createdAt })
    .from(members)
    .where(and(eq(members.status, "approved"), isFounder))
    .orderBy(asc(members.id));
}

export async function findMembers(search: string) {
  return db
    .select({ id: members.id, username: sql<string>`${members.username}` })
    .from(members)
    .where(and(eq(members.status, "approved"), sql`${members.username} like ${escapeLike(search)} escape '\\'`))
    .orderBy(asc(members.username))
    .limit(5);
}

/** The welcome a new member is getting, until he has rated it. */
export async function getTour(guestId: number) {
  return db
    .select({ createdAt: tours.createdAt, host: sql<string>`${members.username}`, askMe: members.askMe })
    .from(tours)
    .innerJoin(members, eq(members.id, tours.hostId))
    .where(and(eq(tours.guestId, guestId), isNull(tours.stars), eq(members.status, "approved")))
    .get();
}

export const getProfile = cache(async (username: string, viewerId: number) => {
  return db
    .select({
      id: members.id,
      username: sql<string>`${members.username}`,
      wears,
      owner: sql<number>`${isOwnerRow}`.mapWith(Boolean),
      bio: members.bio,
      city: members.city,
      askMe: members.askMe,
      createdAt: members.createdAt,
      points: pointsOf,
      founder: isFounder,
      hosted: sql<number>`(select count(stars) from tours where host_id = ${MEMBER})`,
      hostAverage: sql<number | null>`(select avg(stars) from tours where host_id = ${MEMBER})`,
      following: sql<number>`exists(
        select 1 from follows where follower_id = ${viewerId} and followed_id = ${members.id}
      )`.mapWith(Boolean),
      muted: sql<number>`exists(
        select 1 from mutes where member_id = ${viewerId} and muted_id = ${members.id}
      )`.mapWith(Boolean),
    })
    .from(members)
    .where(and(eq(members.username, username.toLowerCase()), eq(members.status, "approved")))
    .get();
});

export async function newestMembers() {
  return db
    .select({ id: members.id, username: sql<string>`${members.username}`, bio: members.bio })
    .from(members)
    .where(eq(members.status, "approved"))
    .orderBy(desc(members.id))
    .limit(5);
}

export async function listMuted(viewerId: number) {
  return db
    .select({ id: members.id, username: sql<string>`${members.username}` })
    .from(mutes)
    .innerJoin(members, eq(members.id, mutes.mutedId))
    .where(eq(mutes.memberId, viewerId));
}

export async function unreadCount(viewerId: number) {
  const row = await db
    .select({ n: count() })
    .from(notices)
    .where(and(eq(notices.memberId, viewerId), isNull(notices.readAt)))
    .get();
  return row?.n ?? 0;
}

export async function listNotices(viewerId: number) {
  return db
    .select({
      id: notices.id,
      kind: notices.kind,
      createdAt: notices.createdAt,
      readAt: notices.readAt,
      threadId: notices.threadId,
      workId: notices.workId,
      actor: sql<string>`${members.username}`,
      excerpt: sql<string | null>`coalesce(nullif(${threads.title}, ''), substr(${threads.body}, 1, 100), ${works.title})`,
    })
    .from(notices)
    .innerJoin(members, eq(members.id, notices.actorId))
    .leftJoin(threads, eq(threads.id, notices.threadId))
    .leftJoin(works, eq(works.id, notices.workId))
    .where(and(eq(notices.memberId, viewerId), eq(members.status, "approved"), isNull(threads.deletedAt)))
    .orderBy(desc(notices.id))
    .limit(50);
}

export async function pendingApplications() {
  return db
    .select({
      memberId: members.id,
      username: members.username,
      bio: members.bio,
      age: applications.age,
      motivation: applications.motivation,
      createdAt: applications.createdAt,
    })
    .from(applications)
    .innerJoin(members, eq(members.id, applications.memberId))
    .where(eq(members.status, "pending"))
    .orderBy(asc(applications.id));
}

export async function openReports() {
  const reporter = sql<string>`(select username from members where id = ${reports.reporterId})`;
  return db
    .select({
      id: reports.id,
      kind: reports.kind,
      reason: reports.reason,
      createdAt: reports.createdAt,
      reporter,
      threadId: sql<number | null>`coalesce(${replies.threadId}, ${threads.id})`,
      workId: entries.workId,
      body: sql<string>`coalesce(${replies.body}, ${threads.body}, ${entries.note})`,
      author: sql<string>`${members.username}`,
      authorId: members.id,
    })
    .from(reports)
    .leftJoin(threads, and(eq(reports.kind, "thread"), eq(threads.id, reports.targetId)))
    .leftJoin(replies, and(eq(reports.kind, "reply"), eq(replies.id, reports.targetId)))
    .leftJoin(entries, and(eq(reports.kind, "note"), eq(entries.id, reports.targetId)))
    .innerJoin(members, sql`${members.id} = coalesce(${replies.authorId}, ${threads.authorId}, ${entries.memberId})`)
    .where(isNull(reports.resolvedAt))
    .orderBy(asc(reports.id));
}

export async function listMembers(search?: string) {
  return db
    .select({ id: members.id, username: members.username, status: members.status, createdAt: members.createdAt })
    .from(members)
    .where(
      and(
        inArray(members.status, ["approved", "denied", "banned"]),
        search ? like(members.username, `%${search}%`) : undefined,
      ),
    )
    .orderBy(desc(members.id))
    .limit(100);
}

// ── The shelf ───────────────────────────────────────────

/** Ratings by current members only. */
const ratingCount = sql<number>`(
  select count(e.rating) from entries e join members m on m.id = e.member_id
  where e.work_id = ${WORK} and m.status = 'approved'
)`;
const ratingAverage = sql<number | null>`(
  select avg(e.rating) from entries e join members m on m.id = e.member_id
  where e.work_id = ${WORK} and m.status = 'approved'
)`;

const workFields = {
  id: works.id,
  kind: works.kind,
  title: works.title,
  creator: works.creator,
  year: works.year,
  ratingCount,
  ratingAverage,
  imdb: works.imdb,
  myRating: entries.rating,
  myStatus: entries.status,
};

export async function listWorks(opts: { viewerId: number; kind?: WorkKind; search?: string; page: number }) {
  const { viewerId, kind, search, page } = opts;
  const pattern = search ? escapeLike(search) : undefined;
  const rows = await db
    .select(workFields)
    .from(works)
    .leftJoin(entries, and(eq(entries.workId, works.id), eq(entries.memberId, viewerId)))
    .where(
      and(
        kind ? eq(works.kind, kind) : undefined,
        pattern
          ? or(sql`${works.title} like ${pattern} escape '\\'`, sql`${works.creator} like ${pattern} escape '\\'`)
          : undefined,
      ),
    )
    // Whatever members touched last comes first, so the shelf follows the conversation.
    .orderBy(
      desc(sql`coalesce((select max(e.updated_at) from entries e where e.work_id = ${WORK}), ${works.createdAt})`),
      desc(works.id),
    )
    .limit(PAGE + 1)
    .offset(page * PAGE);
  return { items: rows.slice(0, PAGE), more: rows.length > PAGE };
}

export type WorkItem = Awaited<ReturnType<typeof listWorks>>["items"][number];

export const getWork = cache(async (id: number, viewerId: number) => {
  return db
    .select(workFields)
    .from(works)
    .leftJoin(entries, and(eq(entries.workId, works.id), eq(entries.memberId, viewerId)))
    .where(eq(works.id, id))
    .get();
});

export async function getEntry(workId: number, memberId: number) {
  return db
    .select()
    .from(entries)
    .where(and(eq(entries.workId, workId), eq(entries.memberId, memberId)))
    .get();
}

const entryRespectCount = sql<number>`(
  select count(*) from entry_respects r join members m on m.id = r.member_id
  where r.entry_id = ${ENTRY} and m.status = 'approved'
)`;

/** How many men respect the viewer's own review. Private, like every count. */
export async function myReviewRespects(workId: number, viewerId: number) {
  const row = await db
    .select({ n: entryRespectCount })
    .from(entries)
    .where(and(eq(entries.workId, workId), eq(entries.memberId, viewerId), sql`${entries.note} <> ''`))
    .get();
  return row?.n ?? 0;
}

/** Everything the club has rated often enough, best first. */
export async function topWorks(kind: WorkKind, minRatings: number) {
  return db
    .select({ workId: works.id, title: works.title, score: sql<number>`${ratingAverage}` })
    .from(works)
    .where(and(eq(works.kind, kind), sql`${ratingCount} >= ${minRatings}`))
    .orderBy(desc(ratingAverage), desc(ratingCount), asc(works.title))
    .limit(200);
}

/** What the other members made of it. */
export async function listWorkEntries(workId: number, viewerId: number) {
  return db
    .select({
      id: entries.id,
      memberId: entries.memberId,
      username: sql<string>`${members.username}`,
      wears,
      status: entries.status,
      rating: entries.rating,
      note: entries.note,
      updatedAt: entries.updatedAt,
      respected: sql<number>`exists(
        select 1 from entry_respects where entry_id = ${entries.id} and member_id = ${viewerId}
      )`.mapWith(Boolean),
    })
    .from(entries)
    .innerJoin(members, eq(members.id, entries.memberId))
    .where(
      and(
        eq(entries.workId, workId),
        eq(members.status, "approved"),
        sql`${entries.memberId} <> ${viewerId}`,
        notInArray(entries.memberId, mutedBy(viewerId)),
      ),
    )
    // Reviews first, the most respected on top.
    .orderBy(desc(sql`${entries.note} <> ''`), desc(entryRespectCount), desc(entries.updatedAt))
    .limit(100);
}

/** One member's whole shelf, newest change first. */
export async function listShelf(memberId: number) {
  return db
    .select({
      id: entries.id,
      workId: works.id,
      kind: works.kind,
      title: works.title,
      creator: works.creator,
      year: works.year,
      status: entries.status,
      rating: entries.rating,
      note: entries.note,
      favourite: entries.favourite,
      updatedAt: entries.updatedAt,
    })
    .from(entries)
    .innerJoin(works, eq(works.id, entries.workId))
    .where(eq(entries.memberId, memberId))
    .orderBy(desc(entries.updatedAt), desc(entries.id));
}

export type ShelfItem = Awaited<ReturnType<typeof listShelf>>[number];

// ── The dictionary and switches ─────────────────────────

export async function listWords(opts: { approved: boolean; search?: string }) {
  const pattern = opts.search ? escapeLike(opts.search) : undefined;
  return db
    .select({ id: words.id, term: words.term, meaning: words.meaning, by: members.username })
    .from(words)
    .leftJoin(members, and(eq(members.id, words.addedBy), eq(members.status, "approved")))
    .where(
      and(
        eq(words.approved, opts.approved),
        pattern
          ? or(sql`${words.term} like ${pattern} escape '\\'`, sql`${words.meaning} like ${pattern} escape '\\'`)
          : undefined,
      ),
    )
    .orderBy(sql`${words.term} collate nocase`)
    .limit(500);
}

/** Snow and lights. An admin turns them on and off from the admin page. On until someone says otherwise. */
export async function isWinter() {
  try {
    const row = await db.select({ on: switches.on }).from(switches).where(eq(switches.id, "winter")).get();
    return row?.on ?? true;
  } catch {
    // Decoration must never take a page down.
    return false;
  }
}

// ── Badges, counters and events ─────────────────────────

export async function listBadges(memberId: number) {
  return db
    .select({ badge: badges.badge, rank: badges.rank, reason: badges.reason, createdAt: badges.createdAt })
    .from(badges)
    .where(eq(badges.memberId, memberId))
    .orderBy(desc(badges.rank), asc(badges.createdAt));
}

export async function listJourneys(memberId: number) {
  return db.select().from(journeys).where(eq(journeys.memberId, memberId)).orderBy(asc(journeys.id));
}

const EVENT = sql.raw(`"events"."id"`);

/** Coming events first, then the ones from the last month. */
export async function listEvents(viewerId: number) {
  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      details: events.details,
      startsAt: events.startsAt,
      going: sql<number>`(
        select count(*) from event_guests g join members m on m.id = g.member_id
        where g.event_id = ${EVENT} and m.status = 'approved'
      )`,
      mine: sql<number>`exists(
        select 1 from event_guests where event_id = ${EVENT} and member_id = ${viewerId}
      )`.mapWith(Boolean),
    })
    .from(events)
    .where(gt(events.startsAt, Date.now() - 30 * 86_400_000))
    .orderBy(asc(events.startsAt))
    .limit(100);
  const now = Date.now();
  return { coming: rows.filter((e) => e.startsAt > now), past: rows.filter((e) => e.startsAt <= now).reverse() };
}

// ── The club page ───────────────────────────────────────

/** For each room: how much was written this week, and the last thing said in it. */
export async function roomPulse(viewerId: number) {
  const visible = and(
    isNull(threads.deletedAt),
    eq(members.status, "approved"),
    notInArray(threads.authorId, mutedBy(viewerId)),
  );
  const rooms = await db
    .select({
      room: threads.room,
      last: sql<number>`max(${threads.id})`,
      week: sql<number>`sum(${threads.createdAt} > ${Date.now() - 7 * 86_400_000})`,
    })
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .where(visible)
    .groupBy(threads.room);
  if (rooms.length === 0) return new Map<string, never>();

  const latest = await db
    .select({
      id: threads.id,
      createdAt: threads.createdAt,
      author: sql<string>`${members.username}`,
      text: sql<string>`coalesce(nullif(${threads.title}, ''), ${works.title}, substr(${threads.body}, 1, 120))`,
    })
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .leftJoin(works, eq(works.id, threads.workId))
    .where(inArray(threads.id, rooms.map((r) => r.last)));
  const byId = new Map(latest.map((t) => [t.id, t]));
  return new Map(rooms.map((r) => [r.room, { week: r.week, last: byId.get(r.last) }]));
}

export async function countWords() {
  const row = await db.select({ n: count() }).from(words).where(eq(words.approved, true)).get();
  return row?.n ?? 0;
}

/** The last badge anyone was given. */
export async function lastBadge() {
  return db
    .select({ badge: badges.badge, rank: badges.rank, username: sql<string>`${members.username}` })
    .from(badges)
    .innerJoin(members, and(eq(members.id, badges.memberId), eq(members.status, "approved")))
    .orderBy(desc(badges.createdAt))
    .limit(1)
    .get();
}

/** Who holds the club's own badges, for the page that explains them. */
export async function teamHolders() {
  const [owner, team] = await Promise.all([
    db
      .select({ username: sql<string>`${members.username}` })
      .from(members)
      .where(and(eq(members.status, "approved"), isOwnerRow))
      .get(),
    db
      .select({ badge: badges.badge, username: sql<string>`${members.username}` })
      .from(badges)
      .innerJoin(members, and(eq(members.id, badges.memberId), eq(members.status, "approved")))
      .where(inArray(badges.badge, TEAM.map((t) => t.id)))
      .orderBy(asc(badges.createdAt)),
  ]);
  return [...(owner ? [{ badge: CROWN.id, username: owner.username }] : []), ...team];
}
