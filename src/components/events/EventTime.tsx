"use client";

import { useSyncExternalStore } from "react";

const format = (at: number, timeZone?: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(at);

const never = () => () => {};

/** A time in the reader's own time zone. Until the page has woken up it shows Istanbul time, and says so. */
export function EventTime({ at }: { at: number }) {
  const text = useSyncExternalStore(
    never,
    () => format(at),
    () => `${format(at, "Europe/Istanbul")} (Istanbul)`,
  );
  return <time dateTime={new Date(at).toISOString()}>{text}</time>;
}
