"use client";

import React, { useState } from "react";
import { DashboardSidebar } from "@/components/layout/DashboardSidebar";
import {
  Users,
  Award,
  BookOpen,
  MessageSquare,
  Shield,
  TrendingUp,
  Activity,
  Flame,
  ChevronRight,
  Database
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ─── Types ───────────────────────────────────────────────────────────────────

type PostType = "system_milestone" | "elite_discourse";

interface FeedItem {
  id: string;
  type: PostType;
  user: {
    name: string;
    prestigeTitle: string;
    streak: number;
    avatar?: string;
  };
  content: string;
  timestamp: string;
  // For milestones
  milestoneType?: "streak" | "title" | "pathway";
  // For discourse
  articleTitle?: string;
  articleId?: string;
  upvotes?: number;
  comments?: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_FEED: FeedItem[] = [
  {
    id: "f1",
    type: "system_milestone",
    user: { name: "Valkyrie", prestigeTitle: "Strategos", streak: 142 },
    milestoneType: "streak",
    content: "Valkyrie has achieved a 140-day deep work streak. Systems nominal.",
    timestamp: "12m ago",
  },
  {
    id: "f2",
    type: "elite_discourse",
    user: { name: "Aurelian", prestigeTitle: "Architect", streak: 89 },
    content: "A breakdown of risk management protocols applied to algorithmic trading systems. The core thesis revolves around limiting downside while maintaining exposure to asymmetric upside.",
    articleTitle: "Stoicism in High-Volatility Environments",
    articleId: "pub2",
    upvotes: 42,
    comments: 12,
    timestamp: "1h ago",
  },
  {
    id: "f3",
    type: "system_milestone",
    user: { name: "Cipher", prestigeTitle: "Initiate", streak: 7 },
    milestoneType: "pathway",
    content: "Cipher has completed Pathway: Aerospace Engineering Step 1.",
    timestamp: "3h ago",
  },
  {
    id: "f4",
    type: "elite_discourse",
    user: { name: "Strategos", prestigeTitle: "Master", streak: 450 },
    content: "We've observed a recurring pattern in successful B2B growth models. It's not about volume, it's about targeting leverage points within the client's organizational chart.",
    articleTitle: "Asymmetric Warfare in Tech Startups",
    articleId: "pub3",
    upvotes: 128,
    comments: 34,
    timestamp: "5h ago",
  },
  {
    id: "f5",
    type: "system_milestone",
    user: { name: "Nova", prestigeTitle: "Analyst", streak: 30 },
    milestoneType: "title",
    content: "Nova has unlocked the prestige title: Analyst. Forge score threshold reached.",
    timestamp: "8h ago",
  },
];

// ─── Subcomponents ───────────────────────────────────────────────────────────

function UserBadge({ user }: { user: FeedItem["user"] }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-bold text-foreground hover:text-primary transition-colors cursor-pointer">
        {user.name}
      </span>
      <div className="flex items-center gap-1">
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-secondary text-[8px] font-black uppercase tracking-widest text-muted-foreground border border-border">
          {user.prestigeTitle}
        </span>
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-primary/10 text-[8px] font-black uppercase tracking-widest text-primary border border-primary/20" title="Current Streak">
          <Flame className="h-2 w-2" />
          {user.streak}
        </span>
      </div>
    </div>
  );
}

function MilestonePost({ item }: { item: FeedItem }) {
  const Icon = item.milestoneType === "streak" ? Flame : item.milestoneType === "title" ? Shield : Award;
  const colorClass = item.milestoneType === "streak" ? "text-neon-amber" : item.milestoneType === "title" ? "text-primary" : "text-neon-cyan";
  const bgClass = item.milestoneType === "streak" ? "bg-neon-amber/10 border-neon-amber/20" : item.milestoneType === "title" ? "bg-primary/10 border-primary/20" : "bg-neon-cyan/10 border-neon-cyan/20";

  return (
    <div className="elite-card py-4 flex items-start gap-4 hover:bg-white/[0.01] transition-colors">
      <div className={cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0 border", bgClass, colorClass)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between">
          <UserBadge user={item.user} />
          <span className="text-[10px] font-medium text-muted-foreground">{item.timestamp}</span>
        </div>
        <p className="text-xs text-muted-foreground terminal leading-relaxed">
          &gt; SYSTEM: {item.content}
        </p>
      </div>
    </div>
  );
}

function DiscoursePost({ item }: { item: FeedItem }) {
  return (
    <div className="elite-card space-y-4 hover:bg-white/[0.01] transition-colors group border-l-2 hover:border-l-primary border-l-transparent">
      <div className="flex items-center justify-between">
        <UserBadge user={item.user} />
        <span className="text-[10px] font-medium text-muted-foreground">{item.timestamp}</span>
      </div>
      
      <div className="space-y-3 pl-1">
        {item.articleTitle && (
          <Link href={`/work/knowledge-base`} className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground hover:text-primary transition-colors group/link">
            <BookOpen className="h-3.5 w-3.5 text-muted-foreground group-hover/link:text-primary transition-colors" />
            {item.articleTitle}
            <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover/link:opacity-100 group-hover/link:translate-x-0.5 transition-all" />
          </Link>
        )}
        
        <p className="text-xs text-muted-foreground leading-relaxed">
          {item.content}
        </p>
      </div>

      <div className="flex items-center gap-4 pt-3 border-t border-border">
        <button className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground hover:text-primary transition-colors">
          <TrendingUp className="h-3.5 w-3.5" />
          {item.upvotes}
        </button>
        <button className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors">
          <MessageSquare className="h-3.5 w-3.5" />
          {item.comments}
        </button>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function SanctumFeedPage() {
  const [filter, setFilter] = useState<"all" | "discourse" | "milestones">("all");

  const filteredFeed = MOCK_FEED.filter(item => {
    if (filter === "all") return true;
    if (filter === "discourse") return item.type === "elite_discourse";
    if (filter === "milestones") return item.type === "system_milestone";
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-[1200px] w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-[4.5rem] self-start space-y-6">
            <div className="space-y-1">
              <h2 className="text-lg font-black tracking-tight">The Sanctum</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The collective intelligence network. Strictly curated. High signal, low noise.
              </p>
            </div>

            <div className="space-y-1">
              <p className="label-sm px-3 pb-2">Network Filters</p>
              <nav className="space-y-0.5">
                {[
                  { id: "all", label: "Global Feed", icon: Activity },
                  { id: "discourse", label: "Elite Discourse", icon: BookOpen },
                  { id: "milestones", label: "System Milestones", icon: Award },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id as any)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 text-sm font-semibold cursor-pointer",
                      filter === f.id
                        ? "bg-primary/10 text-primary border border-primary/15"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04] border border-transparent"
                    )}
                  >
                    <f.icon className={cn("h-4 w-4", filter === f.id ? "text-primary" : "text-muted-foreground")} />
                    {f.label}
                  </button>
                ))}
              </nav>
            </div>
            
            <div className="panel bg-background/50 space-y-2 mt-8">
              <div className="flex items-center gap-2 text-neon-cyan">
                <Database className="h-4 w-4" />
                <h3 className="text-xs font-bold">Network Status</h3>
              </div>
              <p className="text-[10px] text-muted-foreground terminal leading-relaxed">
                &gt; ACTIVE NODES: 1,428<br/>
                &gt; AVG STREAK: 12.4 days<br/>
                &gt; NEW INTEL: 24 (24h)
              </p>
            </div>
          </aside>

          {/* Main Feed */}
          <main className="lg:col-span-9 space-y-4 pb-20">
            {/* Mobile Header */}
            <div className="lg:hidden mb-6 space-y-4">
               <div className="space-y-1">
                <h1 className="text-2xl font-black tracking-tight">The Sanctum</h1>
                <p className="text-xs text-muted-foreground">The collective intelligence network.</p>
              </div>
              <div className="flex gap-2">
                {(["all", "discourse", "milestones"] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors",
                      filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {f === "discourse" ? "Discourse" : f}
                  </button>
                ))}
              </div>
            </div>

            {/* Feed Stream */}
            <div className="space-y-4">
              {filteredFeed.map(item => (
                item.type === "system_milestone" ? (
                  <MilestonePost key={item.id} item={item} />
                ) : (
                  <DiscoursePost key={item.id} item={item} />
                )
              ))}
              
              <div className="py-8 text-center border-t border-border mt-8">
                <p className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase terminal">
                  End of Transmission
                </p>
              </div>
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}