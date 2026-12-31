import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { SignOut } from "@/components/layout/SignOut";
import { ApplyForm } from "@/components/social/ApplyForm";
import { getViewer, isApproved } from "@/lib/viewer";

export const metadata: Metadata = { title: "Join" };

const MESSAGE: Record<string, { title: string; text: string }> = {
  pending: {
    title: "You're at the door",
    text: "An admin reads every application himself. Come back to this page to see if you are in.",
  },
  denied: { title: "Not this time", text: "Your application was turned down." },
  banned: { title: "You're out", text: "An admin has closed your membership." },
};

export default async function ApplyPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  if (isApproved(viewer)) redirect("/social/feed");
  const message = MESSAGE[viewer.status];

  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-10 sm:py-16">
      <div className="flex items-center justify-between">
        <Logo />
        <SignOut />
      </div>
      <h1 className="heading-xl mt-12">{message?.title ?? "Join the club"}</h1>
      <p className="mt-3 text-lg text-foreground/70">
        {message?.text ?? "Mantoric is small on purpose. Tell us who you are and an admin will read it."}
      </p>
      {!message && (
        <div className="mt-10">
          <ApplyForm />
        </div>
      )}
    </main>
  );
}
