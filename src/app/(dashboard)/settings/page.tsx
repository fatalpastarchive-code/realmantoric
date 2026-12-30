import Link from "next/link";
import { ProfileForm } from "@/components/social/ProfileForm";
import { ToggleButton } from "@/components/social/ToggleButton";
import { listMuted } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export default async function SettingsPage() {
  const viewer = await requireMember();
  const muted = await listMuted(viewer.id);

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <h1 className="heading-lg">Settings</h1>
      <section className="elite-card">
        <ProfileForm bio={viewer.bio} city={viewer.city} askMe={viewer.askMe} />
      </section>
      <section className="elite-card">
        <h2 className="text-sm font-bold">Muted members</h2>
        {muted.length === 0 ? (
          <p className="mt-2 text-foreground/70">
            Nobody. When you mute someone, his posts and replies disappear for you. He is not told.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {muted.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 py-3">
                <Link href={`/profile/${m.username}`} className="font-semibold hover:underline">
                  {m.username}
                </Link>
                <ToggleButton kind="mute" memberId={m.id} active />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
