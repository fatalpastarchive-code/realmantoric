import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members, type Member } from "@/db/schema";

export type Viewer = Member & { isAdmin: boolean; isOwner: boolean };
export type ApprovedViewer = Viewer & { username: string };

/** The first address in ADMIN_EMAILS is the owner. Everyone in the list is an admin. */
function rightsOf(email: string) {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const at = email === "" ? -1 : admins.indexOf(email.toLowerCase());
  return { isAdmin: at >= 0, isOwner: at === 0 };
}

/** The signed-in person, whatever their membership status. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const { userId } = await auth();
  if (!userId) return null;

  const find = () => db.select().from(members).where(eq(members.clerkId, userId)).get();

  let member = await find();
  if (!member) {
    const user = await currentUser();
    const primary = user?.primaryEmailAddress;
    const email = primary?.verification?.status === "verified" ? primary.emailAddress : "";
    await db.insert(members).values({ clerkId: userId, email }).onConflictDoNothing();
    member = await find();
  }
  return member ? { ...member, ...rightsOf(member.email) } : null;
});

export function isApproved(viewer: Viewer | null): viewer is ApprovedViewer {
  return viewer?.status === "approved" && viewer.username !== null;
}

/** For pages: sends anyone who is not an approved member to the door. */
export async function requireMember(): Promise<ApprovedViewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  if (!isApproved(viewer)) redirect("/apply");
  return viewer;
}

export async function requireAdmin(): Promise<ApprovedViewer> {
  const viewer = await requireMember();
  if (!viewer.isAdmin) notFound();
  return viewer;
}
