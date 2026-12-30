import type { Metadata } from "next";
import { Medal } from "@/components/badges/Badge";
import Link from "next/link";
import { BADGES, CROWN, findRank, RANKS, TEAM } from "@/lib/badges";
import { teamHolders } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Badges | Mantoric" };

export default async function BadgesPage() {
  await requireMember();
  const holders = await teamHolders();
  return (
    <div className="mx-auto max-w-[760px] space-y-10">
      <header>
        <h1 className="heading-lg">Badges</h1>
        <p className="mt-1 max-w-[60ch] leading-relaxed text-foreground/70">
          Given by the club to men who earned them. They cannot be bought, asked for or counted up to.
        </p>
      </header>
      <section>
        <h2 className="text-lg font-black tracking-tight">The symbol says what for</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {BADGES.map((b) => (
            <li key={b.id} className="flex items-center gap-4">
              <Medal badge={b.id} rank={3} className="h-16 w-16 shrink-0" />
              <span>
                <span className="block font-black tracking-tight">{b.name}</span>
                <span className="block text-sm leading-relaxed text-foreground/70">{b.about}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-black tracking-tight">The colour says how much</h2>
        <ol className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {RANKS.map((r) => (
            <li key={r.rank} className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card py-6">
              <Medal badge="fire" rank={r.rank} className="h-20 w-20" />
              <span className="font-bold" style={{ color: r.colour }}>
                {r.name}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="team" className="border-t border-border pt-10">
        <h2 id="team" className="heading-lg">
          The people who run the house
        </h2>
        <p className="mt-2 max-w-[62ch] leading-relaxed text-foreground/80">
          These are jobs, not prizes. They come in colours no other badge can have, only the owner gives them, and they are handed
          back when the job ends. If a man says he speaks for the club, look for one of these next to his name.
        </p>
        <div className="mt-6 flex flex-col items-center gap-6 rounded-xl border border-[#8b2fd6]/50 bg-[#8b2fd6]/10 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
          <Medal badge={CROWN.id} rank={CROWN.rank} className="h-32 w-32 shrink-0" />
          <div>
            <h3 className="text-2xl font-black tracking-tight">{CROWN.name}</h3>
            <p className="mt-1 leading-relaxed text-foreground/80">{CROWN.about}</p>
            <Rank rank={CROWN.rank} names={holders.filter((h) => h.badge === CROWN.id).map((h) => h.username)} />
          </div>
        </div>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {TEAM.map((b) => (
            <li key={b.id} className="flex items-center gap-5 rounded-xl border border-border bg-card p-5">
              <Medal badge={b.id} rank={b.rank} className="h-20 w-20 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-black tracking-tight">{b.name}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-foreground/80">{b.about}</p>
                <Rank rank={b.rank} names={holders.filter((h) => h.badge === b.id).map((h) => h.username)} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Rank({ rank, names }: { rank: number; names: string[] }) {
  const level = findRank(rank);
  return (
    <p className="mt-2 text-sm">
      <span className="font-bold" style={{ color: level?.colour }}>
        {level?.name}
      </span>
      <span className="text-foreground/60">
        {names.length === 0 ? ", nobody yet" : ", held by "}
        {names.map((n, i) => (
          <span key={n}>
            {i > 0 && ", "}
            <Link href={`/profile/${n}`} className="font-semibold text-foreground hover:underline">
              {n}
            </Link>
          </span>
        ))}
      </span>
    </p>
  );
}
