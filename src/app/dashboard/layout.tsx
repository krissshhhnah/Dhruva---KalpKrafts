"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Zap, LayoutDashboard, Building2, Kanban,
  Code2, GitPullRequest, Activity, BarChart3,
  MessageSquare, Bell, Settings, LogOut,
  ChevronRight, User, Cpu, Loader2, Key
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string | null;
  email: string;
  profile: { currentRole: string; careerPath: string } | null;
  company: { id: string; name: string; industry: string; fundingStage: string } | null;
};

const navGroups = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" />, label: "Dashboard" },
      { href: "/dashboard/company", icon: <Building2 className="w-4 h-4" />, label: "Company" },
    ],
  },
  {
    label: "Engineering",
    items: [
      { href: "/dashboard/sprint", icon: <Kanban className="w-4 h-4" />, label: "Sprint Board" },
      { href: "/dashboard/workspace", icon: <Code2 className="w-4 h-4" />, label: "IDE Workspace" },
      { href: "/dashboard/pulls", icon: <GitPullRequest className="w-4 h-4" />, label: "Pull Requests" },
      { href: "/dashboard/pipeline", icon: <Cpu className="w-4 h-4" />, label: "CI/CD Pipeline" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/production", icon: <Activity className="w-4 h-4" />, label: "Production" },
      { href: "/dashboard/chat", icon: <MessageSquare className="w-4 h-4" />, label: "Company Chat" },
    ],
  },
  {
    label: "Assessment",
    items: [
      { href: "/dashboard/skills", icon: <BarChart3 className="w-4 h-4" />, label: "Skills & Growth" },
      { href: "/dashboard/transcript", icon: <Zap className="w-4 h-4" />, label: "My Transcript" },
    ],
  },
];

function Sidebar({ profile }: { profile: UserProfile | null }) {
  const pathname = usePathname();
  const companyName = profile?.company?.name ?? "...";
  const userRole = profile?.profile?.currentRole ?? "Intern";
  const userName = profile?.name ?? "Engineer";
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <aside className="sidebar !bg-black border-r border-white/[0.05]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-white/[0.06]">
        <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.2)]">
          <Zap className="w-3.5 h-3.5 text-black fill-black" />
        </div>
        <span className="font-brand font-700 text-[15px] text-white">
          Engineer<span className="text-gradient">Verse</span>
        </span>
      </div>

      {/* Company badge */}
      <div className="mx-3 my-3 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-600 text-white truncate">{companyName}</div>
            <div className="text-[10px] text-slate-500 truncate">
              {profile?.company ? `${profile.company.industry} · ${profile.company.fundingStage}` : "Setting up..."}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="status-dot status-online" />
            <span className="text-[10px] text-slate-500">Live</span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <div className="px-4 py-1.5 text-[10px] font-700 text-slate-600 uppercase tracking-widest">
              {group.label}
            </div>
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <Link key={item.href} href={item.href} className={`sidebar-item ${active ? "active" : ""}`}>
                  {item.icon}
                  <span>{item.label}</span>
                  {active && <ChevronRight className="w-3 h-3 ml-auto opacity-50" />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-white/[0.05] p-3">
        <Link href="/dashboard/settings" className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/[0.05] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] cursor-pointer transition-all">
          <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-xs font-800 text-black shadow-[0_0_15px_rgba(255,255,255,0.2)]">
            {userInitial}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-600 text-white truncate">{userName}</div>
            <div className="text-[10px] text-slate-500">{userRole}</div>
          </div>
          <Settings className="w-3.5 h-3.5 text-slate-500 hover:text-white transition-colors" />
        </Link>
      </div>
    </aside>
  );
}

