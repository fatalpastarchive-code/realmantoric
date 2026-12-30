import type { Metadata } from "next";
import { Hundred } from "@/components/social/Hundred";
import { HUNDRED } from "@/lib/hundred";
import { menLetIn } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "The magazine | Mantoric" };

const INSIDE = [
  { title: "The best of the month", text: "The posts and reviews members respected most, used with their permission." },
  { title: "One long read", text: "History, craft, money or the mind. Something you can use, written by one of us." },
  { title: "The men who carried it", text: "Who gave the most, and which hosts made newcomers feel at home." },
  { title: "The books are open", text: "What the club earned, what it spent, and on what. Every issue." },
];

export default async function MagazinePage() {
  await requireMember();
  const men = await menLetIn();
  const ready = men >= HUNDRED;

  return (
    <article className="mx-auto max-w-[680px] space-y-10">
      <header>
        <p className="font-bold text-signal">{ready ? "The first issue is being made" : "Coming soon"}</p>
        <h1 className="heading-xl mt-2 text-balance">A magazine written by the men in this room</h1>
        <p className="mt-5 text-lg leading-relaxed text-foreground/80">
          Once a month, the best of the club in one place. A cover worth arguing about, a few pages worth keeping, and an end you
          actually reach. Read it here or take the PDF with you.
        </p>
      </header>

      <section className="elite-card sm:!p-8">
        <Hundred men={men} goal={HUNDRED} />
        <p className="mt-5 leading-relaxed text-foreground/80">
          {ready
            ? "We are a hundred. Thank you for being one of them. Write something this month that deserves a page."
            : "The first issue comes out when a hundred of us are here. A magazine needs voices, and we would rather wait for them than fill the pages ourselves. What you write until then is what we will choose from."}
        </p>
      </section>

      <section>
        <h2 className="heading-lg">What will be in it</h2>
        <dl className="mt-3 divide-y divide-border">
          {INSIDE.map((i) => (
            <div key={i.title} className="py-4">
              <dt className="text-lg font-black tracking-tight">{i.title}</dt>
              <dd className="mt-1 leading-relaxed text-foreground/80">{i.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 leading-relaxed text-foreground/70">And once a year, a thicker one with the best of all twelve.</p>
      </section>
    </article>
  );
}
