"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, gt, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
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
  respects,
  threads,
  works,
} from "@/db/schema";
import { LIMITS, REPORT_REASONS } from "@/lib/limits";
import { ROOM_IDS } from "@/lib/rooms";
import { getViewer, isApproved, type ApprovedViewer } from "@/lib/viewer";

/** Every function in this file can be called with a plain POST request, so each one checks the caller itself. */

export type FormState = { error?: string; ok?: number };

const id = z.number().int().positive();
const MINUTE = 60_000;

async function member(): Promise<ApprovedViewer> {
  const viewer = await getViewer();
  if (!isApproved(viewer)) throw new Error("Members only.");
  return viewer;
}

async function admin(): Promise<ApprovedViewer> {
  const viewer = await member();
  if (!viewer.isAdmin) throw new Error("Not allowed.");
  return viewer;
}

const refresh = () => revalidatePath("/", "layout");

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
};

function firstError(error: z.ZodError): FormState {
  return { error: error.issues[0]?.message ?? "Check the form and try again." };
}

async function notify(to: number, actor: number, kind: "reply" | "mention" | "respect" | "follow", threadId?: number) {
  if (to === actor) return;
  const muted = await db
    .select({ id: mutes.memberId })
    .from(mutes)
    .where(and(eq(mutes.memberId, to), eq(mutes.mutedId, actor)))
    .get();
  if (muted) return;

  if (kind === "respect" || kind === "follow") {
    // Toggling on and off must not send the same notice twice.
    await db
      .delete(notices)
      .where(
        and(
          eq(notices.memberId, to),
          eq(notices.actorId, actor),
          eq(notices.kind, kind),
          threadId ? eq(notices.threadId, threadId) : undefined,
        ),
      );
  }
  await db.insert(notices).values({ memberId: to, actorId: actor, kind, threadId });
}

async function notifyMentions(text: string, actor: number, threadId: number, skip: number[] = []) {
  const names = [...new Set([...text.matchAll(/(?<![\w/])@([a-z0-9_]{3,20})\b/gi)].map((m) => m[1].toLowerCase()))].slice(0, 10);
  if (names.length === 0) return;
  const found = await db
    .select({ id: members.id })
    .from(members)
    .where(and(inArray(members.username, names), eq(members.status, "approved")));
  for (const m of found) {
    if (!skip.includes(m.id)) await notify(m.id, actor, "mention", threadId);
  }
}

// ── Joining ─────────────────────────────────────────────

const applicationSchema = z.object({
  username: z
    .string()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Pick a name of 3 to 20 letters, numbers or underscores."),
  age: z.coerce
    .number({ message: "Enter your age as a number." })
    .int("Enter your age as a whole number.")
    .min(18, "You must be 18 or older to join.")
    .max(120, "Enter your real age."),
  bio: z.string().max(LIMITS.bio, `Keep the introduction under ${LIMITS.bio} characters.`),
  motivation: z
    .string()
    .min(LIMITS.motivationMin, `Tell us a little more, at least ${LIMITS.motivationMin} characters.`)
    .max(LIMITS.motivation, `Keep it under ${LIMITS.motivation} characters.`),
  rules: z.literal("on", { message: "You need to accept the house rules." }),
});

export async function submitApplication(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  if (viewer.status !== "new") return { error: "You have already applied." };

  const parsed = applicationSchema.safeParse({
    username: field(form, "username"),
    age: field(form, "age"),
    bio: field(form, "bio"),
    motivation: field(form, "motivation"),
    rules: field(form, "rules"),
  });
  if (!parsed.success) return firstError(parsed.error);
  const { username, age, bio, motivation } = parsed.data;

  const taken = await db.select({ id: members.id }).from(members).where(eq(members.username, username)).get();
  if (taken) return { error: "That name is taken. Try another." };

  await db.insert(applications).values({ memberId: viewer.id, age, motivation }).onConflictDoNothing();
  try {
    await db
      .update(members)
      .set({ username, bio, status: viewer.isAdmin ? "approved" : "pending" })
      .where(and(eq(members.id, viewer.id), eq(members.status, "new")));
  } catch {
    return { error: "That name is taken. Try another." };
  }
  refresh();
  if (viewer.isAdmin) redirect("/social/feed");
  return { ok: Date.now() };
}

// ── Writing ─────────────────────────────────────────────

