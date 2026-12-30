const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });

export function timeAgo(ms: number) {
  const min = Math.floor((Date.now() - ms) / 60_000);
  if (min < 1) return "now";
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d` : day.format(ms);
}

export function fullDate(ms: number) {
  return day.format(ms);
}

export function hoursSince(ms: number) {
  return (Date.now() - ms) / 3_600_000;
}

const isoDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Istanbul" });

/** Today's date as YYYY-MM-DD, by the club's clock. */
export function today() {
  return isoDay.format(Date.now());
}

/** The first day is day 1. */
export function dayNumber(startedOn: string) {
  return Math.round((Date.parse(today()) - Date.parse(startedOn)) / 86_400_000) + 1;
}
