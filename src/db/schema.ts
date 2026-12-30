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

export type WorkKind = "book" | "film" | "series";

/** One book, film or series. Shared by the whole club; members add what is missing. */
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
    body: text("body").notNull(),
    /** Set when the post was shared from the shelf. The rating is the one given at that moment. */
    workId: integer("work_id").references(() => works.id, { onDelete: "set null" }),
    rating: integer("rating"),
    createdAt: createdAt(),
    deletedAt: integer("deleted_at"),
  },
  (t) => [index("threads_room_idx").on(t.room, t.id), index("threads_author_idx").on(t.authorId, t.id)],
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
    kind: text("kind").$type<"reply" | "mention" | "respect" | "follow">().notNull(),
    threadId: integer("thread_id").references(() => threads.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    readAt: integer("read_at"),
  },
  (t) => [index("notices_member_idx").on(t.memberId, t.id)],
);

export type Member = typeof members.$inferSelect;
