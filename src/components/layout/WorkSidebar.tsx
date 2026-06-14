"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cpu,
  Map,
  Database,
  Archive,
  Bot,
  Flame,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";

const WORK_NAV = [
  { label: "Command Center", href: "/work", icon: Cpu, exact: true },
  { label: "AI Valet", href: "/work/mantoric-ai", icon: Bot },
  { label: "Pathways", href: "/work/pathways", icon: Map },
  { label: "Target Board", href: "/work/targets", icon: Target },
  { label: "Habits", href: "/work/habits", icon: Flame },
  { label: "Knowledge Base", href: "/work/knowledge-base", icon: Database },
  { label: "The Vault", href: "/work/vault", icon: Archive },
];

export function WorkSidebar() {
  const pathname = usePathname();

  return (
    <aside className="space-y-1">
      <p className="label-sm px-3 pb-2">Workspace</p>
      <nav className="space-y-0.5">
        {WORK_NAV.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 group text-sm font-semibold",
                isActive
                  ? "bg-primary/10 text-primary border border-primary/15"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04] border border-transparent"
              )}
            >
              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              <span className="tracking-tight">{item.label}</span>
              {isActive && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}