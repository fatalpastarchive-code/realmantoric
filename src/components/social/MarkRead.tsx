"use client";

import { useEffect, useRef } from "react";
import { markNoticesRead } from "@/actions/club";

export function MarkRead() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    markNoticesRead().catch(() => {});
  }, []);
  return null;
}
