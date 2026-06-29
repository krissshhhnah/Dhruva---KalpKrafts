"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  Zap, ArrowRight, ArrowLeft, Check,
  Code2, Server, Layers, Smartphone, Database, Cloud
} from "lucide-react";

// ─── Career paths ─────────────────────────────────────────────────────────────
const careerPaths = [
  { id: "frontend", icon: <Code2 className="w-5 h-5" />, title: "Frontend Engineer", desc: "React, Vue, UX, performance" },
  { id: "backend", icon: <Server className="w-5 h-5" />, title: "Backend Engineer", desc: "APIs, databases, system design" },
  { id: "fullstack", icon: <Layers className="w-5 h-5" />, title: "Full-Stack Engineer", desc: "End-to-end product engineering" },
  { id: "devops", icon: <Cloud className="w-5 h-5" />, title: "DevOps / Platform", desc: "CI/CD, Kubernetes, infra" },
  { id: "mobile", icon: <Smartphone className="w-5 h-5" />, title: "Mobile Engineer", desc: "iOS, Android, React Native" },
  { id: "data", icon: <Database className="w-5 h-5" />, title: "Data / ML Engineer", desc: "Pipelines, models, analytics" },
];

const domainOptions = [
  { id: "fintech", label: "FinTech", desc: "Payments, ledgers, trading platforms", icon: "💰" },
  { id: "healthtech", label: "HealthTech", desc: "Medical records, diagnostics, wellness", icon: "🏥" },
  { id: "ecommerce", label: "E-Commerce", desc: "Retail, logistics, marketplaces", icon: "🛍️" },
  { id: "ai", label: "AI / ML", desc: "Generative AI, data analytics, infrastructure", icon: "🤖" },
  { id: "web3", label: "Web3 / Crypto", desc: "DeFi, blockchains, smart contracts", icon: "🔗" },
  { id: "gaming", label: "Gaming", desc: "Multiplayer, rendering, game engines", icon: "🎮" },
  { id: "devtools", label: "DevTools", desc: "CI/CD, observability, platform engineering", icon: "🛠️" },
  { id: "cybersecurity", label: "Cybersecurity", desc: "Threat detection, IAM, cryptography", icon: "🔒" },
];

const levelOptions = [
  { id: "beginner", label: "Beginner", desc: "I know some basics, learning actively" },
  { id: "intermediate", label: "Intermediate", desc: "Built projects, comfortable with fundamentals" },
  { id: "advanced", label: "Advanced", desc: "Shipped production code, want real challenge" },
];

const languageOptions = [
  "JavaScript", "TypeScript", "Python", "Go", "Rust", "Java", "C#", "Ruby", "Swift", "Kotlin", "C++", "PHP",
  "HTML/CSS", "React", "Vue", "Angular", "Svelte", "Next.js", "Node.js", "Express", "Django", "Flask", "Spring Boot",
  "SQL", "PostgreSQL", "MongoDB", "Redis", "GraphQL", "Docker", "Kubernetes", "AWS", "Terraform",
  "Solidity", "Dart", "Flutter", "React Native", "Elixir", "Scala", "Haskell", "Lua", "Shell"
];

const steps = ["Account", "Career", "Domain", "Tech Stack"];

