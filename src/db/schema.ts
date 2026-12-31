import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/** All timestamps are Unix milliseconds. */
const createdAt = () =>
  integer("created_at")
    .notNull()
    .$defaultFn(() => Date.now());

export type MemberStatus = "new" | "pending" | "approved" | "denied" | "banned";

export const members = sqliteTable("members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clerkId: text("clerk_id").notNull().unique(),
  /** Only set when Clerk has verified the address. */
  email: text("email").notNull().default(""),
  username: text("username").unique(),
  bio: text("bio").notNull().default(""),
  city: text("city").notNull().default(""),
  askMe: text("ask_me").notNull().default(""),
  /** Willing to welcome new members. */
  hosting: integer("hosting", { mode: "boolean" }).notNull().default(false),
  /** What stands next to his name: a badge id, "arms" for his own arms, or empty for the best he has. */
  wears: text("wears").notNull().default(""),
  status: text("status").$type<MemberStatus>().notNull().default("new"),
  createdAt: createdAt(),
});

export const applications = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id")
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: "cascade" }),
  age: integer("age").notNull(),
  motivation: text("motivation").notNull(),
  createdAt: createdAt(),
  decidedAt: integer("decided_at"),
});

export type WorkKind = "book" | "story" | "film" | "series" | "game" | "album" | "podcast";

/** One book, film, game and so on. Shared by the whole club; members add what is missing. */
export const works = sqliteTable(
  "works",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    kind: text("kind").$type<WorkKind>().notNull(),
    title: text("title").notNull(),
    creator: text("creator").notNull().default(""),
    year: integer("year"),
    /** Normalised title and year, so the same thing is not added twice. */
    slug: text("slug").notNull(),
    /** Ids elsewhere, known when the title came from a search. */
    wikidata: text("wikidata").notNull().default(""),
    imdb: text("imdb").notNull().default(""),
    addedBy: integer("added_by").references(() => members.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("works_kind_slug_idx").on(t.kind, t.slug)],
);

export type EntryStatus = "want" | "current" | "done";

/** A work on one member's shelf, with his rating and note. */
export const entries = sqliteTable(
  "entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    workId: integer("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "cascade" }),
    status: text("status").$type<EntryStatus>().notNull(),
    /** 1 to 10, only for finished works. */
    rating: integer("rating"),
    note: text("note").notNull().default(""),
    favourite: integer("favourite", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [uniqueIndex("entries_member_work_idx").on(t.memberId, t.workId), index("entries_work_idx").on(t.workId)],
);

export const threads = sqliteTable(
  "threads",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    authorId: integer("author_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    room: text("room").notNull(),
    title: text("title").notNull().default(""),
    /** What kind of post it is, see lib/tags.ts. Empty for an ordinary one. */
    tag: text("tag").notNull().default(""),
    body: text("body").notNull(),
    /** Set when the post was shared from the shelf. The rating is the one given at that moment. */
    workId: integer("work_id").references(() => works.id, { onDelete: "set null" }),
    rating: integer("rating"),
    createdAt: createdAt(),
    deletedAt: integer("deleted_at"),
  },
  (t) => [index("threads_room_idx").on(t.room, t.id), index("threads_author_idx").on(t.authorId, t.id), index("threads_tag_idx").on(t.tag, t.id)],
);

export const replies = sqliteTable(
  "replies",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    threadId: integer("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
    deletedAt: integer("deleted_at"),
  },
  (t) => [index("replies_thread_idx").on(t.threadId, t.id), index("replies_author_idx").on(t.authorId, t.id)],
);

export const respects = sqliteTable(
  "respects",
  {
    threadId: integer("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.threadId, t.memberId] })],
);

export const follows = sqliteTable(
  "follows",
  {
    followerId: integer("follower_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    followedId: integer("followed_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followedId] })],
);

