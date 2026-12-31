"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { and, count, eq, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  applications,
  badges,
  devices,
  entries,
  entryRespects,
  eventGuests,
  events,
  follows,
  journeys,
  members,
  mutes,
  notices,
  replies,
  reports,
  respects,
  saves,
  switches,
  threads,
  tours,
  verdicts,
  words,
  works,
  type NoticeKind,
  type WorkKind,
} from "@/db/schema";
import { BADGES, findTeamBadge, RANKS, TEAM } from "@/lib/badges";
import { fetchWork, lookUp, type Found } from "@/lib/lookup";
import { NOTICE_TEXT, noticeUrl } from "@/lib/notices";
import { isPushAddress, pushPublicKey, pushTo } from "@/lib/push";
import { LIMITS, REPORT_REASONS } from "@/lib/limits";
import { ROOM_IDS } from "@/lib/rooms";
import { KIND_IDS } from "@/lib/shelf";
import { findTag } from "@/lib/tags";
import { today } from "@/lib/time";
import { tooMuch } from "@/lib/throttle";
import { getViewer, isApproved, type ApprovedViewer } from "@/lib/viewer";

/** Every function in this file can be called with a plain POST request, so each one checks the caller itself. */

export type FormState = { error?: string; ok?: number };

const id = z.number().int().positive();
const MINUTE = 60_000;

async function member(): Promise<ApprovedViewer> {
  const viewer = await getViewer();
  if (!isApproved(viewer)) throw new Error("Members only.");
  if (await tooMuch(viewer.id, "write")) throw new Error("Too fast. Wait a minute.");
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

async function notify(to: number, actor: number, kind: NoticeKind, threadId?: number, workId?: number) {
  if (to === actor) return;
  const muted = await db
    .select({ id: mutes.memberId })
    .from(mutes)
    .where(and(eq(mutes.memberId, to), eq(mutes.mutedId, actor)))
    .get();
  if (muted) return;

  if (kind === "respect" || kind === "follow" || kind === "review" || kind === "badge") {
    // Toggling on and off must not send the same notice twice.
    await db
      .delete(notices)
      .where(
        and(
          eq(notices.memberId, to),
          eq(notices.actorId, actor),
          eq(notices.kind, kind),
          threadId ? eq(notices.threadId, threadId) : undefined,
          workId ? eq(notices.workId, workId) : undefined,
        ),
      );
  }
  await db.insert(notices).values({ memberId: to, actorId: actor, kind, threadId, workId });

  after(async () => {
    const from = await db.select({ name: members.username }).from(members).where(eq(members.id, actor)).get();
    if (!from?.name) return;
    // Only who and what kind. What was written stays inside the club, not on a lock screen.
    await pushTo(to, {
      title: `${from.name} ${NOTICE_TEXT[kind]}`,
      url: noticeUrl({ kind, threadId, workId, actor: from.name }),
      tag: `${kind}-${threadId ?? workId ?? actor}`,
    });
  });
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
  if (await tooMuch(viewer.id, "write")) return { error: "Too many tries. Wait a minute." };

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
  tag: z.string().refine((t) => t === "" || findTag(t), "Choose a type from the list."),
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
    tag: field(form, "tag"),
    room: field(form, "room"),
    title: field(form, "title"),
    body: field(form, "body"),
  });
  if (!parsed.success) return firstError(parsed.error);

  if (parsed.data.tag === "weekly") {
    if (!viewer.isAdmin) return { error: "Only admins open the topic of the week." };
    if (!parsed.data.title) return { error: "Give the topic a title." };
  }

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

export async function setNoteRespect(entryId: number, on: boolean) {
  const viewer = await member();
  const target = await db
    .select({ id: entries.id, memberId: entries.memberId, workId: entries.workId })
    .from(entries)
    .where(and(eq(entries.id, id.parse(entryId)), ne(entries.note, "")))
    .get();
  if (!target || target.memberId === viewer.id) return;

  if (on) {
    await db.insert(entryRespects).values({ entryId: target.id, memberId: viewer.id }).onConflictDoNothing();
    await notify(target.memberId, viewer.id, "review", undefined, target.workId);
  } else {
    await db
      .delete(entryRespects)
      .where(and(eq(entryRespects.entryId, target.id), eq(entryRespects.memberId, viewer.id)));
  }
  refresh();
}

