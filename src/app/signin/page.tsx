"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Zap } from "lucide-react";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (result?.error) {
        setError("Invalid email");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen h-screen overflow-hidden flex bg-black">
      {/* Left panel — Auth Form */}
      <div className="flex-1 flex flex-col justify-center items-center relative z-10 bg-black">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-[340px] flex flex-col items-center"
        >
          {/* Logo */}
          <Link href="/" className="mb-10">
            <Zap className="w-8 h-8 text-white fill-white" />
          </Link>

          <div className="text-center mb-10">
            <h1 className="font-brand text-3xl font-700 text-white mb-2 tracking-tight">Welcome to EngineerVerse</h1>
            <p className="text-[#a1a1aa] font-500 text-lg tracking-tight">Start shipping now.</p>
          </div>

          {/* OAuth Buttons */}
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
            <span className="text-[10px] font-600 text-white uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-white/[0.1]" />
          </div>

          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
            <input
              type="email"
              placeholder="Enter your work email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#111111] border border-white/[0.1] rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 focus:bg-[#151515] transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#111111] border border-white/[0.1] rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 focus:bg-[#151515] transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
            />
            {error && <div className="text-sm text-red-400 text-center mt-1">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-2 bg-[#222222] hover:bg-[#333333] text-white rounded-xl text-sm font-600 transition-colors disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Continue"}
            </button>
          </form>
          
          <div className="mt-8 text-center text-xs text-white/40">
            Don't have an account? <Link href="/signup" className="text-white hover:underline">Sign up</Link>
          </div>
        </motion.div>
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
