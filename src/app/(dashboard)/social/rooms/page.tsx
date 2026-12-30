import Link from "next/link";
import { ROOMS } from "@/lib/rooms";
import { requireMember } from "@/lib/viewer";

export default async function RoomsPage() {
  await requireMember();
  return (
    <div className="mx-auto max-w-[680px]">
      <h1 className="heading-lg">Rooms</h1>
      <p className="mt-1 text-foreground/70">Pick where you want to sit.</p>
      <ul className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
        {ROOMS.map((r) => (
          <li key={r.id}>
            <Link href={`/social/feed?room=${r.id}`} className="block px-5 py-4 hover:bg-white/[0.03]">
              <span className="block text-lg font-black tracking-tight">{r.name}</span>
              <span className="text-foreground/70">{r.about}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
