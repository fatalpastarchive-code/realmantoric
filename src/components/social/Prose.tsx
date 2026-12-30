import Link from "next/link";

const TOKEN = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])|(?<![\w/])@([a-z0-9_]{3,20})\b/gi;
const FOOTNOTE = /[ \t]*\[\^([^\]\n]{1,400})\]/g;

function linked(text: string, keep = "") {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const at = match.index;
    parts.push(text.slice(last, at));
    const [raw, url, name] = match;
    parts.push(
      url ? (
        <a key={keep + at} href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-signal underline underline-offset-2">
          {url}
        </a>
      ) : (
        <Link key={keep + at} href={`/profile/${name.toLowerCase()}`} className="font-semibold text-signal hover:underline">
          {raw}
        </Link>
      ),
    );
    last = at + raw.length;
  }
  parts.push(text.slice(last));
  return parts;
}

/**
 * Plain text with links and @names made clickable. Nothing is embedded or previewed.
 * A footnote is written where it belongs, like this[^the note], and is listed under the text.
 */
export function Prose({ text, className }: { text: string; className?: string }) {
  const notes: string[] = [];
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(FOOTNOTE)) {
    parts.push(...linked(text.slice(last, match.index), `${last}-`));
    notes.push(match[1].trim());
    parts.push(
      <sup key={`note-${match.index}`} className="ml-0.5 text-[0.7em] font-bold leading-none text-signal">
        {notes.length}
      </sup>,
    );
    last = match.index + match[0].length;
  }
  parts.push(...linked(text.slice(last), `${last}-`));

  return (
    <div className={className}>
      <div className="prose-text">{parts}</div>
      {notes.length > 0 && (
        <ol aria-label="Footnotes" className="mt-3 list-decimal space-y-1 border-t border-border pl-5 pt-3 text-sm leading-relaxed text-foreground/70 marker:font-bold marker:text-signal">
          {notes.map((n, i) => (
            <li key={i} className="[overflow-wrap:anywhere]">
              {linked(n)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