export default function SignUpPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [offerData, setOfferData] = useState<any>(null);
  const [counterOffer, setCounterOffer] = useState({ salary: "", equity: "" });
  const [negotiationStatus, setNegotiationStatus] = useState<"pending" | "accepted" | "rejected" | "countered">("pending");
  const [form, setForm] = useState({
    name: "", email: "", password: "",
    career: "", domain: "", level: "", languages: [] as string[],
  });

  const loadingTexts = [
    "job hunting in progress...",
    "expanding search area...",
    "networking with recruiters...",
    "interviewing for your role...",
    "negotiating equity packages...",
    "setting up your workstation...",
    "compiling the codebase...",
    "hang in right there...",
    "almost ready..."
  ];
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === 4) {
      interval = setInterval(() => {
        setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [step]);

  const { status } = useSession();

  useEffect(() => {
    if (status === "authenticated" && step === 0) {
      setStep(1);
    }
  }, [status, step]);

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const toggleLang = (lang: string) =>
    setForm((f) => ({
      ...f,
      languages: f.languages.includes(lang)
        ? f.languages.filter((l) => l !== lang)
        : [...f.languages, lang],
    }));

  const handleCreateAccount = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Registration failed");
        setLoading(false);
        return;
      }
      const result = await signIn("credentials", {
        email: form.email,
        password: form.password,
        redirect: false,
      });
      if (result?.error) {
        setError("Account created but sign-in failed. Please sign in manually.");
        setLoading(false);
        return;
      }
      
      setStep(4); // Switch to loading UI
      
      try {
        const resOnboard = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ careerPath: form.career, domain: form.domain, level: form.level, languages: form.languages }),
        });
        
        if (!resOnboard.ok) {
          if (resOnboard.status === 429) {
            setError("AI Rate Limit Exceeded. Your free tier is depleted. Since your account was created, please log in manually and set your personal API Key in the dashboard.");
            setStep(0);
            setLoading(false);
            return;
          }
          throw new Error("Onboarding failed");
        }
        
        const data = await resOnboard.json();
        
        setTimeout(() => {
          setOfferData(data.offer);
          setStep(5); // Show Offer Letter
        }, 1500);
      } catch (e) {
        setError("Something went wrong generating your company.");
        setStep(3);
        setLoading(false);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const handleNegotiate = async () => {
    if (!counterOffer.salary && !counterOffer.equity) return;
    setLoading(true);
    // Simple mock logic for negotiation
    setTimeout(() => {
      const requestedSalary = parseInt(counterOffer.salary) || offerData.baseSalary;
      const diff = requestedSalary - offerData.baseSalary;
      if (diff > 50000) {
        setNegotiationStatus("rejected");
      } else if (diff > 20000) {
        setNegotiationStatus("countered");
        setOfferData({ ...offerData, baseSalary: offerData.baseSalary + 20000 });
      } else {
        setNegotiationStatus("accepted");
        setOfferData({ ...offerData, baseSalary: requestedSalary, equity: parseFloat(counterOffer.equity) || offerData.equity });
      }
      setLoading(false);
    }, 1000);
  };

  const handleFinalize = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/finalize", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salary: offerData.baseSalary, equity: offerData.equity }),
      });
      if (!res.ok) throw new Error("Failed");
      window.location.href = "/dashboard";
    } catch {
      setError("Failed to finalize onboarding.");
      setLoading(false);
    }
  };

  const getRoleTitle = (id: string) => careerPaths.find(p => p.id === id)?.title || id;
  const formatCurrency = (val: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

  return (
    <div className="min-h-screen h-screen overflow-hidden flex bg-black">
      {/* Left panel — Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10 bg-black">
        <div className="w-full max-w-xl">
          {/* Header */}
          <div className="mb-12">
            <Link href="/" className="inline-flex items-center mb-10">
              <Zap className="w-8 h-8 text-white fill-white" />
            </Link>

            {/* Step progress */}
            <div className="flex items-center gap-3">
              {steps.map((s, i) => (
                <div key={s} className="flex items-center gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-700 transition-all duration-300 ${
                      i < step ? "bg-white text-black" :
                      i === step ? "bg-white/20 text-white border border-white/50" :
                      "bg-white/[0.04] text-white/40 border border-white/[0.06]"
                    }`}
                  >
                    {i < step ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className={`text-[11px] uppercase tracking-widest font-600 hidden sm:block ${i === step ? "text-white" : "text-white/40"}`}>
                    {s}
                  </span>
                  {i < steps.length - 1 && (
                    <div className={`w-10 h-px transition-all duration-300 mx-1 ${i < step ? "bg-white/40" : "bg-white/[0.06]"}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step content */}
          <AnimatePresence mode="wait">
            {/* Step 0 — Account */}
            {step === 0 && (
              <motion.div
                key="account"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Create your account</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">Your engineering career starts here.</p>

                <div className="w-full flex gap-3 mb-6">
                  <button className="flex-1 flex items-center justify-center gap-2 py-3 bg-white hover:bg-[#e2e8f0] text-black text-sm font-600 rounded-xl transition-colors">
                    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Google
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#111111] hover:bg-[#1a1a1a] border border-white/[0.08] text-white text-sm font-600 rounded-xl transition-colors">
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                    GitHub
                  </button>
                </div>

                <div className="w-full flex items-center gap-3 mb-6 opacity-50">
                  <div className="flex-1 h-px bg-white/[0.1]" />
                  <span className="text-[10px] font-600 text-white uppercase tracking-wider">or email</span>
                  <div className="flex-1 h-px bg-white/[0.1]" />
                </div>

                <div className="flex flex-col gap-3">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-[#111111] border border-white/[0.1] rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 focus:bg-[#151515] transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
                  />
                  <input
                    type="email"
                    placeholder="Work Email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-[#111111] border border-white/[0.1] rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 focus:bg-[#151515] transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full bg-[#111111] border border-white/[0.1] rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 focus:bg-[#151515] transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
                  />
                </div>

                <button
                  onClick={next}
                  disabled={!form.name || !form.email || !form.password}
                  className="w-full flex items-center justify-center gap-2 py-3.5 mt-4 bg-[#222222] hover:bg-[#333333] text-white rounded-xl text-sm font-600 transition-colors disabled:opacity-50"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-center text-xs text-white/40 mt-6">
                  Already have an account? <Link href="/signin" className="text-white hover:underline">Sign in</Link>
                </p>
              </motion.div>
            )}

            {/* Step 1 — Career path */}
            {step === 1 && (
              <motion.div
                key="career"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Choose your path</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">
                  This shapes the company you'll join and the work you'll do.
                </p>

                <div className="grid sm:grid-cols-2 gap-3">
                  {careerPaths.map((path) => {
                    const selected = form.career === path.id;
                    return (
                      <button
                        key={path.id}
                        onClick={() => setForm({ ...form, career: path.id })}
                        className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                          selected
                            ? "border-white bg-[#111111]"
                            : "border-white/[0.08] bg-transparent hover:border-white/[0.2] hover:bg-[#0a0a0a]"
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 transition-colors ${selected ? "bg-white text-black" : "bg-white/5 text-white"}`}>
                          {path.icon}
                        </div>
                        <div className={`text-sm font-600 mb-1 ${selected ? "text-white" : "text-white/80"}`}>{path.title}</div>
                        <div className="text-xs text-white/40">{path.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-3 mt-8">
                  <button onClick={prev} className="px-5 py-3.5 rounded-xl border border-white/[0.1] text-white hover:bg-white/[0.05] transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={next}
                    disabled={!form.career}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white hover:bg-white/90 text-black rounded-xl text-sm font-600 transition-colors disabled:opacity-50 disabled:bg-[#222]"
                  >
                    Continue <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2 — Domain */}
            {step === 2 && (
              <motion.div
                key="domain"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Select Industry</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">
                  Which domain would you like to build products for?
                </p>

                <div className="grid sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {domainOptions.map((domain) => {
                    const selected = form.domain === domain.id;
                    return (
                      <button
                        key={domain.id}
                        onClick={() => setForm({ ...form, domain: domain.id })}
                        className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                          selected
                            ? "border-white bg-[#111111]"
                            : "border-white/[0.08] bg-transparent hover:border-white/[0.2] hover:bg-[#0a0a0a]"
                        }`}
                      >
                        <div className="text-2xl mb-2">{domain.icon}</div>
                        <div className={`text-sm font-600 mb-1 ${selected ? "text-white" : "text-white/80"}`}>{domain.label}</div>
                        <div className="text-xs text-white/40">{domain.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-3 mt-8">
                  <button onClick={prev} className="px-5 py-3.5 rounded-xl border border-white/[0.1] text-white hover:bg-white/[0.05] transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={next}
                    disabled={!form.domain}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white hover:bg-white/90 text-black rounded-xl text-sm font-600 transition-colors disabled:opacity-50 disabled:bg-[#222]"
                  >
                    Continue <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 3 — Tech stack */}
            {step === 3 && (
              <motion.div
                key="tech"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Your tech stack</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">
                  Pick languages you know or want to work with.
                </p>

                {/* Languages */}
                <div className="flex flex-wrap gap-2 mb-8 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                  {languageOptions.map((lang) => {
                    const selected = form.languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        onClick={() => toggleLang(lang)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-500 border transition-all duration-200 ${
                          selected
                            ? "bg-white text-black border-white"
                            : "bg-[#0a0a0a] text-white/50 border-white/[0.08] hover:border-white/[0.2] hover:text-white"
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>

                {/* Level */}
                <div className="mb-8">
                  <div className="text-[11px] uppercase tracking-widest font-600 text-white/40 mb-3">Current Experience Level</div>
                  <div className="flex flex-col gap-3">
                    {levelOptions.map((level) => {
                      const selected = form.level === level.id;
                      return (
                        <button
                          key={level.id}
                          onClick={() => setForm({ ...form, level: level.id })}
                          className={`p-4 rounded-xl border text-left flex items-center gap-4 transition-all duration-200 ${
                            selected
                              ? "border-white bg-[#111111]"
                              : "border-white/[0.08] bg-transparent hover:border-white/[0.2] hover:bg-[#0a0a0a]"
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                            selected ? "border-white bg-white" : "border-white/20"
                          }`}>
                            {selected && <Check className="w-3 h-3 text-black" />}
                          </div>
                          <div>
                            <div className={`text-sm font-600 ${selected ? "text-white" : "text-white/80"}`}>{level.label}</div>
                            <div className="text-xs text-white/40 mt-0.5">{level.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400 text-center">
                    {error}
                  </div>
                )}

                <div className="flex gap-3">
                  <button onClick={prev} className="px-5 py-3.5 rounded-xl border border-white/[0.1] text-white hover:bg-white/[0.05] transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleCreateAccount}
                    disabled={form.languages.length === 0 || !form.level || loading}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white hover:bg-white/90 text-black rounded-xl text-sm font-600 transition-colors disabled:opacity-50 disabled:bg-[#222]"
                  >
                    {loading ? "Generating Company..." : <>Initialize Simulation <ArrowRight className="w-4 h-4" /></>}
                  </button>
                </div>
              </motion.div>
            )}
            {/* Step 4 — Generating */}
            {step === 4 && (
              <motion.div
                key="generating"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-10"
              >
                <div className="w-20 h-20 mx-auto rounded-2xl bg-white flex items-center justify-center mb-8 animate-pulse shadow-[0_0_40px_rgba(255,255,255,0.2)]">
                  <Zap className="w-10 h-10 text-black fill-black" />
                </div>
                <h2 className="font-brand text-3xl font-700 text-white mb-2 tracking-tight">Initializing Simulation...</h2>
                <p className="text-[#a1a1aa] font-500 text-sm max-w-sm mx-auto leading-relaxed">
                  Generating your custom AI company, spawning team members, and creating your first sprint...
                </p>
                <div className="mt-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                </div>
                
                <div className="h-6 relative overflow-hidden mt-6 w-full max-w-[280px] mx-auto">
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={loadingTextIndex}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.4, ease: "backOut" }}
                      className="absolute inset-0 flex items-center justify-center text-[11px] font-700 text-white/40 uppercase tracking-widest"
                    >
                      {loadingTexts[loadingTextIndex]}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {/* Step 5 — Offer Letter */}
            {step === 5 && offerData && (
              <motion.div
                key="offer"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Offer of Employment</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">
                  {offerData.company.name} is thrilled to extend an offer.
                </p>

                <div className="bg-[#111111] border border-white/[0.1] rounded-xl p-6 mb-8 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
                  <div className="mb-6">
                    <p className="text-white/60 text-sm mb-1">From: {offerData.hrName} (HR)</p>
                    <p className="text-white/60 text-sm">To: {form.name}</p>
                  </div>
                  <div className="space-y-4 text-sm text-white/90 leading-relaxed">
                    <p>Dear {form.name.split(" ")[0]},</p>
                    <p>We are absolutely thrilled to offer you the position of <strong className="text-white">{getRoleTitle(offerData.role)}</strong> at {offerData.company.name}. We were incredibly impressed by your background and believe you will be pivotal in building our flagship project, {offerData.company.flagshipProject.name}.</p>
                    
                    <div className="bg-[#1a1a1a] border border-white/[0.05] p-4 rounded-lg my-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-white/60">Base Salary</span>
                        <span className="text-lg font-600 text-green-400">{formatCurrency(offerData.baseSalary)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-white/60">Equity Allocation</span>
                        <span className="text-lg font-600 text-blue-400">{offerData.equity}%</span>
                      </div>
                    </div>

                    <p>Please review the terms and click below to accept, or proceed to salary negotiation.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(6)} className="px-5 py-3.5 rounded-xl border border-white/[0.1] text-white hover:bg-white/[0.05] transition-colors font-600 text-sm">
                    Negotiate Salary
                  </button>
                  <button
                    onClick={handleFinalize}
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white hover:bg-white/90 text-black rounded-xl text-sm font-600 transition-colors disabled:opacity-50"
                  >
                    {loading ? "Signing..." : "Accept & Sign Contract"}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 6 — Salary Negotiation */}
            {step === 6 && offerData && (
              <motion.div
                key="negotiation"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="font-brand text-4xl font-700 text-white mb-2 tracking-tight">Salary Negotiation</h2>
                <p className="text-[#a1a1aa] font-500 text-lg mb-8 tracking-tight">
                  Submit a counter-offer to HR. Be reasonable.
                </p>

                <div className="bg-[#111111] border border-white/[0.1] rounded-xl p-6 mb-8">
                  <div className="flex justify-between items-center mb-6 pb-6 border-b border-white/[0.05]">
                    <div>
                      <div className="text-white/40 text-xs uppercase tracking-wider mb-1">Current Offer</div>
                      <div className="text-xl font-600 text-white">{formatCurrency(offerData.baseSalary)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-white/40 text-xs uppercase tracking-wider mb-1">Equity</div>
                      <div className="text-xl font-600 text-white">{offerData.equity}%</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-white/60 mb-2 block">Requested Base Salary ($)</label>
                      <input
                        type="number"
                        placeholder={offerData.baseSalary.toString()}
                        value={counterOffer.salary}
                        onChange={(e) => setCounterOffer({ ...counterOffer, salary: e.target.value })}
                        className="w-full bg-[#151515] border border-white/[0.1] rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/60 mb-2 block">Requested Equity (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder={offerData.equity.toString()}
                        value={counterOffer.equity}
                        onChange={(e) => setCounterOffer({ ...counterOffer, equity: e.target.value })}
                        className="w-full bg-[#151515] border border-white/[0.1] rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 transition-all"
                      />
                    </div>
                  </div>

                  {negotiationStatus !== "pending" && (
                    <div className={`mt-6 p-4 rounded-lg border text-sm ${
                      negotiationStatus === "accepted" ? "bg-green-500/10 border-green-500/20 text-green-400" :
                      negotiationStatus === "rejected" ? "bg-red-500/10 border-red-500/20 text-red-400" :
                      "bg-yellow-500/10 border-yellow-500/20 text-yellow-400"
                    }`}>
                      {negotiationStatus === "accepted" && "HR accepted your counter-offer! The terms have been updated."}
                      {negotiationStatus === "rejected" && "HR rejected your counter-offer. They are sticking to the current numbers."}
                      {negotiationStatus === "countered" && `HR countered with a revised offer of ${formatCurrency(offerData.baseSalary)}.`}
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(5)} className="px-5 py-3.5 rounded-xl border border-white/[0.1] text-white hover:bg-white/[0.05] transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNegotiate}
                    disabled={loading || negotiationStatus === "accepted"}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-[#222] hover:bg-[#333] text-white rounded-xl text-sm font-600 transition-colors disabled:opacity-50"
                  >
                    {loading ? "Negotiating..." : "Submit Counter Offer"}
                  </button>
                  {negotiationStatus !== "pending" && (
                    <button
                      onClick={handleFinalize}
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-white hover:bg-white/90 text-black rounded-xl text-sm font-600 transition-colors disabled:opacity-50"
                    >
                      Sign Final
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right panel — Framer-style abstract grid */}
      <div className="hidden lg:flex w-1/2 bg-[#050505] border-l border-white/[0.05] relative overflow-hidden justify-center gap-6 p-6">
        <style>{`
          @keyframes scrollUp {
            0% { transform: translateY(0); }
            100% { transform: translateY(-50%); }
          }
          @keyframes scrollDown {
            0% { transform: translateY(-50%); }
            100% { transform: translateY(0); }
          }
          .animate-scroll-up {
            animation: scrollUp 40s linear infinite;
          }
          .animate-scroll-down {
            animation: scrollDown 40s linear infinite;
          }
        `}</style>
        
        {/* Continuous slow scrolling grid */}
        <div className="w-1/2 flex flex-col gap-6 animate-scroll-up opacity-70 hover:opacity-100 transition-opacity duration-700">
          {[
            "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?q=80&w=800&auto=format&fit=crop",
          ].map((url, i) => (
            <div key={i} className="w-full h-72 rounded-2xl bg-cover bg-center shrink-0 border border-white/[0.05]" style={{ backgroundImage: `url('${url}')` }} />
          ))}
        </div>

        <div className="w-1/2 flex flex-col gap-6 animate-scroll-down opacity-70 hover:opacity-100 transition-opacity duration-700">
          {[
            "https://images.unsplash.com/photo-1605379399642-870262d3d051?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1605379399642-870262d3d051?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800&auto=format&fit=crop",
          ].map((url, i) => (
            <div key={i} className="w-full h-80 rounded-2xl bg-cover bg-center shrink-0 border border-white/[0.05]" style={{ backgroundImage: `url('${url}')` }} />
          ))}
        </div>
        
        {/* Gradients to fade edges */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#050505] to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050505] to-transparent pointer-events-none" />
      </div>
    </div>
  );
}
