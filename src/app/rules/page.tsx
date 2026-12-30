import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "House rules | Mantoric" };

const RULES = [
  { title: "Write it yourself", text: "No AI-written posts or replies. Clumsy and honest beats polished and empty." },
  { title: "Words only", text: "No pictures, no videos, no memes. You can share a link if you say why it matters." },
  { title: "Talk to the man, not at him", text: "Disagree as hard as you like with what he said. Leave him out of it." },
  { title: "No hate", text: "Not towards members, not towards women, not towards anyone who is not here." },
  { title: "What is said here stays here", text: "No screenshots and no naming members elsewhere." },
  { title: "Nothing for sale", text: "No courses, no coaching, no crypto, no affiliate links." },
  { title: "Leave daily politics outside", text: "History is welcome. This week's party fight is not." },
];

export default function RulesPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-10 sm:py-16">
      <Link href="/">
        <Logo />
      </Link>
      <h1 className="heading-xl mt-12">House rules</h1>
      <dl className="mt-8 divide-y divide-border">
        {RULES.map((r) => (
          <div key={r.title} className="py-5">
            <dt className="text-lg font-black tracking-tight">{r.title}</dt>
            <dd className="mt-1 leading-relaxed text-foreground/80">{r.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 rounded-xl border border-border bg-card p-5 leading-relaxed text-foreground/80">
        This is a club, not a crisis service. If you or someone here is in danger right now, call your local emergency
        number (112 in Türkiye and the EU). If a post worries you, report it as “Someone may be in danger”.
      </p>
    </main>
  );
}