export async function setSaved(threadId: number, on: boolean) {
  const viewer = await member();
  const target = await db
    .select({ id: threads.id })
    .from(threads)
    .where(and(eq(threads.id, id.parse(threadId)), isNull(threads.deletedAt)))
    .get();
  if (!target) return;
  if (on) await db.insert(saves).values({ memberId: viewer.id, threadId: target.id }).onConflictDoNothing();
  else await db.delete(saves).where(and(eq(saves.memberId, viewer.id), eq(saves.threadId, target.id)));
  refresh();
}

/** Says whether a recommendation helped. `null` takes the answer back. */
export async function setVerdict(threadId: number, useful: boolean | null) {
  const viewer = await member();
  const answer = z.boolean().nullable().parse(useful);
  const target = await db
    .select({ id: threads.id, authorId: threads.authorId })
    .from(threads)
    .where(and(eq(threads.id, id.parse(threadId)), eq(threads.tag, "recommend"), isNull(threads.deletedAt)))
    .get();
  if (!target || target.authorId === viewer.id) return;
  if (answer === null) {
    await db.delete(verdicts).where(and(eq(verdicts.threadId, target.id), eq(verdicts.memberId, viewer.id)));
  } else {
    await db
      .insert(verdicts)
      .values({ threadId: target.id, memberId: viewer.id, useful: answer })
      .onConflictDoUpdate({ target: [verdicts.threadId, verdicts.memberId], set: { useful: answer } });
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
  hosting: z.boolean(),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = profileSchema.safeParse({
    bio: field(form, "bio"),
    city: field(form, "city"),
    askMe: field(form, "askMe"),
    hosting: form.get("hosting") === "on",
  });
  if (!parsed.success) return firstError(parsed.error);
  await db.update(members).set(parsed.data).where(eq(members.id, viewer.id));
  refresh();
  return { ok: Date.now() };
}

/** "arms", the crown, one of his badges, or empty for the best he has. */
export async function setWears(choice: string) {
  const viewer = await member();
  const value = z.string().max(20).parse(choice);
  if (value !== "" && value !== "arms") {
    const has = await db
      .select({ badge: badges.badge })
      .from(badges)
      .where(and(eq(badges.memberId, viewer.id), eq(badges.badge, value)))
      .get();
    if (!has) return;
  }
  await db.update(members).set({ wears: value }).where(eq(members.id, viewer.id));
  refresh();
}

export async function notificationKey() {
  await member();
  return pushPublicKey();
}

const deviceSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushAddress, "Unknown notification service."),
  p256dh: z.string().regex(/^[A-Za-z0-9_-]{80,100}={0,2}$/),
  auth: z.string().regex(/^[A-Za-z0-9_-]{16,32}={0,2}$/),
});

/** Turns notifications on for the device that asks. */
export async function addDevice(device: { endpoint: string; p256dh: string; auth: string }): Promise<{ ok: boolean }> {
  const viewer = await member();
  const parsed = deviceSchema.safeParse(device);
  if (!parsed.success) return { ok: false };
  const { endpoint, p256dh, auth } = parsed.data;
  // The same phone may have belonged to another account before; it now rings for this one only.
  await db
    .insert(devices)
    .values({ endpoint, p256dh, auth, memberId: viewer.id })
    .onConflictDoUpdate({ target: devices.endpoint, set: { p256dh, auth, memberId: viewer.id, createdAt: Date.now() } });
  // Ten devices are plenty. The oldest ones go.
  const old = await db
    .select({ endpoint: devices.endpoint })
    .from(devices)
    .where(eq(devices.memberId, viewer.id))
    .orderBy(sql`${devices.createdAt} desc`)
    .limit(50)
    .offset(10);
  if (old.length > 0) await db.delete(devices).where(inArray(devices.endpoint, old.map((d) => d.endpoint)));
  await pushTo(viewer.id, { title: "Notifications are on", url: "/notices", tag: "hello" });
  return { ok: true };
}

