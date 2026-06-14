"use client";

import React, { useState, useEffect, useRef } from "react";
import { WorkSidebar } from "@/components/layout/WorkSidebar";
import { Bot, Terminal as TerminalIcon, Send, ChevronRight, Activity, Zap, Database } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: "system" | "valet" | "user";
  content: string;
  timestamp: string;
}

// ─── Mock Proactive State ─────────────────────────────────────────────────────

const INITIAL_EVALUATION = `> INITIALIZING PROTOCOL...
> READING STATE DATA...
- TARGET [t1]: "Deploy Alpha" - SLIPPING (Deadline: Jun 20)
- HABIT [h3]: "Physical Training" - FAILED PREVIOUS CYCLE
- PATHWAY [sp3]: "The Art of War" - ACTIVE (24h)

> GOOD MORNING, INITIATE.
Your operational pace has decelerated. You failed to complete physical training yesterday, which correlates with a 14% drop in focus metrics. Your primary target "Deploy Alpha" requires immediate action. 

I have restructured your daily priorities. Do you require a deep-work block to be scheduled?`;

// ─── Page ────────────────────────────────────────────────────────────────────

export default function MantoricAIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Simulate initial proactive state evaluation on load
    const timer = setTimeout(() => {
      setMessages([{
        id: "m_init",
        role: "valet",
        content: INITIAL_EVALUATION,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      }]);
      setIsTyping(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: `u_${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const response: Message = {
        id: `v_${Date.now()}`,
        role: "valet",
        content: "> PROCESSING INPUT...\n> ALIGNING WITH CURRENT DIRECTIVES...\n\nUnderstood. I will allocate a 90-minute Deep Work block starting at 10:00 for target 'Deploy Alpha'. I will also lock the social network module until completion. Focus is mandatory.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
      setMessages(prev => [...prev, response]);
      setIsTyping(false);
    }, 2000);
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-background text-foreground flex flex-col">
      <div className="mx-auto max-w-[1400px] w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">

          {/* Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-[4.5rem] self-start">
            <WorkSidebar />
          </aside>

          {/* Main Terminal Area */}
          <main className="lg:col-span-9 xl:col-span-10 flex flex-col h-[calc(100vh-100px)]">
            
            {/* Terminal Header */}
            <div className="elite-card rounded-b-none border-b-0 bg-secondary/30 flex items-center justify-between p-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center">
                  <TerminalIcon className="h-5 w-5 text-neon-cyan" />
                </div>
                <div>
                  <h1 className="text-sm font-black tracking-widest uppercase flex items-center gap-2">
                    Mantoric Valet OS <span className="text-neon-cyan text-[10px]">&lt;v2.1.4&gt;</span>
                  </h1>
                  <p className="text-[10px] text-muted-foreground terminal flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-neon-cyan animate-pulse-neon" />
                    SYSTEM ONLINE — MONITORING STATE
                  </p>
                </div>
              </div>
              
              <div className="hidden md:flex items-center gap-4 text-[10px] font-bold text-muted-foreground terminal">
                <span className="flex items-center gap-1"><Activity className="h-3 w-3" /> CPU: 12%</span>
                <span className="flex items-center gap-1"><Database className="h-3 w-3" /> MEM: 4MB</span>
                <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> UPTIME: 99.9%</span>
              </div>
            </div>

            {/* Terminal Window */}
            <div className="elite-card rounded-t-none border-t-0 bg-[#0A0A0A] flex-1 overflow-y-auto p-6 font-mono text-xs sm:text-sm custom-scrollbar relative flex flex-col gap-6">
              
              {messages.length === 0 && isTyping && (
                <div className="text-neon-cyan terminal animate-pulse">
                  &gt; BOOT SEQUENCE INITIATED...<br/>
                  &gt; LOADING USER STATE...
                </div>
              )}

              {messages.map((msg) => (
                <div key={msg.id} className="flex flex-col max-w-4xl gap-1">
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60 terminal mb-1">
                    <span>[{msg.timestamp}]</span>
                    <span className="uppercase">{msg.role === 'user' ? 'USER_INPUT' : 'VALET_SYS'}</span>
                  </div>
                  
                  {msg.role === "user" ? (
                    <div className="text-foreground terminal pl-4 border-l-2 border-primary/30">
                      <span className="text-primary mr-2">&gt;</span> {msg.content}
                    </div>
                  ) : (
                    <div className="text-neon-cyan terminal whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>
                  )}
                </div>
              ))}

              {isTyping && messages.length > 0 && (
                <div className="flex flex-col max-w-4xl gap-1">
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60 terminal mb-1">
                    <span className="uppercase">VALET_SYS</span>
                  </div>
                  <div className="text-neon-cyan terminal animate-pulse flex items-center">
                    <span className="w-2 h-4 bg-neon-cyan mr-1" /> _
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input Area */}
            <div className="pt-4 shrink-0">
              <form onSubmit={handleSubmit} className="relative flex items-center">
                <ChevronRight className="absolute left-4 h-5 w-5 text-primary" />
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Input operational command or request evaluation..."
                  disabled={isTyping}
                  className="w-full bg-input border border-border rounded-xl py-4 pl-12 pr-14 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/40 transition-colors terminal disabled:opacity-50"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="absolute right-3 p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:hover:bg-primary/10 disabled:hover:text-primary transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}
