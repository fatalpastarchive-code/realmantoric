import Link from "next/link";

const TOKEN = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])|(?<![\w/])@([a-z0-9_]{3,20})\b/gi;

/** Plain text with links and @names made clickable. Nothing is embedded or previewed. */
export function Prose({ text, className }: { text: string; className?: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const at = match.index;
    parts.push(text.slice(last, at));
    const [raw, url, name] = match;
    parts.push(
      url ? (
        <a key={at} href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-signal underline underline-offset-2">
          {url}
        </a>
      ) : (
        <Link key={at} href={`/profile/${name.toLowerCase()}`} className="font-semibold text-signal hover:underline">
          {raw}
        </Link>
      ),
    );
    last = at + raw.length;
  }
  parts.push(text.slice(last));
  return <div className={`prose-text ${className ?? ""}`}>{parts}</div>;
}