const threadSchema = z.object({
  room: z.enum(ROOM_IDS, { message: "Choose a room." }),
  title: z.string().max(LIMITS.title, `Keep the title under ${LIMITS.title} characters.`),
  body: z
    .string()
    .min(1, "Write something first.")
    .max(LIMITS.thread, `Keep the post under ${LIMITS.thread} characters.`),
});

/** An error message when the member has posted too much, otherwise nothing. */
async function postingTooFast(memberId: number) {
  const recent = await db
    .select({ n: count() })
    .from(threads)
    .where(and(eq(threads.authorId, memberId), gt(threads.createdAt, Date.now() - 60 * MINUTE)))
    .get();
  return (recent?.n ?? 0) >= 10 ? "That is ten posts in an hour. Take a break and come back." : undefined;
}

export async function createThread(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = threadSchema.safeParse({
    room: field(form, "room"),
    title: field(form, "title"),
    body: field(form, "body"),
  });
  if (!parsed.success) return firstError(parsed.error);

  const tooFast = await postingTooFast(viewer.id);
  if (tooFast) return { error: tooFast };

  const row = await db
    .insert(threads)
    .values({ ...parsed.data, authorId: viewer.id })
    .returning({ id: threads.id })
    .get();
  await notifyMentions(parsed.data.body, viewer.id, row.id);
  refresh();
  return { ok: row.id };
}

export async function createReply(threadId: number, _: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const target = await db
    .select({ id: threads.id, authorId: threads.authorId })
    .from(threads)
    .innerJoin(members, eq(members.id, threads.authorId))
    .where(and(eq(threads.id, id.parse(threadId)), isNull(threads.deletedAt), eq(members.status, "approved")))
    .get();
  if (!target) return { error: "This post is no longer here." };

  const body = field(form, "body");
  if (!body) return { error: "Write something first." };
  if (body.length > LIMITS.reply) return { error: `Keep the reply under ${LIMITS.reply} characters.` };

  const recent = await db
    .select({ n: count() })
    .from(replies)
    .where(and(eq(replies.authorId, viewer.id), gt(replies.createdAt, Date.now() - 10 * MINUTE)))
    .get();
  if ((recent?.n ?? 0) >= 30) return { error: "You are replying very fast. Wait a few minutes." };

  const row = await db
    .insert(replies)
    .values({ threadId: target.id, authorId: viewer.id, body })
    .returning({ id: replies.id })
    .get();
  await notify(target.authorId, viewer.id, "reply", target.id);
  await notifyMentions(body, viewer.id, target.id, [target.authorId]);
  refresh();
  return { ok: row.id };
}

export async function deleteThread(threadId: number) {
  const viewer = await member();
  await db
    .update(threads)
    .set({ deletedAt: Date.now() })
    .where(and(eq(threads.id, id.parse(threadId)), viewer.isAdmin ? undefined : eq(threads.authorId, viewer.id)));
  refresh();
}

export async function deleteReply(replyId: number) {
  const viewer = await member();
  await db
    .update(replies)
    .set({ deletedAt: Date.now() })
    .where(and(eq(replies.id, id.parse(replyId)), viewer.isAdmin ? undefined : eq(replies.authorId, viewer.id)));
  refresh();
}

// ── People ──────────────────────────────────────────────

export async function setRespect(threadId: number, on: boolean) {
  const viewer = await member();
  const target = await db
    .select({ id: threads.id, authorId: threads.authorId })
    .from(threads)
    .where(and(eq(threads.id, id.parse(threadId)), isNull(threads.deletedAt)))
    .get();
  if (!target || target.authorId === viewer.id) return;

  if (on) {
    await db.insert(respects).values({ threadId: target.id, memberId: viewer.id }).onConflictDoNothing();
    await notify(target.authorId, viewer.id, "respect", target.id);
  } else {
    await db.delete(respects).where(and(eq(respects.threadId, target.id), eq(respects.memberId, viewer.id)));
  }
  refresh();
}

export async function setFollow(memberId: number, on: boolean) {
  const viewer = await member();
  const other = id.parse(memberId);
  if (other === viewer.id) return;
  if (on) {
    await db.insert(follows).values({ followerId: viewer.id, followedId: other }).onConflictDoNothing();
    await notify(other, viewer.id, "follow");
  } else {
    await db.delete(follows).where(and(eq(follows.followerId, viewer.id), eq(follows.followedId, other)));
  }
  refresh();
}

