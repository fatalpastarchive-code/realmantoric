"use client";

import React, { useState, useEffect } from "react";
import { WorkSidebar } from "@/components/layout/WorkSidebar";
import {
  Cpu,
  Target,
  TrendingUp,
  Flame,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  AlertCircle,
  Bot,
  Map,
  Archive,
  Database,
  ArrowRight,
  Activity,
  Zap,
  Calendar,
  Clock,
  BarChart3,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ─── Static mock data (replace with DB calls) ───────────────────────────────
const DAILY_DIRECTIVE = {
  date: new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
  order: "Your primary target is slipping. Realign focus to 'Deploy Alpha' within the next 4 hours. Eliminate low-signal activity.",
  status: "OPERATIONAL",
};

const WEEKLY_DATA = [
  { day: "Mon", habits: 5, completed: 4 },
  { day: "Tue", habits: 5, completed: 5 },
  { day: "Wed", habits: 5, completed: 3 },
  { day: "Thu", habits: 5, completed: 5 },
  { day: "Fri", habits: 5, completed: 4 },
  { day: "Sat", habits: 5, completed: 2 },
  { day: "Sun", habits: 5, completed: 0 },
];

const MOCK_METRICS = {
  streak: 14,
  forgeScore: 2840,
  habitCompliance: 78,
  pathwayProgress: 3,
  pathwayTotal: 8,
  prestigeTitle: "Strategist",
};

type Priority = "high" | "medium" | "low";

interface TargetItem {
  id: string;
  title: string;
  priority: Priority;
  status: "active" | "achieved";
  deadline?: string;
}

const MOCK_TARGETS: TargetItem[] = [
  { id: "t1", title: "Deploy Alpha — Production Release", priority: "high", status: "active", deadline: "Jun 20" },
  { id: "t2", title: "Complete Pathway Step 3: Orbital Mechanics", priority: "high", status: "active", deadline: "Jun 25" },
  { id: "t3", title: "Finish 'The Art of War' synthesis note", priority: "medium", status: "active", deadline: "Jun 30" },
  { id: "t4", title: "Set up weekly review protocol", priority: "low", status: "active" },
];

const MOCK_HABITS = [
  { id: "h1", name: "Morning Cold Protocol", completed: true },
  { id: "h2", name: "2h Deep Work Block", completed: true },
  { id: "h3", name: "Physical Training", completed: false },
  { id: "h4", name: "Reading — 30min", completed: true },
  { id: "h5", name: "No Social Media Before 12pm", completed: false },
];

// ─── Subcomponents ───────────────────────────────────────────────────────────

function DailyDirectiveWidget() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={cn(
        "elite-card col-span-12 relative overflow-hidden transition-all duration-500",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      )}
    >
      {/* Background grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 28px, rgba(255,255,255,0.5) 28px, rgba(255,255,255,0.5) 29px), repeating-linear-gradient(90deg, transparent, transparent 28px, rgba(255,255,255,0.5) 28px, rgba(255,255,255,0.5) 29px)",
        }}
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-3">
            <span className="label-sm">{DAILY_DIRECTIVE.date}</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-neon-cyan/30 bg-neon-cyan/5 text-neon-cyan text-[9px] font-black tracking-widest uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-neon-cyan animate-pulse-neon" />
              {DAILY_DIRECTIVE.status}
            </span>
          </div>
          <p className="text-foreground text-sm font-medium leading-relaxed max-w-2xl terminal">
            <span className="text-muted-foreground mr-2">&gt;</span>
            {DAILY_DIRECTIVE.order}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right space-y-0.5">
            <p className="label-sm">Forge Score</p>
            <p className="text-2xl font-black text-foreground tracking-tight">{MOCK_METRICS.forgeScore.toLocaleString()}</p>
          </div>
          <div className="h-10 w-px bg-border" />
          <div className="text-right space-y-0.5">
            <p className="label-sm">Streak</p>
            <p className="text-2xl font-black text-foreground tracking-tight">{MOCK_METRICS.streak}<span className="text-sm text-muted-foreground ml-0.5">d</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DataEngineWidget() {
  const maxCompleted = Math.max(...WEEKLY_DATA.map(d => d.habits));

  return (
    <div className="elite-card col-span-12 lg:col-span-7 space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="label-sm">Data Engine</p>
          <h3 className="text-base font-bold tracking-tight">Weekly Performance</h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="label-sm">Compliance</p>
            <p className="text-lg font-black">{MOCK_METRICS.habitCompliance}%</p>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="flex items-end justify-between gap-2 h-28">
        {WEEKLY_DATA.map((d, i) => {
          const pct = (d.completed / d.habits) * 100;
          const isToday = i === 5; // Saturday mock
          return (
            <div key={d.day} className="flex flex-col items-center gap-2 flex-1">
              <div className="relative w-full flex items-end" style={{ height: "80px" }}>
                {/* Track */}
                <div className="absolute bottom-0 left-0 right-0 h-full rounded-sm bg-white/[0.04]" />
                {/* Fill */}
                <div
                  className={cn(
                    "relative w-full rounded-sm transition-all duration-700",
                    isToday ? "bg-primary" : pct >= 80 ? "bg-neon-cyan/60" : pct >= 50 ? "bg-white/40" : "bg-white/20"
                  )}
                  style={{ height: `${Math.max(pct, 4)}%` }}
                />
              </div>
              <span className={cn("text-[9px] font-bold", isToday ? "text-primary" : "text-muted-foreground")}>
                {d.day}
              </span>
            </div>
          );
        })}
      </div>

      {/* Metric rows */}
      <div className="grid grid-cols-3 gap-3 pt-2 border-t border-border">
        {[
          { label: "Pathway Progress", value: `${MOCK_METRICS.pathwayProgress}/${MOCK_METRICS.pathwayTotal}`, icon: Map },
          { label: "Prestige Title", value: MOCK_METRICS.prestigeTitle, icon: Shield },
          { label: "Active Targets", value: MOCK_TARGETS.filter(t => t.status === "active").length, icon: Target },
        ].map(m => (
          <div key={m.label} className="panel flex items-center gap-3">
            <m.icon className="h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <p className="label-sm">{m.label}</p>
              <p className="text-sm font-bold text-foreground">{m.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HabitPulseWidget() {
  const [habits, setHabits] = useState(MOCK_HABITS);

  const toggle = (id: string) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, completed: !h.completed } : h));
  };

  const completedCount = habits.filter(h => h.completed).length;

  return (
    <div className="elite-card col-span-12 lg:col-span-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="label-sm">Habit Pulse</p>
          <h3 className="text-base font-bold tracking-tight">Today</h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-lg font-black">{completedCount}<span className="text-muted-foreground text-sm font-normal">/{habits.length}</span></p>
          </div>
          <Link href="/work/habits" className="p-1.5 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
        <div
          className="h-full analytics-bar transition-all duration-500"
          style={{ width: `${(completedCount / habits.length) * 100}%` }}
        />
      </div>

      <div className="space-y-1.5">
        {habits.map(h => (
          <button
            key={h.id}
            onClick={() => toggle(h.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-left transition-all duration-150 cursor-pointer group",
              h.completed
                ? "bg-white/[0.03] border-white/[0.06] text-muted-foreground"
                : "bg-transparent border-transparent hover:bg-white/[0.03] hover:border-border text-foreground"
            )}
          >
            {h.completed
              ? <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
              : <Circle className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
            }
            <span className={cn("text-xs font-semibold", h.completed && "line-through")}>{h.name}</span>
          </button>
        ))}
      </div>

      <Link href="/work/habits" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors pt-1">
        <Plus className="h-3.5 w-3.5" />
        <span>Add habit</span>
      </Link>
    </div>
  );
}

