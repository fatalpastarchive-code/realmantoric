"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Crosshair,
  Users,
  Cpu,
  Search,
  Bell,
  Menu,
  X,
  Map,
  Database,
  Archive,
  ChevronRight,
  Palette,
  Flame,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { Logo } from "@/components/layout/Logo";

const NAV_ITEMS = [
  { label: "The Sanctum", href: "/social/feed", icon: Users },
  { label: "Command Center", href: "/work", icon: Cpu },
  { label: "Pathways", href: "/work/pathways", icon: Map },
  { label: "Knowledge Base", href: "/work/knowledge-base", icon: Database },
  { label: "The Vault", href: "/work/vault", icon: Archive },
];

const THEMES = ["default", "cyan", "amber", "void"];
const THEME_LABELS: Record<string, string> = {
  default: "Onyx",
  cyan: "Cyan",
  amber: "Amber",
  void: "Void",
};

export function Topbar() {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const cycleTheme = () => {
    const current = document.documentElement.getAttribute("data-theme") || "default";
    const currentIndex = THEMES.indexOf(current);
    const nextTheme = THEMES[(currentIndex + 1) % THEMES.length];
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("mantoric-theme", nextTheme);
    window.dispatchEvent(new Event("theme-changed"));
  };

  return (
    <>
      {/* ── Desktop Header ── */}
      <header className="hidden md:block sticky top-0 z-50 w-full border-b border-border glass">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* Brand */}
          <Link href="/work" className="flex items-center z-50 shrink-0">
            <Logo />
          </Link>

          {/* Desktop Nav — centered */}
          <nav className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center gap-0.5 rounded-lg bg-secondary/40 p-1 border border-border/60">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === "/work"
                ? pathname === "/work"
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-bold tracking-wide transition-colors duration-150",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden lg:block">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/40 border border-border/60 focus-within:border-primary/30 transition-colors">
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent outline-none text-xs text-foreground placeholder:text-muted-foreground w-20 focus:w-28 transition-all"
              />
            </div>

            {/* Theme Switcher */}
            <Button
              variant="ghost"
              size="icon"
              onClick={cycleTheme}
              title="Cycle theme"
              className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
            >
              <Palette className="h-3.5 w-3.5" />
            </Button>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 relative"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-neon-cyan animate-pulse-neon" />
            </Button>

            <div className="h-5 w-px bg-border mx-1" />

            {/* Profile */}
            <div className="hidden md:block">
              <ProfileDropdown />
            </div>

            {/* Hamburger */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="md:hidden h-9 w-9 rounded-lg text-muted-foreground"
            >
              {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* ── Mobile Full-screen Menu ── */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 glass md:hidden flex flex-col p-6 pt-24 space-y-8 overflow-y-auto animate-fade-in">
          <div className="space-y-2">
            <span className="label-sm px-2 block">Navigation</span>
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === "/work"
                ? pathname === "/work"
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-colors",
                    isActive
                      ? "bg-primary/10 border-primary/20 text-primary"
                      : "bg-white/[0.02] border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-sm font-bold">{item.label}</span>
                  {isActive && <ChevronRight className="ml-auto h-4 w-4 opacity-60" />}
                </Link>
              );
            })}
          </div>

          <div className="mt-auto flex items-center gap-3 pt-4 border-t border-border">
            <ProfileDropdown />
            <Button variant="ghost" size="sm" onClick={cycleTheme} className="text-xs text-muted-foreground">
              <Palette className="h-3.5 w-3.5 mr-1.5" /> Theme
            </Button>
          </div>
        </div>
      )}

      {/* ── Mobile: visible header (sticky) ── */}
      <header className="md:hidden sticky top-0 z-50 w-full h-14 border-b border-border glass flex items-center justify-between px-4">
        <Link href="/work">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground relative">
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-neon-cyan" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="h-8 w-8 rounded-lg text-muted-foreground"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around h-[60px] glass border-t border-border px-1 safe-area-pb">
        {NAV_ITEMS.slice(0, 4).map((item) => {
          const isActive = item.href === "/work"
            ? pathname === "/work"
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center h-full w-14 gap-0.5 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-lg transition-colors",
                isActive ? "bg-primary/10" : "bg-transparent"
              )}>
                <item.icon className="h-4 w-4" />
              </div>
              {isActive && (
                <span className="text-[8px] font-bold tracking-wide leading-none">
                  {item.label.split(" ")[0]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}