export async function removeDevice(endpoint: string) {
  const viewer = await member();
  await db.delete(devices).where(and(eq(devices.endpoint, z.string().max(1000).parse(endpoint)), eq(devices.memberId, viewer.id)));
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
  kind: z.enum(KIND_IDS as [WorkKind, ...WorkKind[]], { message: "Choose what kind it is." }),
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
  return shelve(viewer.id, { kind, title, creator, year, wikidata: "", imdb: "" });
}

type NewWork = { kind: WorkKind; title: string; creator: string; year: number | null; wikidata: string; imdb: string };

/** Adds a title unless the shelf has it, and goes to its page either way. */
async function shelve(memberId: number, work: NewWork): Promise<FormState> {
  const { kind, title, year } = work;
  const slug = slugOf(title, year);
  const find = () =>
    db.select({ id: works.id }).from(works).where(and(eq(works.kind, kind), eq(works.slug, slug))).get();

  let row = await find();
  if (!row) {
    const added = await db
      .select({ n: count() })
      .from(works)
      .where(and(eq(works.addedBy, memberId), gt(works.createdAt, Date.now() - 24 * 60 * MINUTE)))
      .get();
    if ((added?.n ?? 0) >= 30) return { error: "You have added thirty titles today. Add the rest tomorrow." };
    await db.insert(works).values({ ...work, slug, addedBy: memberId }).onConflictDoNothing();
    row = await find();
  } else if (work.wikidata) {
    // Someone typed it in earlier: fill in what he left out.
    await db
      .update(works)
      .set({
        creator: sql`case when ${works.creator} = '' then ${work.creator} else ${works.creator} end`,
        wikidata: work.wikidata,
        imdb: work.imdb,
      })
      .where(and(eq(works.id, row.id), eq(works.wikidata, "")));
  }
  refresh();
  redirect(`/shelf/${row!.id}`);
}

const kindSchema = z.enum(KIND_IDS as [WorkKind, ...WorkKind[]]);

/** null means the search service could not be reached. */
export async function searchTitles(kind: WorkKind, text: string): Promise<Found[] | null> {
  const viewer = await member();
  if (await tooMuch(viewer.id, "search")) return null;
  return lookUp(kindSchema.parse(kind), z.string().max(LIMITS.workTitle).parse(text));
}

export async function addFound(kind: WorkKind, wikidata: string): Promise<FormState> {
  const viewer = await member();
  const type = kindSchema.parse(kind);
  const qid = z.string().regex(/^Q\d{1,12}$/).parse(wikidata);
  const known = await db
    .select({ id: works.id })
    .from(works)
    .where(and(eq(works.kind, type), eq(works.wikidata, qid)))
    .get();
  if (known) redirect(`/shelf/${known.id}`);
  const found = await fetchWork(type, qid);
  if (!found) return { error: "That title could not be fetched. Add it by hand below." };
  return shelve(viewer.id, {
    kind: type,
    wikidata: qid,
    title: found.title.slice(0, LIMITS.workTitle),
    creator: found.creator.slice(0, LIMITS.creator),
    year: found.year,
    imdb: found.imdb,
  });
}

const entrySchema = z.object({
  status: z.enum(["want", "current", "done"], { message: "Say where you are with it." }),
  rating: z.coerce.number().int().min(1).max(10).nullable(),
  note: z.string().max(LIMITS.note, `Keep the note under ${LIMITS.note} characters.`),
  favourite: z.boolean(),
  share: z.boolean(),
  recommend: z.boolean(),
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
    recommend: form.get("recommend") === "on",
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
      .values({ authorId: viewer.id, room: "books-film", body: note, workId: work.id, rating, tag: parsed.data.recommend ? "recommend" : "" })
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

/**
 * Picks who welcomes a new member: someone who offered, with the fewest guests so far, best rated first.
 * A host whose guests were unhappy (under 3 stars after three tours) is passed over. With no one left, the admin does it.
 */
async function assignHost(guestId: number, adminId: number) {
  const rated = sql<number>`(select count(stars) from tours where host_id = ${members.id})`;
  const average = sql<number>`coalesce((select avg(stars) from tours where host_id = ${members.id}), 0)`;
  const host = await db
    .select({ id: members.id })
    .from(members)
    .where(
      and(
        eq(members.status, "approved"),
        eq(members.hosting, true),
        ne(members.id, guestId),
        sql`(${rated} < 3 or ${average} >= 3)`,
      ),
    )
    .orderBy(sql`(select count(*) from tours where host_id = ${members.id})`, sql`${average} desc`, members.id)
    .limit(1)
    .get();
  const hostId = host?.id ?? adminId;
  const added = await db.insert(tours).values({ guestId, hostId }).onConflictDoNothing().returning({ id: tours.guestId });
  if (added.length === 0) return;
  await notify(hostId, guestId, "guest");
  await notify(guestId, hostId, "host");
}

export async function decideApplication(memberId: number, approve: boolean) {
  const viewer = await admin();
  const target = id.parse(memberId);
  const changed = await db
    .update(members)
    .set({ status: approve ? "approved" : "denied" })
    .where(and(eq(members.id, target), eq(members.status, "pending")))
    .returning({ id: members.id });
  await db.update(applications).set({ decidedAt: Date.now() }).where(eq(applications.memberId, target));
  if (approve && changed.length > 0) await assignHost(target, viewer.id);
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
    db.delete(notices).where(eq(notices.workId, target)),
    db.delete(entries).where(eq(entries.workId, target)),
    db.delete(works).where(eq(works.id, target)),
  ]);
  refresh();
  redirect("/shelf");
}

