/** How far the club is from its hundredth man. */
export function Hundred({ men, goal }: { men: number; goal: number }) {
  const shown = Math.min(men, goal);
  return (
    <div>
      <p className="flex items-baseline gap-2">
        <span className="text-5xl font-black leading-none tracking-tight tabular-nums text-signal sm:text-6xl">{shown}</span>
        <span className="text-lg text-foreground/70">of {goal} men</span>
      </p>
      <div
        role="progressbar"
        aria-label="Members so far"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={shown}
        className="mt-4 h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div className="h-full rounded-full bg-signal" style={{ width: `${(shown / goal) * 100}%` }} />
      </div>
    </div>
  );
}
