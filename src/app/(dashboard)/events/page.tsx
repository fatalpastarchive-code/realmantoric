import type { Metadata } from "next";
import { EventForm } from "@/components/events/EventForm";
import { EventTime } from "@/components/events/EventTime";
import { JoinButton } from "@/components/events/JoinButton";
import { AdminButton } from "@/components/social/AdminButton";
import { Hundred } from "@/components/social/Hundred";
import { Prose } from "@/components/social/Prose";
import { HUNDRED } from "@/lib/hundred";
import { listEvents, menLetIn } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export const metadata: Metadata = { title: "Events | Mantoric" };

export default async function EventsPage() {
  const viewer = await requireMember();
  const men = await menLetIn();

  if (men < HUNDRED) {
    return (
      <div className="mx-auto max-w-[680px] space-y-8">
        <header>
          <p className="font-bold text-signal">Opens at a hundred</p>
          <h1 className="heading-xl mt-2 text-balance">Same film, same hour, a hundred living rooms</h1>
          <p className="mt-5 text-lg leading-relaxed text-foreground/80">
            Once there are enough of us, we will vote on a film or a book, press play together, and talk about it afterwards. An
            evening like that needs a full room.
          </p>
        </header>
        <section className="elite-card sm:!p-8">
          <Hundred men={men} goal={HUNDRED} />
          <p className="mt-5 leading-relaxed text-foreground/80">This page opens by itself when the hundredth man walks in.</p>
        </section>
      </div>
    );
  }

  const { coming, past } = await listEvents(viewer.id);
  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <header>
        <h1 className="heading-lg">Events</h1>
        <p className="mt-1 text-foreground/70">Times are shown in your own time zone.</p>
      </header>
      {coming.length === 0 && <p className="elite-card text-foreground/70">Nothing planned yet. The next evening will be announced here.</p>}
      <ul className="space-y-4">
        {coming.map((e) => (
          <li key={e.id} className="elite-card">
            <p className="text-sm font-bold text-signal">
              <EventTime at={e.startsAt} />
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight [overflow-wrap:anywhere]">{e.title}</h2>
            {e.details && <Prose text={e.details} className="mt-3 text-foreground/90" />}
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <JoinButton eventId={e.id} going={e.mine} />
              <span className="text-sm text-foreground/70">{e.going === 1 ? "1 man is in" : `${e.going} men are in`}</span>
              {viewer.isAdmin && (
                <span className="ml-auto">
                  <AdminButton action="event" id={e.id} value={false} tone="danger" confirm="Press again to delete">
                    Delete
                  </AdminButton>
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {past.length > 0 && (
        <section>
          <h2 className="text-lg font-black tracking-tight">Lately</h2>
          <ul className="mt-2 divide-y divide-border">
            {past.map((e) => (
              <li key={e.id} className="py-3">
                <span className="font-bold">{e.title}</span>
                <span className="text-foreground/60">
                  , <EventTime at={e.startsAt} />, {e.going === 1 ? "1 man" : `${e.going} men`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {viewer.isAdmin && (
        <section className="border-t border-border pt-5">
          <h2 className="mb-3 text-lg font-black tracking-tight">Admin: plan an event</h2>
          <EventForm />
        </section>
      )}
    </div>
  );
}