/** The guest rates his welcome once. Nobody sees a single rating, only a host's average. */
export async function rateHost(stars: number) {
  const viewer = await member();
  const value = z.number().int().min(1).max(5).parse(stars);
  await db
    .update(tours)
    .set({ stars: value })
    .where(and(eq(tours.guestId, viewer.id), isNull(tours.stars)));
  refresh();
}

// ── The dictionary ──────────────────────────────────────

const wordSchema = z.object({
  term: z.string().min(1, "Enter the word.").max(LIMITS.term, `Keep the word under ${LIMITS.term} characters.`),
  meaning: z
    .string()
    .min(10, "Explain it in a sentence.")
    .max(LIMITS.meaning, `Keep the meaning under ${LIMITS.meaning} characters.`),
});

export async function addWord(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = wordSchema.safeParse({
    term: field(form, "term").replace(/\s+/g, " "),
    meaning: field(form, "meaning"),
  });
  if (!parsed.success) return firstError(parsed.error);
  const today = await db
    .select({ n: count() })
    .from(words)
    .where(and(eq(words.addedBy, viewer.id), gt(words.createdAt, Date.now() - 24 * 60 * MINUTE)))
    .get();
  if (!viewer.isAdmin && (today?.n ?? 0) >= 5) return { error: "Five words a day is plenty. Come back tomorrow." };

  const added = await db
    .insert(words)
    .values({ ...parsed.data, slug: slugOf(parsed.data.term, null), addedBy: viewer.id, approved: viewer.isAdmin })
    .onConflictDoNothing()
    .returning({ id: words.id });
  if (added.length === 0) return { error: "That word is already in the dictionary, or waiting to get in." };
  refresh();
  return { ok: added[0].id };
}

export async function decideWord(wordId: number, approve: boolean) {
  await admin();
  const target = eq(words.id, id.parse(wordId));
  if (approve) await db.update(words).set({ approved: true }).where(target);
  else await db.delete(words).where(target);
  refresh();
}

export async function setWinter(on: boolean) {
  await admin();
  const value = z.boolean().parse(on);
  await db.insert(switches).values({ id: "winter", on: value }).onConflictDoUpdate({ target: switches.id, set: { on: value } });
  refresh();
}

// ── Badges ──────────────────────────────────────────────

const badgeSchema = z.object({
  badge: z.enum([...BADGES, ...TEAM].map((b) => b.id) as [string, ...string[]], { message: "Choose a badge." }),
  rank: z.coerce.number().int().min(1).max(RANKS.length),
  reason: z.string().max(LIMITS.badgeReason, `Keep the reason under ${LIMITS.badgeReason} characters.`),
});

