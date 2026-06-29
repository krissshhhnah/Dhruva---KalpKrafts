"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { Zap, Code2, Users, Activity, Play, CheckCircle2, ChevronRight, X, ArrowRight } from "lucide-react";

export default function LandingPage() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0.3]);

  // Spotlight mouse tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePosition({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="bg-[#000000] min-h-screen text-white overflow-x-hidden selection:bg-white/20"
      style={{ fontFamily: "var(--font-brand)" }}
    >
      {/* ── Spotlight Cursor Effect ── */}
      <div 
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(800px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(255,255,255,0.03), transparent 40%)`
        }}
      />

      {/* ── Cinematic Grain ── */}
      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.02] mix-blend-overlay" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} 
      />

      {/* ── Navigation ── */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-black/40 backdrop-blur-md border-b border-white/[0.05]">
        <div className="max-w-[1400px] mx-auto px-6 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-white" />
            <span className="font-600 tracking-wide text-[15px]">
              EngineerVerse
            </span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-500 text-white/60">
            <Link href="#features" className="hover:text-white transition-colors">Features</Link>
            <Link href="#methodology" className="hover:text-white transition-colors">Methodology</Link>
            <Link href="#community" className="hover:text-white transition-colors">Community</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/signin" className="text-sm font-500 text-white/70 hover:text-white transition-colors">
              Login
            </Link>
            <Link href="/signup" className="text-sm bg-white text-black px-4 py-1.5 rounded-full hover:bg-white/90 transition-all font-500">
              Sign up
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Framer-style Hero Section ── */}
      <motion.section 
        style={{ scale: heroScale, opacity: heroOpacity }}
        className="relative pt-[20vh] pb-[10vh] px-6 md:px-12 max-w-[1400px] mx-auto z-10 min-h-[90vh] flex flex-col justify-center"
      >
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Copy */}
          <div className="text-left relative z-20">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="mb-8 inline-flex items-center gap-3 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.05]"
            >
              <span className="text-[10px] uppercase font-700 bg-white text-black px-2 py-0.5 rounded-full">New</span>
              <span className="text-xs font-500 text-white/70 pr-2">Explore the 2026 Simulation Engine</span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="text-[3.5rem] md:text-[5.5rem] font-700 tracking-[-0.03em] leading-[1.05] mb-6"
            >
              The operating system for <br className="hidden lg:block"/>
              top engineers.
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-lg md:text-xl text-white/50 max-w-lg font-400 leading-relaxed mb-10"
            >
              Join a living AI startup, write code in the integrated environment, merge PRs, and build a verifiable engineering transcript.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row items-center gap-4"
            >
              <Link 
                href="/signup" 
                className="w-full sm:w-auto px-8 py-3.5 bg-white text-black rounded-full text-[15px] font-500 hover:scale-105 transition-transform text-center"
              >
                Start for free
              </Link>
              
              <Link 
                href="#demo" 
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white/[0.05] border border-white/[0.05] text-white hover:bg-white/[0.1] transition-all text-[15px] font-500 flex items-center justify-center gap-2"
              >
                Watch video <Play className="w-4 h-4" />
              </Link>
            </motion.div>
          </div>

          {/* Right Column: Interactive Mockup Panel */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative lg:h-[600px] flex items-center justify-center lg:justify-end perspective-1000"
          >
            {/* Background blurred element */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-[url('https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?q=80&w=3164&auto=format&fit=crop')] bg-cover bg-center opacity-20 blur-3xl pointer-events-none rounded-full" />
            
            {/* Floating UI Panel (Framer style) */}
            <div className="relative w-full max-w-[420px] bg-[#111111] rounded-2xl border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col z-20 hover:-translate-y-2 transition-transform duration-500">
              
              {/* Panel Header */}
              <div className="h-12 border-b border-white/[0.05] flex items-center justify-between px-4 bg-white/[0.02]">
                <ChevronRight className="w-4 h-4 text-white/40" />
                <span className="text-sm font-500 text-white/80">Pull Request Review</span>
                <X className="w-4 h-4 text-white/40" />
              </div>

              {/* Panel Body */}
              <div className="p-5 flex flex-col gap-5">
                
                {/* Tabs */}
                <div className="flex p-1 bg-white/[0.03] rounded-lg">
                  <div className="flex-1 text-center py-1.5 text-xs font-500 bg-white/[0.08] rounded-md shadow-sm">Changes</div>
                  <div className="flex-1 text-center py-1.5 text-xs font-500 text-white/50">Commits</div>
                </div>

                {/* Diff Abstract */}
                <div className="bg-[#0a0a0a] rounded-xl border border-white/[0.04] p-4 font-code text-xs text-white/60 leading-loose">
                  <div className="flex items-center gap-4 text-white/30 mb-2 border-b border-white/[0.05] pb-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    workspace.ts
                  </div>
                  <div className="flex text-red-400 bg-red-500/10 -mx-4 px-4 py-0.5">
                    <span className="w-4 opacity-50">-</span>
                    <span>const user = await db.query(id);</span>
                  </div>
                  <div className="flex text-green-400 bg-green-500/10 -mx-4 px-4 py-0.5">
                    <span className="w-4 opacity-50">+</span>
                    <span>{`const user = await db.query(id, { cache: true });`}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/50">Verdict</span>
                    <div className="bg-[#1a1a1a] border border-white/[0.05] px-3 py-1.5 rounded-lg flex items-center gap-2 text-green-400 font-500 text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/50">Reviewer</span>
                    <div className="flex items-center gap-2 bg-[#1a1a1a] border border-white/[0.05] px-3 py-1.5 rounded-lg text-xs">
                      <div className="w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center text-[8px] font-700 text-white">M</div>
                      Marcus (AI)
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/50">Merge</span>
                    <div className="w-[120px] h-1.5 bg-white/[0.05] rounded-full overflow-hidden relative">
                      <div className="absolute top-0 left-0 h-full w-1/2 bg-blue-500 rounded-full" />
                      <div className="absolute top-1/2 left-[50%] -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-sm" />
                    </div>
                  </div>
                </div>

                {/* Big Button */}
                <button className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-500 transition-colors mt-2">
                  Merge Pull Request
                </button>

              </div>
            </div>
            
            {/* Background elements to add depth */}
            <div className="absolute right-0 bottom-10 w-48 h-32 bg-white/[0.02] border border-white/[0.05] rounded-xl z-10 backdrop-blur-md translate-x-12 translate-y-12 hidden lg:flex items-center justify-center">
              <div className="flex gap-2 items-end h-12">
                <div className="w-3 bg-white/20 rounded-t-sm h-full" />
                <div className="w-3 bg-white/40 rounded-t-sm h-3/4" />
                <div className="w-3 bg-white/60 rounded-t-sm h-1/2" />
                <div className="w-3 bg-white rounded-t-sm h-full" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Logo Cloud */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="mt-20 pt-10 border-t border-white/[0.05] flex flex-wrap justify-center gap-8 md:gap-16 items-center opacity-40 grayscale"
        >
          <div className="text-xl font-800 tracking-tighter">Stripe</div>
          <div className="text-xl font-700 italic">Vercel</div>
          <div className="text-xl font-300 tracking-widest uppercase">Linear</div>
          <div className="text-xl font-600">OpenAI</div>
          <div className="text-xl font-700 tracking-tight">Supabase</div>
        </motion.div>
      </motion.section>

      {/* ── Feature Grid (Secondary) ── */}
      <section className="relative z-20 px-6 md:px-12 py-32 border-t border-white/[0.05]">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-20 text-center md:text-left md:w-1/2">
            <h2 className="text-3xl md:text-5xl font-700 tracking-[-0.02em] mb-6">Designed for scale.</h2>
            <p className="text-white/50 text-lg leading-relaxed">
              We abandoned the standard learning model. This is a fully functioning, simulated tech environment designed to break, scale, and test your true capabilities.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Users,
                title: "Autonomous AI Team",
                desc: "Your company is populated by AI PMs, Senior Engineers, and QA. They plan sprints, review code, and chat with distinct personalities."
              },
              {
                icon: Activity,
                title: "Production Chaos",
                desc: "Experience P1 incidents. Debug memory leaks, investigate slow queries, and restore services under simulated load."
              },
              {
                icon: Code2,
                title: "Integrated OS",
                desc: "A custom-built IDE, terminal, and Kanban board right in the browser. Zero setup required to start shipping."
              }
            ].map((f, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="group p-8 rounded-2xl bg-[#0a0a0a] border border-white/[0.05] hover:bg-[#111111] transition-colors"
              >
                <f.icon className="w-6 h-6 text-white mb-6 opacity-80" />
                <h3 className="text-lg font-600 mb-3">{f.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      
      {/* ── Footer ── */}
      <footer className="border-t border-white/[0.05] py-12 px-12 relative z-20 bg-[#050505]">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-white/50" />
            <span className="font-600 text-sm text-white/50">EngineerVerse</span>
          </div>
          <div className="flex gap-6 text-sm text-white/40">
            <Link href="#" className="hover:text-white transition-colors">Twitter</Link>
            <Link href="#" className="hover:text-white transition-colors">GitHub</Link>
            <Link href="#" className="hover:text-white transition-colors">Discord</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