function TargetBoardWidget() {
  const [targets, setTargets] = useState<TargetItem[]>(MOCK_TARGETS);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("medium");
  const [filter, setFilter] = useState<Priority | "all">("all");

  const addTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setTargets(prev => [
      {
        id: `t_${Date.now()}`,
        title: newTitle.trim(),
        priority: newPriority,
        status: "active",
      },
      ...prev,
    ]);
    setNewTitle("");
  };

  const toggleStatus = (id: string) => {
    setTargets(prev =>
      prev.map(t => t.id === id ? { ...t, status: t.status === "active" ? "achieved" : "active" } : t)
    );
  };

  const remove = (id: string) => {
    setTargets(prev => prev.filter(t => t.id !== id));
  };

  const filtered = filter === "all" ? targets : targets.filter(t => t.priority === filter);

  const priorityConfig: Record<Priority, { label: string; className: string }> = {
    high: { label: "HIGH", className: "priority-high" },
    medium: { label: "MED", className: "priority-medium" },
    low: { label: "LOW", className: "priority-low" },
  };

  return (
    <div className="elite-card col-span-12 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="label-sm">Target Board</p>
          <h3 className="text-base font-bold tracking-tight">Priority Matrix</h3>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1">
          {(["all", "high", "medium", "low"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                filter === f
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              )}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Add target form */}
      <form onSubmit={addTarget} className="flex gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="Define your next target..."
          className="flex-1 bg-input border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/40 transition-colors"
        />
        <select
          value={newPriority}
          onChange={e => setNewPriority(e.target.value as Priority)}
          className="bg-input border border-border rounded-lg px-2 text-[10px] font-bold text-foreground outline-none cursor-pointer"
        >
          <option value="high">HIGH</option>
          <option value="medium">MED</option>
          <option value="low">LOW</option>
        </select>
        <button
          type="submit"
          className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {/* Target list */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground text-xs py-8">No targets at this priority level.</p>
        )}
        {filtered.map(t => (
          <div
            key={t.id}
            className={cn(
              "flex items-center gap-3 px-3 py-3 rounded-lg border transition-all duration-150 group",
              t.status === "achieved"
                ? "bg-white/[0.02] border-white/[0.04] opacity-50"
                : "bg-transparent border-border hover:border-white/12"
            )}
          >
            {/* Priority chip */}
            <span className={cn("px-2 py-0.5 rounded text-[9px] font-black border shrink-0", priorityConfig[t.priority].className)}>
              {priorityConfig[t.priority].label}
            </span>

            {/* Title */}
            <span className={cn(
              "flex-1 text-xs font-semibold",
              t.status === "achieved" ? "line-through text-muted-foreground" : "text-foreground"
            )}>
              {t.title}
            </span>

            {/* Deadline */}
            {t.deadline && (
              <span className="text-[10px] text-muted-foreground font-medium shrink-0 hidden sm:block">
                {t.deadline}
              </span>
            )}

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                onClick={() => toggleStatus(t.id)}
                className="p-1.5 rounded hover:bg-white/5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                title={t.status === "active" ? "Mark achieved" : "Reactivate"}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => remove(t.id)}
                className="p-1.5 rounded hover:bg-white/5 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickLinksWidget() {
  const links = [
    { label: "AI Valet", desc: "Get your operational brief", href: "/work/mantoric-ai", icon: Bot, accent: "text-neon-cyan" },
    { label: "Pathways", desc: "Continue your discipline tree", href: "/work/pathways", icon: Map, accent: "text-primary" },
    { label: "The Vault", desc: "Curated deep-learning material", href: "/work/vault", icon: Archive, accent: "text-neon-amber" },
    { label: "Knowledge Base", desc: "Your private second brain", href: "/work/knowledge-base", icon: Database, accent: "text-primary" },
  ];

  return (
    <div className="col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-3">
      {links.map(l => (
        <Link
          key={l.href}
          href={l.href}
          className="panel flex flex-col gap-3 hover:border-white/12 hover:bg-white/[0.03] transition-all duration-150 group"
        >
          <l.icon className={cn("h-5 w-5", l.accent)} />
          <div>
            <p className="text-xs font-bold text-foreground">{l.label}</p>
            <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{l.desc}</p>
          </div>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all mt-auto" />
        </Link>
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function CommandCenterPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-[1600px] w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Sidebar */}
          <aside className="hidden lg:block lg:col-span-2 sticky top-[4.5rem] self-start">
            <WorkSidebar />
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-10 space-y-5 pb-20">

            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Cpu className="h-3.5 w-3.5" />
                  <span className="label-sm" style={{ color: "inherit" }}>Command Center</span>
                </div>
                <h1 className="text-2xl font-black tracking-tight">Good morning.</h1>
              </div>
              <Link
                href="/work/mantoric-ai"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden sm:block">Open AI Valet</span>
              </Link>
            </div>

            {/* Widget Grid */}
            <div className="grid grid-cols-12 gap-4">
              <DailyDirectiveWidget />
              <DataEngineWidget />
              <HabitPulseWidget />
              <TargetBoardWidget />
              <QuickLinksWidget />
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}
