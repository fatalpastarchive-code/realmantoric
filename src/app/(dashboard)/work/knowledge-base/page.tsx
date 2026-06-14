"use client";

import React, { useState } from "react";
import { WorkSidebar } from "@/components/layout/WorkSidebar";
import {
  Database,
  Lock,
  Globe,
  Plus,
  Search,
  FileText,
  ChevronRight,
  Shield,
  Eye,
  ThumbsUp,
  Tag,
  Clock,
  ArrowUpRight
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type Visibility = "private" | "public";
type Status = "draft" | "pending_admin" | "approved";

interface WikiArticle {
  id: string;
  title: string;
  excerpt: string;
  visibility: Visibility;
  status: Status;
  tags: string[];
  upvotes: number;
  date: string;
  author?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_PRIVATE_ARTICLES: WikiArticle[] = [
  { id: "p1", title: "Personal Operating Protocol v1.2", excerpt: "Morning routine standard operating procedures and evening reflection requirements.", visibility: "private", status: "draft", tags: ["systems", "routine"], upvotes: 0, date: "Today" },
  { id: "p2", title: "Notes: Thinking in Systems", excerpt: "Key takeaways from Meadows. Focus on feedback loops and identifying leverage points in daily business operations.", visibility: "private", status: "draft", tags: ["book_notes", "strategy"], upvotes: 0, date: "2 days ago" },
  { id: "p3", title: "Q3 High-Priority Targets Breakdown", excerpt: "Deconstruction of Q3 goals into weekly sprints. Dependencies mapped.", visibility: "private", status: "draft", tags: ["planning", "targets"], upvotes: 0, date: "Last week" },
];

const MOCK_PUBLIC_ARTICLES: WikiArticle[] = [
  { id: "pub1", title: "The Calculus of Cold Outreach", excerpt: "A mathematical approach to expected value in B2B cold email systems.", visibility: "public", status: "approved", tags: ["sales", "systems"], upvotes: 342, date: "May 12", author: "Valkyrie" },
  { id: "pub2", title: "Stoicism in High-Volatility Environments", excerpt: "Applying Marcus Aurelius to algorithmic trading and risk management.", visibility: "public", status: "approved", tags: ["philosophy", "finance"], upvotes: 289, date: "May 10", author: "Aurelian" },
  { id: "pub3", title: "Asymmetric Warfare in Tech Startups", excerpt: "How small teams can leverage network effects to destabilize incumbents.", visibility: "public", status: "approved", tags: ["strategy", "business"], upvotes: 512, date: "Apr 28", author: "Strategos" },
  { id: "pub4", title: "My 90-Day Monk Mode Reflection", excerpt: "Submitted for review. A breakdown of neuroplastic changes over 3 months.", visibility: "public", status: "pending_admin", tags: ["discipline", "neuroscience"], upvotes: 0, date: "Just now", author: "You" },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function KnowledgeBasePage() {
  const [activeTab, setActiveTab] = useState<Visibility>("private");
  const [searchQuery, setSearchQuery] = useState("");

  const articles = activeTab === "private" ? MOCK_PRIVATE_ARTICLES : MOCK_PUBLIC_ARTICLES;
  const filteredArticles = articles.filter(a => a.title.toLowerCase().includes(searchQuery.toLowerCase()) || a.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-[1600px] w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Sidebar */}
          <aside className="hidden lg:block lg:col-span-2 sticky top-[4.5rem] self-start">
            <WorkSidebar />
          </aside>

          {/* Main */}
          <main className="lg:col-span-10 space-y-6 pb-20">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Database className="h-3.5 w-3.5" />
                  <span className="label-sm" style={{ color: "inherit" }}>Knowledge Base</span>
                </div>
                <h1 className="text-2xl font-black tracking-tight">The Neural Network</h1>
                <p className="text-sm text-muted-foreground">Your second brain. Store private intel or publish synthesis to the elite collective.</p>
              </div>

              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors shrink-0">
                <Plus className="h-3.5 w-3.5" />
                New Entry
              </button>
            </div>

            {/* Tabs & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border p-2 rounded-xl">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setActiveTab("private")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors",
                    activeTab === "private" ? "bg-secondary text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Private Intel
                </button>
                <button
                  onClick={() => setActiveTab("public")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors",
                    activeTab === "public" ? "bg-secondary text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Public Collective
                </button>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-input border border-border focus-within:border-primary/40 transition-colors sm:max-w-xs w-full">
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search intel..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none text-xs text-foreground placeholder:text-muted-foreground w-full"
                />
              </div>
            </div>

            {/* Admin Warning for Public Tab */}
            {activeTab === "public" && (
              <div className="panel bg-neon-amber/5 border-neon-amber/20 flex items-start gap-3">
                <Shield className="h-4 w-4 text-neon-amber shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-neon-amber">Gatekeeper Active</p>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    The Public Collective is heavily curated to maintain a high signal-to-noise ratio. All public submissions undergo review. Low-effort synthesis will be rejected.
                  </p>
                </div>
              </div>
            )}

            {/* Article Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredArticles.map(article => (
                <div key={article.id} className="elite-card group cursor-pointer hover:bg-white/[0.02] flex flex-col h-full">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {article.visibility === "private" ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                          <Lock className="h-3 w-3" />
                          Private
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-primary">
                          <Globe className="h-3 w-3" />
                          Public
                        </span>
                      )}
                      
                      {article.status === "pending_admin" && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-neon-amber/30 text-[8px] font-bold uppercase tracking-widest text-neon-amber bg-neon-amber/5">
                          Pending Review
                        </span>
                      )}
                    </div>
                    
                    {article.visibility === "public" && article.status === "approved" && (
                      <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground group-hover:text-primary transition-colors">
                        <ThumbsUp className="h-3 w-3" />
                        {article.upvotes}
                      </div>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-foreground mb-2 leading-snug group-hover:text-primary transition-colors line-clamp-2">
                    {article.title}
                  </h3>
                  
                  <p className="text-xs text-muted-foreground line-clamp-3 mb-4 flex-1 leading-relaxed">
                    {article.excerpt}
                  </p>

                  <div className="mt-auto space-y-3 pt-3 border-t border-border">
                    <div className="flex flex-wrap gap-1.5">
                      {article.tags.map(tag => (
                        <span key={tag} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-secondary text-[9px] font-semibold text-muted-foreground">
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        {article.date}
                      </div>
                      {article.author && (
                        <span>By <span className="text-foreground">{article.author}</span></span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredArticles.length === 0 && (
              <div className="text-center py-12 border border-dashed border-border rounded-xl">
                <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm font-bold text-foreground">No intel found</p>
                <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or create a new entry.</p>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}
