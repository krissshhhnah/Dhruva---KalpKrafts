"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Settings, AlertOctagon, Trash2, Shield, User, Key, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then(r => r.json())
      .then(setProfile)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleReset = async () => {
    if (!confirm("Are you absolute sure? This will wipe your company, AI employees, codebase, and reset your skill metrics back to 0. This cannot be undone.")) return;
    
    setResetting(true);
    try {
      const res = await fetch("/api/settings/reset", { method: "POST" });
      if (res.ok) {
        window.location.href = "/signup";
      } else {
        alert("Failed to reset simulation.");
        setResetting(false);
      }
    } catch (e) {
      console.error(e);
      setResetting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Are you entirely sure you want to permanently delete your account? This will wipe ALL your data from EngineerVerse and cannot be undone.")) return;
    
    setDeleting(true);
    try {
      const res = await fetch("/api/auth/delete", { method: "DELETE" });
      if (res.ok) {
        await signOut({ callbackUrl: '/' });
      } else {
        alert("Failed to delete account.");
        setDeleting(false);
      }
    } catch (e) {
      console.error(e);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-2 flex items-center gap-2">
            <Settings className="w-6 h-6 text-slate-400" />
            Settings
          </h1>
          <p className="text-sm text-slate-400">Manage your profile and simulation preferences.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Profile Card */}
          <div className="card">
            <h2 className="text-base font-600 text-white mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-400" /> My Profile
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">Name</label>
                <input type="text" readOnly value={profile?.name || ""} className="input w-full bg-white/[0.02] text-slate-300 border-white/[0.05]" />
              </div>
              <div>
                <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">Email</label>
                <input type="email" readOnly value={profile?.email || ""} className="input w-full bg-white/[0.02] text-slate-300 border-white/[0.05]" />
              </div>
              <div>
                <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">Current Role</label>
                <input type="text" readOnly value={profile?.profile?.currentRole || ""} className="input w-full bg-white/[0.02] text-slate-300 border-white/[0.05]" />
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="card border-red-500/20 bg-red-500/5">
            <h2 className="text-base font-600 text-red-400 mb-2 flex items-center gap-2">
              <AlertOctagon className="w-4 h-4" /> Danger Zone
            </h2>
            <p className="text-sm text-slate-400 mb-5">
              Resetting the simulation will permanently delete your AI company, codebase, pull requests, incidents, and revert your engineering skills back to zero. Use with caution.
            </p>
            <button 
              onClick={handleReset} 
              disabled={resetting}
              className="btn bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 w-full sm:w-auto"
            >
              {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Trash2 className="w-4 h-4" /> Reset Simulation</>}
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-sm font-600 text-white mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-400" /> Account
            </h3>
            <div className="space-y-3">
              <button 
                onClick={() => signOut({ callbackUrl: '/' })}
                className="btn btn-secondary w-full justify-start text-slate-300"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
              <button 
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="btn bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 w-full justify-start"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Trash2 className="w-4 h-4" /> Delete Account</>}
              </button>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-600 text-white mb-4 flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-400" /> AI Keys
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Your OpenRouter API key is securely loaded from environment variables (`.env.local`). It cannot be modified through the dashboard.
            </p>
            <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-lg text-[10px] text-slate-500 font-code break-all">
              {process.env.NEXT_PUBLIC_HAS_KEY ? "sk-or-v1-********************" : "No key found (using mock data)"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
