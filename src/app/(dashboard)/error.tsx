"use client";

/** Shown when an action or a page fails, for example after far too many clicks in a minute. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="heading-lg">That did not go through</h1>
      <p className="mt-2 leading-relaxed text-foreground/70">
        If you were doing a lot at once, wait a minute. Anything you had already posted is safe.
      </p>
      <button type="button" onClick={reset} className="mt-6 h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85 cursor-pointer">
        Try again
      </button>
    </div>
  );
}