export const mutes = sqliteTable(
  "mutes",
  {
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    mutedId: integer("muted_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.mutedId] })],
);

export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reporterId: integer("reporter_id")
    .notNull()
    .references(() => members.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"thread" | "reply" | "note">().notNull(),
  targetId: integer("target_id").notNull(),
  reason: text("reason").notNull(),
  createdAt: createdAt(),
  resolvedAt: integer("resolved_at"),
});

export type NoticeKind = "reply" | "mention" | "respect" | "follow" | "review" | "host" | "guest" | "badge";

export const notices = sqliteTable(
  "notices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    actorId: integer("actor_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    kind: text("kind").$type<NoticeKind>().notNull(),
    threadId: integer("thread_id").references(() => threads.id, { onDelete: "cascade" }),
    workId: integer("work_id").references(() => works.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    readAt: integer("read_at"),
  },
  (t) => [index("notices_member_idx").on(t.memberId, t.id)],
);

/** Respect for what a member wrote about a work. */
export const entryRespects = sqliteTable(
  "entry_respects",
  {
    entryId: integer("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.memberId] })],
);

/** Posts a member keeps for later. Nobody else sees them. */
export const saves = sqliteTable(
  "saves",
  {
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    threadId: integer("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.threadId] })],
);

/** Whether a recommendation turned out to be useful. */
export const verdicts = sqliteTable(
  "verdicts",
  {
    threadId: integer("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    useful: integer("useful", { mode: "boolean" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.threadId, t.memberId] })],
);

/** The club dictionary. A word shows once an admin has let it in. */
export const words = sqliteTable("words", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  term: text("term").notNull(),
  slug: text("slug").notNull().unique(),
  meaning: text("meaning").notNull(),
  addedBy: integer("added_by").references(() => members.id, { onDelete: "set null" }),
  approved: integer("approved", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** Who welcomed whom, and how the new member rated it. */
export const tours = sqliteTable(
  "tours",
  {
    guestId: integer("guest_id")
      .primaryKey()
      .references(() => members.id, { onDelete: "cascade" }),
    hostId: integer("host_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    stars: integer("stars"),
    createdAt: createdAt(),
  },
  (t) => [index("tours_host_idx").on(t.hostId)],
);

/** Badges are given by admins and are never for sale. One row per kind; a higher rank replaces the lower one. */
export const badges = sqliteTable(
  "badges",
  {
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    /** See lib/badges.ts for both. */
    badge: text("badge").notNull(),
    rank: integer("rank").notNull(),
    reason: text("reason").notNull().default(""),
    givenBy: integer("given_by").references(() => members.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.badge] })],
);

/** A day counter on a member's profile. */
export const journeys = sqliteTable(
  "journeys",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** First day, as YYYY-MM-DD. */
    startedOn: text("started_on").notNull(),
    /** How many days he gave himself. Empty means open-ended. */
    goalDays: integer("goal_days"),
    createdAt: createdAt(),
  },
  (t) => [index("journeys_member_idx").on(t.memberId, t.id)],
);

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  details: text("details").notNull().default(""),
  startsAt: integer("starts_at").notNull(),
  createdBy: integer("created_by").references(() => members.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const eventGuests = sqliteTable(
  "event_guests",
  {
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.memberId] })],
);

/** A phone or browser that wants notifications. The address is given out by its maker and only reaches that device. */
export const devices = sqliteTable(
  "devices",
  {
    endpoint: text("endpoint").primaryKey(),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("devices_member_idx").on(t.memberId)],
);

/** Keys the site makes for itself on first use. Never sent to a browser, apart from the public half of a pair. */
export const siteKeys = sqliteTable("site_keys", {
  id: text("id").primaryKey(),
  publicKey: text("public_key").notNull(),
  privateKey: text("private_key").notNull(),
});

/** How much a member did in one window of time. Old rows are swept away as new ones come in. */
export const hits = sqliteTable(
  "hits",
  {
    memberId: integer("member_id").notNull(),
    kind: text("kind").notNull(),
    /** Start of the window. */
    since: integer("since").notNull(),
    n: integer("n").notNull(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.kind, t.since] }), index("hits_since_idx").on(t.since)],
);

/** Switches an admin can flip while the site is running. */
export const switches = sqliteTable("switches", {
  id: text("id").primaryKey(),
  on: integer("on", { mode: "boolean" }).notNull(),
});

export type Member = typeof members.$inferSelect;