function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setNotifications(data);
          setUnreadCount(data.filter(n => !n.read).length);
        }
      })
      .catch(console.error);
  }, []);

  const handleOpen = () => {
    setOpen(!open);
    if (!open && unreadCount > 0) {
      fetch("/api/notifications", { method: "PATCH" }).catch(console.error);
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  return (
    <div className="relative">
      <button onClick={handleOpen} className="btn btn-ghost p-2 relative">
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-500 rounded-full" />}
      </button>
      
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 bg-[#111111] border border-white/[0.1] rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="p-3 border-b border-white/[0.1] bg-[#151515]">
              <h3 className="text-sm font-600 text-white">Notifications</h3>
            </div>
            <div className="max-h-96 overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-sm text-white/40">No new notifications</div>
              ) : (
                notifications.map(notif => (
                  <div key={notif.id} className="p-3 border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors">
                    <div className="text-sm text-white/90 mb-1">{notif.title}</div>
                    <div className="text-xs text-white/50">{notif.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Topbar({ title, profile }: { title: string; profile: UserProfile | null }) {
  const companyName = profile?.company?.name ?? "...";
  const userInitial = (profile?.name ?? "E").charAt(0).toUpperCase();
  return (
    <header
      className="fixed top-0 right-0 z-40 h-14 flex items-center justify-between px-6 border-b border-white/[0.05] bg-black/80 backdrop-blur-xl"
      style={{ left: "var(--sidebar-width)" }}
    >
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-500">EngineerVerse</span>
        <ChevronRight className="w-3 h-3 text-slate-700" />
        <span className="text-white font-500">{title}</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="badge badge-amber hidden sm:flex">Sprint 3 · Day 8</div>
        <div className="badge badge-red hidden sm:flex">
          <span className="status-dot status-incident" />
          1 Incident
        </div>
        <NotificationsPopover />
        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-xs font-800 text-black cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-105 transition-transform">
          {userInitial}
        </div>
      </div>
    </header>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);

  useEffect(() => {
    // Intercept fetches to detect 429 Rate Limits globally
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (response.status === 429) {
        setShowRateLimitModal(true);
      }
      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          // If no company yet, redirect to signup
          if (!data.company) {
            router.replace("/signup");
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingProfile(false);
      }
    }
    loadProfile();
  }, [router]);

  if (loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-void)" }}>
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative bg-black">

      <div className="relative z-10 flex min-h-screen">
        <Sidebar profile={profile} />
        <div
          className="flex flex-col min-h-screen flex-1"
          style={{ marginLeft: "var(--sidebar-width)" }}
        >
          <Topbar title="Dashboard" profile={profile} />
          <main
            className="flex-1 overflow-auto p-6 lg:p-8"
            style={{ paddingTop: "calc(var(--topbar-height) + 24px)" }}
          >
            {children}
          </main>
        </div>
      </div>

      {showRateLimitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-orange-500" />
            <div className="flex items-center gap-3 text-red-400 mb-4 mt-2">
              <Zap className="w-6 h-6" />
              <h2 className="text-lg font-700 text-white">AI Rate Limit Reached</h2>
            </div>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              You have exhausted the free tier requests for the AI provider. To continue using the simulation without limits, please provide your own <strong>OpenRouter</strong> or <strong>Google Gemini</strong> API Key.
            </p>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-slate-500 font-500 uppercase tracking-wider mb-2 block">Your API Key</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Key className="h-4 w-4 text-slate-500" />
                  </div>
                  <input 
                    type="password" 
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="sk-or-v1-..."
                    className="w-full bg-black border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowRateLimitModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
              <button 
                onClick={async () => {
                  if (!apiKeyInput) return;
                  setSavingKey(true);
                  try {
                    await fetch("/api/profile", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ aiApiKey: apiKeyInput })
                    });
                    setShowRateLimitModal(false);
                    // Reload page to re-trigger failed requests with new key
                    window.location.reload();
                  } catch (e) {
                    console.error(e);
                  } finally {
                    setSavingKey(false);
                  }
                }}
                disabled={savingKey || !apiKeyInput}
                className="btn btn-primary"
              >
                {savingKey ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Key & Resume"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
