import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center px-5">
      <Logo className="mb-10" />
      <h1 className="heading-lg">Nothing here</h1>
      <p className="mt-2 text-foreground/70">It was deleted, or the link is wrong.</p>
      <Link href="/social/feed" className="mt-6 font-semibold text-signal hover:underline">
        Back to the feed
      </Link>
    </main>
  );
}
