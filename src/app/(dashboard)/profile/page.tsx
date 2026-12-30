import { redirect } from "next/navigation";
import { requireMember } from "@/lib/viewer";

export default async function MyProfilePage() {
  const viewer = await requireMember();
  redirect(`/profile/${viewer.username}`);
}