/** Gives a badge, or changes its rank when he already has it. */
export async function giveBadge(memberId: number, _: FormState, form: FormData): Promise<FormState> {
  const viewer = await admin();
  const parsed = badgeSchema.safeParse({
    badge: field(form, "badge"),
    rank: field(form, "rank"),
    reason: field(form, "reason"),
  });
  if (!parsed.success) return firstError(parsed.error);
  const target = await db
    .select({ id: members.id })
    .from(members)
    .where(and(eq(members.id, id.parse(memberId)), eq(members.status, "approved")))
    .get();
  if (!target) return { error: "He is not a member any more." };
  const team = findTeamBadge(parsed.data.badge);
  if (team && !viewer.isOwner) return { error: "Only the owner gives the badges of the team." };
  // A team badge has one fixed colour, whatever the form says.
  const values = { ...parsed.data, rank: team?.rank ?? parsed.data.rank, givenBy: viewer.id, createdAt: Date.now() };
  await db
    .insert(badges)
    .values({ ...values, memberId: target.id })
    .onConflictDoUpdate({ target: [badges.memberId, badges.badge], set: values });
  await notify(target.id, viewer.id, "badge");
  refresh();
  return { ok: Date.now() };
}

export async function takeBadge(memberId: number, badge: string) {
  const viewer = await admin();
  if (findTeamBadge(z.string().parse(badge)) && !viewer.isOwner) throw new Error("Only the owner takes these back.");
  await db.delete(badges).where(and(eq(badges.memberId, id.parse(memberId)), eq(badges.badge, z.string().parse(badge))));
  refresh();
}

// ── Day counters ────────────────────────────────────────

const journeySchema = z.object({
  title: z.string().min(1, "Say what you are doing.").max(LIMITS.journey, `Keep it under ${LIMITS.journey} characters.`),
  startedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the first day.")
    .refine((d) => !Number.isNaN(Date.parse(d)) && d >= "1950-01-01", "Choose a real date."),
  goalDays: z
    .string()
    .regex(/^\d{1,4}$/, "Enter the days as a number, like 100.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= LIMITS.journeyDays, `Choose between 1 and ${LIMITS.journeyDays} days.`)
    .or(z.literal("").transform(() => null)),
});

export async function startJourney(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await member();
  const parsed = journeySchema.safeParse({
    title: field(form, "title").replace(/\s+/g, " "),
    startedOn: field(form, "startedOn"),
    goalDays: field(form, "goalDays"),
  });
  if (!parsed.success) return firstError(parsed.error);
  if (parsed.data.startedOn > today()) return { error: "The first day cannot be in the future." };
  const running = await db.select({ n: count() }).from(journeys).where(eq(journeys.memberId, viewer.id)).get();
  if ((running?.n ?? 0) >= LIMITS.journeys) return { error: `${LIMITS.journeys} at a time is enough. Remove one first.` };
  await db.insert(journeys).values({ ...parsed.data, memberId: viewer.id });
  refresh();
  return { ok: Date.now() };
}

export async function removeJourney(journeyId: number) {
  const viewer = await member();
  await db.delete(journeys).where(and(eq(journeys.id, id.parse(journeyId)), eq(journeys.memberId, viewer.id)));
  refresh();
}

// ── Events ──────────────────────────────────────────────

const eventSchema = z.object({
  title: z.string().min(1, "Give it a title.").max(LIMITS.eventTitle, "That title is too long."),
  details: z.string().max(LIMITS.eventDetails, `Keep the details under ${LIMITS.eventDetails} characters.`),
  startsAt: z.coerce.number({ message: "Choose a time." }).int().refine((t) => t > Date.now(), "Choose a time in the future."),
});

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await admin();
  const parsed = eventSchema.safeParse({
    title: field(form, "title"),
    details: field(form, "details"),
    startsAt: field(form, "startsAt") || Number.NaN,
  });
  if (!parsed.success) return firstError(parsed.error);
  await db.insert(events).values({ ...parsed.data, createdBy: viewer.id });
  refresh();
  return { ok: Date.now() };
}

export async function removeEvent(eventId: number) {
  await admin();
  await db.delete(events).where(eq(events.id, id.parse(eventId)));
  refresh();
}

export async function joinEvent(eventId: number, on: boolean) {
  const viewer = await member();
  const target = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.id, id.parse(eventId)), gt(events.startsAt, Date.now())))
    .get();
  if (!target) return;
  if (on) await db.insert(eventGuests).values({ eventId: target.id, memberId: viewer.id }).onConflictDoNothing();
  else await db.delete(eventGuests).where(and(eq(eventGuests.eventId, target.id), eq(eventGuests.memberId, viewer.id)));
  refresh();
}
