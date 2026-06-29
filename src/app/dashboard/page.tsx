"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  GitPullRequest, Bug, Zap, Activity, Clock,
  TrendingUp, MessageSquare, CheckCircle2,
  AlertTriangle, Code2, Users, ArrowRight,
  GitCommit, Shield
} from "lucide-react";
import Link from "next/link";

const colorMap: Record<string, string> = {
  blue: "59,130,246", green: "16,185,129", amber: "245,158,11",
  violet: "139,92,246", red: "239,68,68", cyan: "6,182,212"
};

const ROLE_COLORS: Record<string, string> = {
  "CEO": "amber",
  "Engineering Manager": "blue",
  "Product Manager": "green",
  "Senior Engineer": "violet",
  "QA Engineer": "cyan",
  "DevOps Engineer": "amber",
  "Security Engineer": "red",
  "HR": "green",
  "Recruiter": "violet",
};

// ─── Status & Priority Config ────────────────────────────────────────────────
const priorityConfig: Record<string, { label: string; color: string }> = {
  critical: { label: "Critical", color: "red" },
  high:     { label: "High",     color: "amber" },
  medium:   { label: "Medium",   color: "blue" },
  low:      { label: "Low",      color: "gray" },
};

const statusConfig: Record<string, { label: string; color: string }> = {
  todo:          { label: "Todo",        color: "gray" },
  "in-progress": { label: "In Progress", color: "blue" },
  review:        { label: "In Review",   color: "violet" },
  done:          { label: "Done",        color: "green" },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [profile, setProfile] = useState<{
    name: string | null;
    company: { name: string; employees: { id: string; name: string; role: string; isOnline: boolean }[], activeSprint: { number: number; tasks: any[] } | null } | null;
    skillMetrics: any;
  } | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => setProfile(d))
      .catch(console.error);
  }, []);

  const firstName = profile?.name?.split(" ")[0] ?? "Engineer";
  const companyName = profile?.company?.name ?? "Your Company";
  const aiTeam = (profile?.company?.employees ?? []).slice(0, 4).map((e) => ({
    name: e.name,
    role: e.role,
    status: e.isOnline ? "online" : "idle",
    color: ROLE_COLORS[e.role] ?? "blue",
    initial: e.name.charAt(0).toUpperCase(),
  }));

  const dbTasks = profile?.company?.activeSprint?.tasks ?? [];
  const completedTasksCount = dbTasks.filter(t => t.status === "done").length;
  const fixedBugsCount = dbTasks.filter(t => t.type === "bug" && t.status === "done").length;
  
  const skillScore = profile?.skillMetrics 
    ? ((profile.skillMetrics.problemSolving + profile.skillMetrics.architecture + profile.skillMetrics.testing) / 3).toFixed(1)
    : "0.0";

  const stats = [
    { label: "PRs Merged", value: "—", delta: "WIP", icon: <GitPullRequest className="w-4 h-4" />, color: "blue" },
    { label: "Tasks Done", value: completedTasksCount.toString(), delta: `${dbTasks.length} total`, icon: <CheckCircle2 className="w-4 h-4" />, color: "green" },
    { label: "Bugs Fixed", value: fixedBugsCount.toString(), delta: "this sprint", icon: <Bug className="w-4 h-4" />, color: "amber" },
    { label: "Code Quality", value: skillScore, delta: "avg score", icon: <TrendingUp className="w-4 h-4" />, color: "violet" },
  ];

  const recentActivity = [
    { type: "standup", message: `Joined ${companyName}`, time: "recently", icon: <Users className="w-3.5 h-3.5" />, color: "cyan" },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Welcome header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-1">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-slate-400 text-sm">
            Sprint 3 · Day 8 of 14 · <span className="text-amber-400">6 days remaining</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="badge badge-green flex items-center gap-1.5">
            <span className="status-dot status-online" />
            {companyName}
          </div>
          <Link href="/dashboard/workspace" className="btn btn-gradient btn-sm font-600">
            <Code2 className="w-3.5 h-3.5" />
            Open IDE
          </Link>
        </div>
      </motion.div>


      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const rgb = colorMap[stat.color];
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="card-glow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-white/[0.08] text-white">
                  {stat.icon}
                </div>
              </div>
              <div className="font-brand text-3xl font-800 text-white mb-1">{stat.value}</div>
              <div className="text-xs text-slate-500">{stat.label}</div>
              <div className="text-xs mt-1 text-slate-400">{stat.delta}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Sprint tasks */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 card-glow"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-700 text-white text-sm">Sprint Tasks</h2>
              <p className="text-xs text-slate-500 mt-0.5">{dbTasks.length} tasks · Sprint {profile?.company?.activeSprint?.number ?? 1}</p>
            </div>
            <Link href="/dashboard/sprint" className="btn btn-ghost btn-sm text-xs">
              View Board <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            {dbTasks.length === 0 ? (
              <div className="text-sm text-slate-500 p-4 text-center bg-white/[0.01] rounded-xl border border-white/[0.05]">No active sprint tasks.</div>
            ) : dbTasks.slice(0, 4).map((task) => {
              const priority = priorityConfig[task.priority] || priorityConfig.medium;
              const status = statusConfig[task.status] || statusConfig.todo;
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.015] border border-white/[0.04] hover:border-white/[0.12] hover:bg-white/[0.03] transition-all cursor-pointer group hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:-translate-y-0.5"
                >
                  <div className="font-code text-[10px] text-slate-600 w-16 shrink-0">{task.ticketId}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white truncate group-hover:text-blue-400 transition-colors">
                      {task.title}
                    </div>
                  </div>
                  <div className="badge badge-dark shrink-0">{priority.label}</div>
                  <div className="badge badge-dark shrink-0">{status.label}</div>
                  <div className="text-xs text-slate-600 shrink-0 font-600">{task.storyPoints}pts</div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* AI Team */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card-glow"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-700 text-white text-sm">Your AI Team</h2>
              <p className="text-xs text-slate-500 mt-0.5">{companyName} Engineering</p>
            </div>
            <Link href="/dashboard/chat" className="btn btn-ghost btn-sm text-xs">
              Chat <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            {aiTeam.map((member) => {
              const rgb = colorMap[member.color];
              return (
                <div
                  key={member.name}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.04] transition-all cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-700 bg-white/[0.05] border border-white/[0.1] text-white shrink-0">
                    {member.initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-600 text-white truncate">{member.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{member.role}</div>
                  </div>
                  <span className={`status-dot status-${member.status}`} />
                </div>
              );
            })}
          </div>

          {/* Unread message hint */}
          <div className="mt-5 p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/15 relative overflow-hidden group hover:border-blue-500/30 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            <div className="flex items-start gap-2 relative z-10">
              <MessageSquare className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-400 leading-relaxed">
                <span className="text-white font-600">Marcus</span>: &ldquo;Hey, can you take a look at the memory leak ticket before EOD?&rdquo;
              </div>
            </div>
            <Link href="/dashboard/chat" className="text-xs text-blue-400 mt-2 block">Reply →</Link>
          </div>
        </motion.div>
      </div>

      {/* Activity + Production status */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Activity feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card-glow"
        >
          <h2 className="font-700 text-white text-sm mb-4">Recent Activity</h2>
          <div className="flex flex-col gap-3">
            {recentActivity.map((item, i) => {
              const rgb = colorMap[item.color];
              return (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-white/[0.03] border border-white/[0.08] text-white shadow-sm">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-300 leading-snug">{item.message}</div>
                    <div className="flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-slate-600" />
                      <span className="text-xs text-slate-600">{item.time}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Production health */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="card-glow"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-700 text-white text-sm">Production Health</h2>
            <div className="badge badge-dark flex items-center gap-1.5 border-red-500/30 text-red-400">
              <span className="status-dot status-incident" />
              Degraded
            </div>
          </div>

          <div className="flex flex-col gap-3 mb-4">
            {[
              { service: "API Gateway", status: "healthy", latency: "42ms", uptime: "99.9%" },
              { service: "Auth Service", status: "degraded", latency: "312ms", uptime: "98.1%" },
              { service: "Database", status: "healthy", latency: "8ms", uptime: "100%" },
              { service: "Payment Service", status: "healthy", latency: "67ms", uptime: "99.7%" },
            ].map((svc) => (
              <div key={svc.service} className="flex items-center justify-between py-2 border-b border-white/[0.04] last:border-0">
                <div className="flex items-center gap-2.5">
                  <span className={`status-dot ${svc.status === "healthy" ? "status-online" : "status-incident"}`} />
                  <span className="text-sm text-slate-300">{svc.service}</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-code text-slate-500">
                  <span>{svc.latency}</span>
                  <span>{svc.uptime}</span>
                </div>
              </div>
            ))}
          </div>

          <Link href="/dashboard/production" className="btn btn-ghost w-full justify-center py-2.5 text-sm hover:!bg-white/[0.05] group">
            <Activity className="w-4 h-4 group-hover:animate-pulse" />
            Open Incident Room
          </Link>
        </motion.div>
      </div>

      {/* Skill progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="card-glow"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-700 text-white text-sm">Skill Growth This Sprint</h2>
            <p className="text-xs text-slate-500 mt-0.5">Tracked automatically from your behavior</p>
          </div>
          <Link href="/dashboard/skills" className="btn btn-ghost btn-sm text-xs">
            Full Dashboard <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { skill: "Problem Solving", value: 84, delta: +3, color: "blue" },
            { skill: "Architecture", value: 71, delta: +5, color: "violet" },
            { skill: "Debugging", value: 91, delta: +2, color: "green" },
            { skill: "Communication", value: 76, delta: +4, color: "cyan" },
          ].map((s) => {
            const rgb = colorMap[s.color];
            return (
              <div key={s.skill}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">{s.skill}</span>
                  <span className="text-xs font-600 text-slate-300">+{s.delta}</span>
                </div>
                <div className="skill-bar-track">
                  <div className="skill-bar-fill bg-white" style={{ width: `${s.value}%` }} />
                </div>
                <div className="text-xs text-slate-500 mt-1 font-code">{s.value}%</div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
