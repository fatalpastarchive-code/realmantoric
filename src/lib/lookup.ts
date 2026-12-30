import "server-only";
import type { WorkKind } from "@/db/schema";

/**
 * Finds books, films and the rest in Wikidata, whose data is free for any use (CC0) and needs no key.
 * It asks two small questions per search and keeps the answers for a month. If Wikidata is slow or says no,
 * every function returns nothing and the member types the title in himself.
 */
const API = process.env.WIKIDATA_API || "https://www.wikidata.org/w/api.php";
const HEADERS = {
  // Wikimedia asks every client to say who it is and where to complain.
  "User-Agent": "MantoricBot/1.0 (https://github.com/fatalpastarchive-code/realmantoric)",
};

/** `types` are Wikidata classes, `makers` and `dates` are properties in order of preference. */
const SOURCES: Record<WorkKind, { types: string[]; makers: string[]; dates: string[] }> = {
  film: { types: ["Q11424", "Q24869", "Q202866", "Q29168811", "Q506240"], makers: ["P57"], dates: ["P577"] },
  series: { types: ["Q5398426", "Q1259759", "Q581714", "Q63952888"], makers: ["P170", "P57"], dates: ["P580", "P577"] },
  book: {
    types: ["Q7725634", "Q8261", "Q571", "Q47461344", "Q149537", "Q112983", "Q277759", "Q1667921"],
    makers: ["P50"],
    dates: ["P577"],
  },
  story: { types: ["Q49084", "Q149537", "Q7725634"], makers: ["P50"], dates: ["P577"] },
  game: { types: ["Q7889"], makers: ["P178"], dates: ["P577"] },
  album: { types: ["Q482994", "Q208569", "Q222910", "Q169930"], makers: ["P175"], dates: ["P577"] },
  podcast: { types: ["Q24634210"], makers: ["P371", "P170"], dates: ["P580", "P577"] },
};

type Claim = { rank?: string; mainsnak?: { datavalue?: { value?: unknown } } };
type Entity = {
  missing?: boolean;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  sitelinks?: Record<string, unknown>;
  claims?: Record<string, Claim[]>;
};

async function ask<T>(params: Record<string, string>): Promise<T | null> {
  try {
    const url = `${API}?${new URLSearchParams({ ...params, format: "json", formatversion: "2" })}`;
    const res = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.error ? null : data;
  } catch {
    return null;
  }
}

function entities(ids: string[], props: string) {
  return ask<{ entities: Record<string, Entity> }>({
    action: "wbgetentities",
    ids: ids.join("|"),
    props,
    // Some titles have no English label, only one marked as good for every language.
    languages: "en",
    languagefallback: "1",
  });
}

const plain = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/^(the|a|an) /, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export type Found = { id: string; title: string; about: string };

/** Up to eight matches, or null when Wikidata could not be reached. */
export async function lookUp(kind: WorkKind, text: string): Promise<Found[] | null> {
  // Letters, numbers and spaces only: anything else could be read as a search command.
  const words = text.replace(/[^\p{L}\p{M}\p{N}']+/gu, " ").trim();
  if (!words) return [];
  const hits = await ask<{ query?: { search: { title: string }[] } }>({
    action: "query",
    list: "search",
    srsearch: `${words} haswbstatement:${SOURCES[kind].types.map((t) => `P31=${t}`).join("|")}`,
    srlimit: "50",
    srprop: "",
  });
  if (!hits?.query) return null;
  const ids = hits.query.search.map((s) => s.title).filter((t) => /^Q\d+$/.test(t));
  if (ids.length === 0) return [];

  const details = await entities(ids, "labels|descriptions|sitelinks");
  if (!details) return null;
  return (
    ids
      .map((id) => {
        const e = details.entities[id];
        return {
          id,
          title: e?.labels?.en?.value ?? "",
          about: e?.descriptions?.en?.value ?? "",
          // How many Wikipedias write about it: a fair guess at which "Heat" he means.
          known: Object.keys(e?.sitelinks ?? {}).length,
        };
      })
      .filter((f) => f.title)
      .sort((a, b) => Number(plain(b.title) === plain(words)) - Number(plain(a.title) === plain(words)) || b.known - a.known)
      .slice(0, 8)
      .map(({ id, title, about }) => ({ id, title, about }))
  );
}

/** Values of the first property that has any, preferred ones first. */
function values(entity: Entity, properties: string[]) {
  for (const p of properties) {
    const claims = (entity.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated");
    const best = claims.some((c) => c.rank === "preferred") ? claims.filter((c) => c.rank === "preferred") : claims;
    const found = best.map((c) => c.mainsnak?.datavalue?.value).filter((v) => v !== undefined);
    if (found.length > 0) return found;
  }
  return [];
}

export async function fetchWork(kind: WorkKind, id: string) {
  const source = SOURCES[kind];
  const answer = await entities([id], "labels|claims");
  const entity = answer?.entities[id];
  const title = entity?.labels?.en?.value;
  if (!entity || !title) return null;
  // The id comes from the browser, so make sure it is the kind of thing it claims to be.
  const types = (entity.claims?.P31 ?? []).map((c) => (c.mainsnak?.datavalue?.value as { id?: string })?.id);
  if (!types.some((t) => t && source.types.includes(t))) return null;

  const years = values(entity, source.dates)
    .map((v) => Number(/^\+(\d{4})/.exec((v as { time?: string }).time ?? "")?.[1]))
    .filter((y) => y > 0);
  const makerIds = values(entity, source.makers)
    .map((v) => (v as { id?: string }).id)
    .filter((v): v is string => !!v)
    .slice(0, 3);
  const makers = makerIds.length > 0 ? await entities(makerIds, "labels") : null;
  const imdb = values(entity, ["P345"])[0];

  return {
    title,
    creator: makerIds.map((m) => makers?.entities[m]?.labels?.en?.value).filter(Boolean).join(", "),
    year: years.length > 0 ? Math.min(...years) : null,
    imdb: typeof imdb === "string" && /^tt\d+$/.test(imdb) ? imdb : "",
  };
}
