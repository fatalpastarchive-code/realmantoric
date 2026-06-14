"use client";

import React, { useState } from "react";
import { WorkSidebar } from "@/components/layout/WorkSidebar";
import {
  Map,
  Lock,
  CheckCircle2,
  Play,
  BookOpen,
  Film,
  FileText,
  Lightbulb,
  ChevronRight,
  ArrowRight,
  Trophy,
  Zap,
  Shield,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type Discipline = "strategy_philosophy" | "aerospace_engineering" | "analytical_logic";
type StepStatus = "locked" | "active" | "completed";
type TaskType = "book" | "article" | "film" | "quiz";

interface PathwayStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  taskType: TaskType;
  contentSource?: string;
  status: StepStatus;
  forgeReward: number;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const DISCIPLINES: Record<Discipline, { label: string; subtitle: string; icon: React.ElementType; color: string }> = {
  strategy_philosophy: {
    label: "Strategic Intelligence & Philosophy",
    subtitle: "Systems thinking, power mechanics, elite psychological models.",
    icon: Shield,
    color: "text-primary",
  },
  aerospace_engineering: {
    label: "Advanced Engineering & Aerospace",
    subtitle: "Orbital structures, multi-planetary operations, hyper-scalable architecture.",
    icon: Cpu,
    color: "text-neon-cyan",
  },
  analytical_logic: {
    label: "Analytical Logic & Criminology",
    subtitle: "Advanced problem solving, profile analysis, deep logical deduction.",
    icon: Zap,
    color: "text-neon-amber",
  },
};

const PATHWAY_STEPS: Record<Discipline, PathwayStep[]> = {
  strategy_philosophy: [
    { id: "sp1", stepNumber: 1, title: "The 48 Laws of Power", description: "Analyze the foundational mechanics of power dynamics. Synthesize 3 laws that directly apply to your current operational context.", taskType: "book", contentSource: "Robert Greene — The 48 Laws of Power", status: "completed", forgeReward: 200 },
    { id: "sp2", stepNumber: 2, title: "Systems Thinking Fundamentals", description: "Study feedback loops, leverage points, and non-linear causality. Submit a systems map of your primary domain.", taskType: "article", contentSource: "Donella Meadows — Thinking in Systems", status: "completed", forgeReward: 180 },
    { id: "sp3", stepNumber: 3, title: "The Art of War — Applied", description: "Translate Sun Tzu's strategic framework into a modern operational template. AI evaluation required.", taskType: "book", contentSource: "Sun Tzu — The Art of War", status: "active", forgeReward: 250 },
    { id: "sp4", stepNumber: 4, title: "Game Theory in Practice", description: "Study Nash Equilibrium and dominant strategies. Complete a 3-question scenario evaluation.", taskType: "quiz", status: "locked", forgeReward: 300 },
    { id: "sp5", stepNumber: 5, title: "Network Effects & Social Capital", description: "Analyze how elite networks compound over time. Watch the designated film and synthesize key takeaways.", taskType: "film", contentSource: "The Social Network — Director's Cut", status: "locked", forgeReward: 220 },
    { id: "sp6", stepNumber: 6, title: "Psychological Operations Primer", description: "Understand the architecture of persuasion and influence at scale. Deep text synthesis required.", taskType: "book", contentSource: "Robert Cialdini — Influence", status: "locked", forgeReward: 280 },
    { id: "sp7", stepNumber: 7, title: "Historical Power Patterns", description: "Study the fall and rise of empires through a systemic lens. Pattern-match to modern institutions.", taskType: "article", status: "locked", forgeReward: 240 },
    { id: "sp8", stepNumber: 8, title: "Mastery Assessment", description: "Final synthesis evaluation. AI Valet conducts a structured 5-question interview on all previous steps.", taskType: "quiz", status: "locked", forgeReward: 500 },
  ],
  aerospace_engineering: [
    { id: "ae1", stepNumber: 1, title: "Orbital Mechanics Foundations", description: "Understand Kepler's laws, Hohmann transfers, and delta-v budgets. Complete the introductory module.", taskType: "article", status: "completed", forgeReward: 200 },
    { id: "ae2", stepNumber: 2, title: "Rocket Propulsion Systems", description: "Study chemical vs. electric propulsion. Synthesize a comparative analysis.", taskType: "book", status: "active", forgeReward: 250 },
    { id: "ae3", stepNumber: 3, title: "Structural Engineering for Space", description: "Learn load analysis, materials science for extreme environments. Quiz evaluation.", taskType: "quiz", status: "locked", forgeReward: 300 },
    { id: "ae4", stepNumber: 4, title: "ISS Architecture Deep Dive", description: "Analyze the International Space Station as a complex systems engineering case study.", taskType: "film", status: "locked", forgeReward: 220 },
    { id: "ae5", stepNumber: 5, title: "SpaceX Engineering Principles", description: "Study rapid iteration, vertical integration, and first-principles design thinking.", taskType: "article", status: "locked", forgeReward: 280 },
    { id: "ae6", stepNumber: 6, title: "Multi-Planetary System Design", description: "Design a hypothetical Mars habitat. AI evaluates your engineering synthesis document.", taskType: "quiz", status: "locked", forgeReward: 400 },
    { id: "ae7", stepNumber: 7, title: "Launch Vehicle Economics", description: "Understand cost structures, reusability ROI, and commercial space market dynamics.", taskType: "article", status: "locked", forgeReward: 240 },
    { id: "ae8", stepNumber: 8, title: "Mastery Assessment", description: "Comprehensive engineering review. AI Valet administers a scenario-based final evaluation.", taskType: "quiz", status: "locked", forgeReward: 500 },
  ],
  analytical_logic: [
    { id: "al1", stepNumber: 1, title: "Formal Logic & Argumentation", description: "Study propositional logic, syllogisms, and fallacy identification. Complete 10 practice problems.", taskType: "article", status: "completed", forgeReward: 180 },
    { id: "al2", stepNumber: 2, title: "The Detective Method", description: "Study abductive reasoning through the Sherlock Holmes case methodology. Film analysis required.", taskType: "film", contentSource: "Sherlock Holmes: A Game of Shadows", status: "active", forgeReward: 200 },
    { id: "al3", stepNumber: 3, title: "Criminal Profiling Fundamentals", description: "Learn the FBI profiling framework and behavioral analysis methodology.", taskType: "book", status: "locked", forgeReward: 250 },
    { id: "al4", stepNumber: 4, title: "Probability & Bayesian Reasoning", description: "Apply Bayes' theorem to real-world inference problems. Quiz evaluation.", taskType: "quiz", status: "locked", forgeReward: 300 },
    { id: "al5", stepNumber: 5, title: "Advanced Problem Decomposition", description: "Study first-principles decomposition and issue trees from McKinsey methodology.", taskType: "article", status: "locked", forgeReward: 260 },
    { id: "al6", stepNumber: 6, title: "Cognitive Bias Architecture", description: "Map 40 core cognitive biases and their operational countermeasures.", taskType: "book", status: "locked", forgeReward: 280 },
    { id: "al7", stepNumber: 7, title: "Intelligence Analysis Methods", description: "Study CIA structured analytic techniques for reducing analytic errors.", taskType: "article", status: "locked", forgeReward: 300 },
    { id: "al8", stepNumber: 8, title: "Mastery Assessment", description: "Logic and reasoning final. AI Valet presents a complex case — you must crack it.", taskType: "quiz", status: "locked", forgeReward: 500 },
  ],
};

// ─── Task type icons ─────────────────────────────────────────────────────────

const TASK_TYPE_META: Record<TaskType, { icon: React.ElementType; label: string; color: string }> = {
  book: { icon: BookOpen, label: "Book", color: "text-neon-amber" },
  article: { icon: FileText, label: "Article", color: "text-primary" },
  film: { icon: Film, label: "Film", color: "text-neon-cyan" },
  quiz: { icon: Lightbulb, label: "AI Eval", color: "text-neon-crimson" },
};

// ─── Proof of Work Modal ──────────────────────────────────────────────────────

function ProofModal({ step, onClose }: { step: PathwayStep; onClose: () => void }) {
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const taskMeta = TASK_TYPE_META[step.taskType];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 50) return;
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl elite-card space-y-5 animate-slide-up">
        {!submitted ? (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <taskMeta.icon className={cn("h-4 w-4", taskMeta.color)} />
                <span className="label-sm">{taskMeta.label} — Proof of Work</span>
              </div>
              <h3 className="text-lg font-black tracking-tight">{step.title}</h3>
              <p className="text-xs text-muted-foreground">{step.description}</p>
            </div>

            <div className="panel bg-background/50">
              <p className="text-[10px] text-muted-foreground">
                <span className="text-foreground font-bold">Verification required.</span> Submit a synthesis of minimum 50 words demonstrating your understanding. The AI Valet will evaluate your depth of comprehension and award +{step.forgeReward} Forge points upon approval.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Submit your synthesis here. Demonstrate understanding, not summary..."
                className="w-full bg-input border border-border rounded-lg p-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/40 min-h-[140px] resize-none transition-colors terminal"
              />
              <div className="flex items-center justify-between">
                <span className={cn("text-[10px] font-semibold", text.trim().split(" ").length >= 50 ? "text-neon-cyan" : "text-muted-foreground")}>
                  {text.trim().split(" ").filter(Boolean).length} / 50 words min
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={text.trim().split(" ").filter(Boolean).length < 50}
                    className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    Submit to AI Valet
                  </button>
                </div>
              </div>
            </form>
          </>
        ) : (
          <div className="text-center py-8 space-y-4 animate-slide-up">
            <CheckCircle2 className="h-12 w-12 text-neon-cyan mx-auto" />
            <div>
              <h3 className="text-lg font-black">Submission Received</h3>
              <p className="text-xs text-muted-foreground mt-1">AI Valet is evaluating your synthesis. Results will be posted within moments.</p>
            </div>
            <div className="panel bg-background/50 text-left">
              <p className="text-[10px] text-muted-foreground terminal">
                &gt; PARSING SUBMISSION...<br />
                &gt; RUNNING DEPTH ANALYSIS...<br />
                &gt; CROSS-REFERENCING WITH VERIFICATION CRITERIA...<br />
                <span className="text-neon-cyan">&gt; PRELIMINARY SCORE: 87/100 — STRONG</span>
              </p>
            </div>
            <button onClick={onClose} className="px-6 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer hover:bg-primary/90 transition-colors">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function PathwaysPage() {
  // In production this would come from user's DB record
  const [activeDiscipline, setActiveDiscipline] = useState<Discipline>("strategy_philosophy");
  const [modalStep, setModalStep] = useState<PathwayStep | null>(null);

  const steps = PATHWAY_STEPS[activeDiscipline];
  const completedCount = steps.filter(s => s.status === "completed").length;
  const discipline = DISCIPLINES[activeDiscipline];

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
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Map className="h-3.5 w-3.5" />
                <span className="label-sm" style={{ color: "inherit" }}>Pathways</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight">Discipline Construction</h1>
              <p className="text-sm text-muted-foreground">Gamified character building through verified intellectual progression.</p>
            </div>

            {/* Discipline Selector */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(Object.entries(DISCIPLINES) as [Discipline, typeof DISCIPLINES[Discipline]][]).map(([key, d]) => (
                <button
                  key={key}
                  onClick={() => setActiveDiscipline(key)}
                  className={cn(
                    "panel text-left transition-all duration-150 cursor-pointer hover:border-white/12 group",
                    activeDiscipline === key ? "border-primary/30 bg-primary/5" : "hover:bg-white/[0.02]"
                  )}
                >
                  <d.icon className={cn("h-5 w-5 mb-3", d.color)} />
                  <p className="text-xs font-bold text-foreground leading-snug">{d.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-snug">{d.subtitle}</p>
                  {activeDiscipline === key && (
                    <div className="mt-3 flex items-center gap-1.5 text-[9px] font-black text-primary uppercase tracking-widest">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Active Discipline
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Progress Header */}
            <div className="elite-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <discipline.icon className={cn("h-5 w-5", discipline.color)} />
                  <h2 className="text-base font-black tracking-tight">{discipline.label}</h2>
                </div>
                <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden w-full">
                  <div
                    className="h-full analytics-bar transition-all duration-700"
                    style={{ width: `${(completedCount / steps.length) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-foreground font-bold">{completedCount}</span> of {steps.length} steps completed
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="label-sm">Forge Earned</p>
                  <p className="text-xl font-black">
                    {steps.filter(s => s.status === "completed").reduce((sum, s) => sum + s.forgeReward, 0)}
                  </p>
                </div>
                <Trophy className="h-8 w-8 text-neon-amber opacity-60" />
              </div>
            </div>

            {/* Pathway Tree */}
            <div className="relative space-y-0">
              {/* Vertical connector */}
              <div className="absolute left-[23px] top-8 bottom-8 w-px bg-border hidden sm:block" />

              {steps.map((step, i) => {
                const taskMeta = TASK_TYPE_META[step.taskType];
                const canStart = step.status === "active";
                const isDone = step.status === "completed";
                const isLocked = step.status === "locked";

                return (
                  <div
                    key={step.id}
                    className={cn(
                      "relative flex gap-4 sm:gap-6 items-start p-4 sm:p-5 rounded-xl border mb-2 transition-all duration-150",
                      isDone ? "bg-neon-cyan/[0.03] border-neon-cyan/15" : "",
                      canStart ? "bg-primary/[0.03] border-primary/20 shadow-sm" : "",
                      isLocked ? "opacity-45 border-border bg-transparent" : "",
                    )}
                  >
                    {/* Step indicator */}
                    <div className={cn(
                      "shrink-0 h-10 w-10 rounded-full flex items-center justify-center border-2 z-10 relative bg-background",
                      isDone ? "border-neon-cyan text-neon-cyan" : "",
                      canStart ? "border-primary text-primary" : "",
                      isLocked ? "border-border text-muted-foreground" : "",
                    )}>
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : isLocked ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <span className="text-sm font-black">{step.stepNumber}</span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-start gap-2 justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className={cn("inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest", taskMeta.color)}>
                              <taskMeta.icon className="h-3 w-3" />
                              {taskMeta.label}
                            </span>
                            {isDone && (
                              <span className="text-[9px] font-black text-neon-cyan/70 uppercase tracking-widest">Completed</span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-foreground">
                            Step {step.stepNumber} — {step.title}
                          </h3>
                        </div>
                        <span className="label-sm shrink-0">+{step.forgeReward} FRG</span>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>

                      {step.contentSource && (
                        <p className="text-[10px] text-muted-foreground font-medium">
                          <span className="text-foreground">Source:</span> {step.contentSource}
                        </p>
                      )}

                      {canStart && (
                        <button
                          onClick={() => setModalStep(step)}
                          className="mt-2 flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Submit Proof of Work
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </main>
        </div>
      </div>

      {/* Proof of Work Modal */}
      {modalStep && <ProofModal step={modalStep} onClose={() => setModalStep(null)} />}
    </div>
  );
}