export async function setMute(memberId: number, on: boolean) {
  const viewer = await member();
  const other = id.parse(memberId);
  if (other === viewer.id) return;
  if (on) {
    await db.insert(mutes).values({ memberId: viewer.id, mutedId: other }).onConflictDoNothing();
    await db.delete(follows).where(and(eq(follows.followerId, viewer.id), eq(follows.followedId, other)));
  } else {
    await db.delete(mutes).where(and(eq(mutes.memberId, viewer.id), eq(mutes.mutedId, other)));
  }
  refresh();
}

export async function sendReport(kind: "thread" | "reply" | "note", targetId: number, reason: string) {
  const viewer = await member();
  const values = z
    .object({ kind: z.enum(["thread", "reply", "note"]), targetId: id, reason: z.enum(REPORT_REASONS) })
    .parse({ kind, targetId, reason });
  const existing = await db
    .select({ id: reports.id })
    .from(reports)
    .where(
      and(
        eq(reports.reporterId, viewer.id),
        eq(reports.kind, values.kind),
        eq(reports.targetId, values.targetId),
        isNull(reports.resolvedAt),
      ),
    )
    .get();
  if (!existing) await db.insert(reports).values({ ...values, reporterId: viewer.id });
  refresh();
}

const profileSchema = z.object({
  bio: z.string().max(LIMITS.bio, `Keep the introduction under ${LIMITS.bio} characters.`),
  city: z.string().max(LIMITS.city, `Keep the city under ${LIMITS.city} characters.`),
  askMe: z.string().max(LIMITS.askMe, `Keep it under ${LIMITS.askMe} characters.`),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = profileSchema.safeParse({
    bio: field(form, "bio"),
    city: field(form, "city"),
    askMe: field(form, "askMe"),
  });
  if (!parsed.success) return firstError(parsed.error);
  await db.update(members).set(parsed.data).where(eq(members.id, viewer.id));
  refresh();
  return { ok: Date.now() };
}

export async function markNoticesRead() {
  const viewer = await member();
  await db
    .update(notices)
    .set({ readAt: Date.now() })
    .where(and(eq(notices.memberId, viewer.id), isNull(notices.readAt)));
  refresh();
}

// ── The shelf ───────────────────────────────────────────

const workSchema = z.object({
  kind: z.enum(["book", "film", "series"], { message: "Choose book, film or series." }),
  title: z.string().min(1, "Enter the title.").max(LIMITS.workTitle, "That title is too long."),
  creator: z.string().max(LIMITS.creator, "That name is too long."),
  year: z
    .string()
    .regex(/^\d{1,4}$/, "Enter the year as a number, like 1999.")
    .transform(Number)
    .refine((y) => y >= 1 && y <= new Date().getFullYear() + 1, "That year is in the future.")
    .or(z.literal("").transform(() => null)),
});

const slugOf = (title: string, year: number | null) =>
  `${title.normalize("NFKC").toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, " ").trim() || title}|${year ?? ""}`;

export async function addWork(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = workSchema.safeParse({
    kind: field(form, "kind"),
    title: field(form, "title").replace(/\s+/g, " "),
    creator: field(form, "creator").replace(/\s+/g, " "),
    year: field(form, "year"),
  });
  if (!parsed.success) return firstError(parsed.error);
  const { kind, title, creator, year } = parsed.data;
  const slug = slugOf(title, year);
  const find = () =>
    db.select({ id: works.id }).from(works).where(and(eq(works.kind, kind), eq(works.slug, slug))).get();

  let work = await find();
  if (!work) {
    const today = await db
      .select({ n: count() })
      .from(works)
      .where(and(eq(works.addedBy, viewer.id), gt(works.createdAt, Date.now() - 24 * 60 * MINUTE)))
      .get();
    if ((today?.n ?? 0) >= 30) return { error: "You have added thirty titles today. Add the rest tomorrow." };
    await db.insert(works).values({ kind, title, creator, year, slug, addedBy: viewer.id }).onConflictDoNothing();
    work = await find();
  }
  refresh();
  redirect(`/shelf/${work!.id}`);
}

const entrySchema = z.object({
  status: z.enum(["want", "current", "done"], { message: "Say where you are with it." }),
  rating: z.coerce.number().int().min(1).max(10).nullable(),
  note: z.string().max(LIMITS.note, `Keep the note under ${LIMITS.note} characters.`),
  favourite: z.boolean(),
  share: z.boolean(),
});

export async function saveEntry(workId: number, _: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const work = await db.select().from(works).where(eq(works.id, id.parse(workId))).get();
  if (!work) return { error: "This is no longer on the shelf." };

  const parsed = entrySchema.safeParse({
    status: field(form, "status"),
    rating: field(form, "rating") || null,
    note: field(form, "note"),
    favourite: form.get("favourite") === "on",
    share: form.get("share") === "on",
  });
  if (!parsed.success) return firstError(parsed.error);
  const { status, note, share } = parsed.data;
  // A rating or a favourite only makes sense once he has finished it.
  const rating = status === "done" ? parsed.data.rating : null;
  const favourite = status === "done" && parsed.data.favourite;

  if (favourite) {
    const others = await db
      .select({ n: count() })
      .from(entries)
      .innerJoin(works, eq(works.id, entries.workId))
      .where(
        and(
          eq(entries.memberId, viewer.id),
          eq(entries.favourite, true),
          eq(works.kind, work.kind),
          ne(entries.workId, work.id),
        ),
      )
      .get();
    if ((others?.n ?? 0) >= LIMITS.favourites) {
      return { error: `You already have ${LIMITS.favourites} favourites of this kind. Drop one first.` };
    }
  }
  if (share) {
    if (!note) return { error: "Write a few words before you share it." };
    const tooFast = await postingTooFast(viewer.id);
    if (tooFast) return { error: tooFast };
  }

  const values = { status, rating, note, favourite, updatedAt: Date.now() };
  await db
    .insert(entries)
    .values({ ...values, memberId: viewer.id, workId: work.id })
    .onConflictDoUpdate({ target: [entries.memberId, entries.workId], set: values });

  if (share) {
    const row = await db
      .insert(threads)
      .values({ authorId: viewer.id, room: "books-film", body: note, workId: work.id, rating })
      .returning({ id: threads.id })
      .get();
    await notifyMentions(note, viewer.id, row.id);
  }
  refresh();
  return { ok: Date.now() };
}

export async function removeEntry(workId: number) {
  const viewer = await member();
  await db.delete(entries).where(and(eq(entries.workId, id.parse(workId)), eq(entries.memberId, viewer.id)));
  refresh();
}

// ── Running the club ────────────────────────────────────

export async function decideApplication(memberId: number, approve: boolean) {
  await admin();
  const target = id.parse(memberId);
  await db
    .update(members)
    .set({ status: approve ? "approved" : "denied" })
    .where(and(eq(members.id, target), eq(members.status, "pending")));
  await db.update(applications).set({ decidedAt: Date.now() }).where(eq(applications.memberId, target));
  refresh();
}

export async function resolveReport(reportId: number, remove: boolean) {
  await admin();
  const report = await db.select().from(reports).where(eq(reports.id, id.parse(reportId))).get();
  if (!report) return;
  if (remove) {
    if (report.kind === "note") {
      await db.update(entries).set({ note: "" }).where(eq(entries.id, report.targetId));
    } else {
      const table = report.kind === "thread" ? threads : replies;
      await db.update(table).set({ deletedAt: Date.now() }).where(eq(table.id, report.targetId));
    }
  }
  // Other open reports about the same text are settled by the same decision.
  await db
    .update(reports)
    .set({ resolvedAt: Date.now() })
    .where(and(eq(reports.kind, report.kind), eq(reports.targetId, report.targetId), isNull(reports.resolvedAt)));
  refresh();
}

export async function setMemberAccess(memberId: number, allowed: boolean) {
  const viewer = await admin();
  const target = id.parse(memberId);
  if (target === viewer.id) return;
  await db
    .update(members)
    .set({ status: allowed ? "approved" : "banned" })
    .where(and(eq(members.id, target), inArray(members.status, ["approved", "denied", "banned"])));
  refresh();
}

/** Removes a title for everyone, together with all ratings of it. Posts about it stay. */
export async function removeWork(workId: number) {
  await admin();
  const target = id.parse(workId);
  await db.batch([
    db.update(threads).set({ workId: null, rating: null }).where(eq(threads.workId, target)),
    db.delete(entries).where(eq(entries.workId, target)),
    db.delete(works).where(eq(works.id, target)),
  ]);
  refresh();
  redirect("/shelf");
}
