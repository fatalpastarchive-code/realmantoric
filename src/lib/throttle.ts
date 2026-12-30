import "server-only";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { hits } from "@/db/schema";

const LIMITS = {
  /** Anything that changes something. A fast reader giving respect does not come near this. */
  write: { max: 60, window: 60_000 },
  /** Title searches, because each one also costs another service. */
  search: { max: 15, window: 60_000 },
} as const;

/** Counts one more, and says whether he has gone too far. Kept in the database, so it holds across every server. */
export async function tooMuch(memberId: number, kind: keyof typeof LIMITS) {
  const { max, window } = LIMITS[kind];
  const now = Date.now();
  const since = now - (now % window);
  try {
    const row = await db
      .insert(hits)
      .values({ memberId, kind, since, n: 1 })
      .onConflictDoUpdate({ target: [hits.memberId, hits.kind, hits.since], set: { n: sql`${hits.n} + 1` } })
      .returning({ n: hits.n })
      .get();
    if (Math.random() < 0.01) await db.delete(hits).where(lt(hits.since, now - 3_600_000));
    return row.n > max;
  } catch (error) {
    // Counting is a safety net. When it breaks, usually because db:migrate was not run, members can still write.
    console.error("The rate limit is not working. Did you run npm run db:migrate?", error);
    return false;
  }
}
