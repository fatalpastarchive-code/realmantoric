import "server-only";
import { and, asc, count, desc, eq, isNull, like, lt, notInArray, or, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  applications,
  entries,
  follows,
  members,
  mutes,
  notices,
  replies,
  reports,
  threads,
  works,
  type WorkKind,
} from "@/db/schema";

const PAGE = 20;

const escapeLike = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

const mutedBy = (viewerId: number) =>
  db.select({ id: mutes.mutedId }).from(mutes).where(eq(mutes.memberId, viewerId));

function threadFields(viewerId: number) {
  return {
    id: threads.id,
    room: threads.room,
    title: threads.title,
    body: threads.body,
    createdAt: threads.createdAt,
    authorId: threads.authorId,
    rating: threads.rating,
    work: { id: works.id, kind: works.kind, title: works.title, year: works.year },
    author: sql<string>`${members.username}`,
    replyCount: sql<number>`(
      select count(*) from replies r join members m on m.id = r.author_id
      where r.thread_id = ${threads.id} and r.deleted_at is null and m.status = 'approved'
        and r.author_id not in (select muted_id from mutes where member_id = ${viewerId})
    )`,
    respected: sql<number>`exists(
      select 1 from respects where thread_id = ${threads.id} and member_id = ${viewerId}
    )`.mapWith(Boolean),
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
  search?: string;
  before?: number;
}) {
  const { viewerId, room, following, authorId, workId, search, before } = opts;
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
    .orderBy(desc(threads.id))
    .limit(PAGE + 1);

  const items = rows.slice(0, PAGE);
  return { items, next: rows.length > PAGE ? items[items.length - 1].id : null };
}

export type ThreadItem = Awaited<ReturnType<typeof listThreads>>["items"][number];

export async function getThread(id: number, viewerId: number) {
  return db
    .select(threadFields(viewerId))
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .leftJoin(works, eq(works.id, threads.workId))
    .where(and(eq(threads.id, id), isNull(threads.deletedAt), eq(members.status, "approved")))
    .get();
}

export async function listReplies(threadId: number, viewerId: number) {
  return db
    .select({
      id: replies.id,
      body: replies.body,
      createdAt: replies.createdAt,
      authorId: replies.authorId,
      author: sql<string>`${members.username}`,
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

export async function getProfile(username: string, viewerId: number) {
  return db
    .select({
      id: members.id,
      username: sql<string>`${members.username}`,
      bio: members.bio,
      city: members.city,
      askMe: members.askMe,
      createdAt: members.createdAt,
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
}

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
      actor: sql<string>`${members.username}`,
      excerpt: sql<string | null>`coalesce(nullif(${threads.title}, ''), substr(${threads.body}, 1, 100))`,
    })
    .from(notices)
    .innerJoin(members, eq(members.id, notices.actorId))
    .leftJoin(threads, eq(threads.id, notices.threadId))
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
  where e.work_id = ${works.id} and m.status = 'approved'
)`;
const ratingAverage = sql<number | null>`(
  select avg(e.rating) from entries e join members m on m.id = e.member_id
  where e.work_id = ${works.id} and m.status = 'approved'
)`;

const workFields = {
  id: works.id,
  kind: works.kind,
  title: works.title,
  creator: works.creator,
  year: works.year,
  ratingCount,
  ratingAverage,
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
      desc(sql`coalesce((select max(e.updated_at) from entries e where e.work_id = ${works.id}), ${works.createdAt})`),
      desc(works.id),
    )
    .limit(PAGE + 1)
    .offset(page * PAGE);
  return { items: rows.slice(0, PAGE), more: rows.length > PAGE };
}

export type WorkItem = Awaited<ReturnType<typeof listWorks>>["items"][number];

export async function getWork(id: number, viewerId: number) {
  return db
    .select(workFields)
    .from(works)
    .leftJoin(entries, and(eq(entries.workId, works.id), eq(entries.memberId, viewerId)))
    .where(eq(works.id, id))
    .get();
}

export async function getEntry(workId: number, memberId: number) {
  return db
    .select()
    .from(entries)
    .where(and(eq(entries.workId, workId), eq(entries.memberId, memberId)))
    .get();
}

/** What the other members made of it. */
export async function listWorkEntries(workId: number, viewerId: number) {
  return db
    .select({
      id: entries.id,
      memberId: entries.memberId,
      username: sql<string>`${members.username}`,
      status: entries.status,
      rating: entries.rating,
      note: entries.note,
      updatedAt: entries.updatedAt,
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
    .orderBy(desc(sql`${entries.note} <> ''`), desc(entries.updatedAt))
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
    })
    .from(entries)
    .innerJoin(works, eq(works.id, entries.workId))
    .where(eq(entries.memberId, memberId))
    .orderBy(desc(entries.updatedAt), desc(entries.id));
}

export type ShelfItem = Awaited<ReturnType<typeof listShelf>>[number];
